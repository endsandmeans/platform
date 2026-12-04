import { getReaderPermissions } from "./getReaderPermissions";
import { AsyncLocalStorage } from "node:async_hooks";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

import { demo } from "../dataset";
const pool = new Pool({
  max: 6,
  options: "-c search_path=pg_catalog",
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

type Snapshot = { connection: PoolClient; pending: Promise<unknown> };
const snapshots = new AsyncLocalStorage<Snapshot>();

export async function inSnapshot<T>(work: () => Promise<T>, day?: string): Promise<T> {
  if (snapshots.getStore()) return work();
  await validate();
  const connection = await pool.connect();
  const snapshot: Snapshot = { connection, pending: Promise.resolve() };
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

function validate() {
  return (validated ??= checkReader().catch((error) => {
    validated = undefined;
    throw error;
  }));
}

export async function rows<T extends QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const snapshot = snapshots.getStore();
  if (snapshot) {
    const result = snapshot.pending.then(() =>
      snapshot.connection.query<T>(sql, params),
    );
    snapshot.pending = result;
    return (await result).rows;
  }
  await validate();
  return (await pool.query<T>(sql, params)).rows;
}
