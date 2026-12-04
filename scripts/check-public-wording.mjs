import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const policy = read("governance/public-wording.json");
export function wordingViolations(value) {
  if (value == null || typeof value !== "object" && typeof value !== "string") return [];
  if (typeof value !== "string") return Object.values(value).flatMap(wordingViolations);
  const normalized = value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
  return policy.terms.filter(term => (" " + normalized + " ").includes(" " + term + " "));
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [path, keys] of Object.entries(policy.sources)) {
    const content = read(path);
    for (const key of keys) {
      if (!(key in content)) throw new Error("Missing wording owner: " + path + " / " + key);
      if (path.endsWith("/claim-templates.json")) {
        for (const tokens of Object.values(content[key])) {
          if (tokens.some(token => !token.startsWith("$") && /\p{N}/u.test(token)))
            throw new Error("Uncited number in public template: " + key);
        }
      }
      const issues = wordingViolations(content[key]);
      if (issues.length) throw new Error(path + " / " + key + ": " + issues.join(", "));
    }
  }
}
