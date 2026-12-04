import { getReaderPermissions } from "./getReaderPermissions";
import { Pool, type QueryResultRow } from "pg";

import { demo } from "../dataset";
const pool = new Pool({
  max: 6,
  connectionTimeoutMillis: 3000,
  statement_timeout: 5000,
});
export type ReaderPool = Pick<Pool, "query">;
let validated: Promise<void> | undefined;

async function checkReader() {
  const role = await getReaderPermissions(pool);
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

export async function rows<T extends QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  validated ??= checkReader().catch((error) => {
    validated = undefined;
    throw error;
  });
  await validated;
  return (await pool.query<T>(sql, params)).rows;
}
