import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { demo } from "./dataset";
import { parseWatchScope, feedHref } from "./watchScope";
import { getWatchEdition } from "./queries/getWatchEdition";
import { getWatchRecords } from "./queries/getWatchRecords";
import { getScopedWatchPage } from "./queries/getScopedWatchPage";
import { withReaderSnapshot } from "./queries/withReaderSnapshot";
import { watchAtom } from "./watchAtom";
import catalog from "../ui/metric-registry.json";

const policy = catalog.watch_publication["2"].parameters;
let cacheDirectory: string | undefined;
const pages = new Map<string,string>();
const headers = {"Cache-Control":"private, no-cache, must-revalidate","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const unavailable = () => new Response(null,{status:503,headers:{...headers,"Retry-After":"30"}});

export async function watchResponse(request: Request): Promise<Response> {
  if (!demo) return new Response(null,{status:404,headers});
  if (!process.env.EM_WATCH_GATE || request.headers.get("x-em-watch-gate") !== process.env.EM_WATCH_GATE) return unavailable();
  if (request.headers.get("x-em-watch-limited") === "1")
    return new Response(null,{status:429,headers:{...headers,"Retry-After":"60"}});
  const scope = parseWatchScope(new URL(request.url).searchParams);
  if (!scope) return new Response(null,{status:400,headers});
  try {
    return await withReaderSnapshot(async () => {
      const active = await getWatchEdition();
      if (!active) return unavailable();
      const {directory,meta} = active;
      if (cacheDirectory !== directory) { pages.clear(); cacheDirectory=directory; }
      const href = feedHref(scope);
      const hash = createHash("sha256").update(meta.edition + ":" + meta.revision + ":" + meta.updated + ":" + href).digest("hex");
      const etag = '"' + hash + '"';
      const success = {...headers,ETag:etag,"Content-Type":"application/atom+xml; charset=utf-8","Content-Location":href};
      let body = pages.get(hash);
      if (scope.kind !== "filter" && scope.page === 1) {
        try {
          body = gunzipSync(await readFile(join(directory,scope.kind,scope.id+".atom.gz"))).toString("utf8");
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === "ENOENT") return new Response(null,{status:404,headers});
          throw err;
        }
      } else if (body === undefined) {
        const page = getWatchRecords(directory,scope);
        if (!page) return new Response(null,{status:scope.kind === "filter" ? 400 : 404,headers});
        const scoped = await getScopedWatchPage(directory,page,scope,meta.edition);
        body = watchAtom(scoped,scope,meta);
        if (cacheDirectory === directory) {
          if (pages.size >= policy.cachedFilterPages) pages.delete(pages.keys().next().value!);
          pages.set(hash,body);
        }
      }
      const tags = request.headers.get("if-none-match")?.split(",").map(t => t.trim().replace(/^W\//,"")) ?? [];
      if (tags.includes("*") || tags.includes(etag)) return new Response(null,{status:304,headers:success});
      return new Response(body,{headers:success});
    });
  } catch {
    // Fail closed without writing the subscription URL or its scope to logs.
    return unavailable();
  }
}
