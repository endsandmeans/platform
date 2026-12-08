import { getReaderPermissions } from "./getReaderPermissions";
import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

import { demo } from "../dataset";
const pool = new Pool({
  max: 6,
  // Interactive reads have a five-second deadline. Large view estimates can
  // trigger LLVM compilation even when the selected page contains few rows.
  options: "-c search_path=pg_catalog -c jit=off",
  connectionTimeoutMillis: 3000,
  statement_timeout: 5000,
});
export type ReaderPool = Pick<Pool, "query">;
let validated: Promise<void> | undefined;

async function checkReader() {
  const role = await getReaderPermissions(pool);
  if (role.major_version !== 1)
    throw new Error("The web reader requires public data contract version 1");
  const host = process.env.PGHOST ?? "";
  const loopback =
    host.startsWith("/") || ["127.0.0.1", "localhost", "::1"].includes(host);
  if (
    role.privileged ||
    role.demo !== demo ||
    role.public === demo ||
    (role.local_samples &&
      (demo || process.env.EM_LOCAL_SAMPLE_CONTEXT !== "loopback" || !loopback))
  )
    throw new Error("A matching dedicated read-only login is required");
}

// Collect entity keys only in this request's repeatable-read snapshot. Discard
// them when the response ends; there is no client or watch history.
const entityFields = new Set(["id","entity_id","subject","object","payer","payee","organization_id","committee","committee_id","participant","beneficiary_id","from_id","anchor","origin","survivor"]);
function collectEntityIds(items: unknown, ids:Set<string>) {
  if (Array.isArray(items)) { for (const item of items) collectEntityIds(item,ids); return; }
  if (!items || typeof items !== "object" || items instanceof Date) return;
  for (const [key,value] of Object.entries(items)) {
    if (typeof value==="string" && entityFields.has(key) && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) ids.add(value);
    else if (typeof value==="object") collectEntityIds(value,ids);
  }
}
export function collectPageEntityIds(records:unknown) {
  const context=snapshots.getStore();
  if (context) collectEntityIds(records,context.entityIds);
}
export const pageEntityIds=()=>Array.from(snapshots.getStore()?.entityIds ?? []);
type Snapshot = {
  entityIds: Set<string>;
  connection: PoolClient;
  pending: Promise<unknown>;
  publicationVersion?: Promise<string>;
};
const snapshots = new AsyncLocalStorage<Snapshot>();

export async function inSnapshot<T>(work: () => Promise<T>, day?: string): Promise<T> {
  if (snapshots.getStore()) return work();
  await validate();
  const connection = await pool.connect();
  const snapshot: Snapshot = { entityIds:new Set(), connection, pending: Promise.resolve() };
  try {
    await connection.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    if (day) await connection.query("SELECT set_config('endsandmeans.documentation_day', $1, true)", [day]);
    return await snapshots.run(snapshot, work);
  } finally {
    try {
      await snapshot.pending.catch(() => undefined);
      await connection.query("ROLLBACK");
      connection.release();
    } catch {
      connection.release(true);
    }
  }
}

export function publicationVersionInSnapshot(read: () => Promise<string>): Promise<string> {
  const snapshot = snapshots.getStore();
  if (!snapshot) return inSnapshot(() => publicationVersionInSnapshot(read));
  // Share receipt validation and its fallback before starting either read.
  return (snapshot.publicationVersion ??= read().catch((error) => {
    snapshot.publicationVersion = undefined;
    throw error;
  }));
}

// An optional calculation may reach the reader deadline. Roll back only that
// calculation so the published filings already read in this snapshot survive.
export async function optionalCalculation<T>(calculate:()=>Promise<T>):Promise<T|undefined> {
  const scope=snapshots.getStore();
  if (!scope) return inSnapshot(()=>optionalCalculation(calculate));
  await scope.pending;
  await scope.connection.query("SAVEPOINT optional_calculation");
  try {
    const result=await calculate();
    await scope.connection.query("RELEASE SAVEPOINT optional_calculation");
    return result;
  } catch (error) {
    if ((error as {code?:string}).code !== "57014") throw error;
    await scope.pending.catch(()=>undefined);
    await scope.connection.query("ROLLBACK TO SAVEPOINT optional_calculation");
    await scope.connection.query("RELEASE SAVEPOINT optional_calculation");
    scope.pending=Promise.resolve();
    return undefined;
  }
}

function validate() {
  return (validated ??= checkReader().catch((error) => {
    validated = undefined;
    throw error;
  }));
}

export async function rows<T extends QueryResultRow>(
  sql: string,
  params: unknown[] = [],
  planName?: string,
  identifierScope: "page" | "edition" = "page",
): Promise<T[]> {
  const snapshot = snapshots.getStore();
  if (!snapshot && planName) return inSnapshot(() => rows<T>(sql, params, planName, identifierScope));
  if (snapshot) {
    const result = snapshot.pending.then(async () => {
      if (!planName) return snapshot.connection.query<T>(sql, params);
      if (params.length === 0) {
        // Parameter-free queries reuse a generic plan with the reader's normal join settings.
        return snapshot.connection.query<T>({ name: planName, text: sql, values: params });
      }
      // Reuse the plan for this fixed population query. Each execution still
      // evaluates the current role, transaction snapshot and bound values.
      // Security-barrier estimates undercount participants at shared vendors.
      // Prefer set joins here so the filing scan runs once for the population.
      await snapshot.connection.query(
        "SET LOCAL plan_cache_mode=force_generic_plan; SET LOCAL join_collapse_limit=1; SET LOCAL from_collapse_limit=1; SET LOCAL enable_nestloop=off",
      );
      const response = await snapshot.connection.query<T>({ name: planName, text: sql, values: params });
      await snapshot.connection.query(
        "SET LOCAL plan_cache_mode=DEFAULT; SET LOCAL join_collapse_limit=DEFAULT; SET LOCAL from_collapse_limit=DEFAULT; SET LOCAL enable_nestloop=DEFAULT",
      );
      return response;
    });
    snapshot.pending = result;
    const records=(await result).rows;
    if (identifierScope === "page") collectEntityIds(records,snapshot.entityIds);
    return records;
  }
  await validate();
  return (await pool.query<T>(sql, params)).rows;
}
