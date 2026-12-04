import { Pool, type QueryResultRow } from "pg";

export const demo = process.env.EM_MODE === "demo";
const pool = new Pool({
  max: 6,
  connectionTimeoutMillis: 3000,
  statement_timeout: 5000,
});
let validated: Promise<void> | undefined;

async function checkReader() {
  const result = await pool.query(`
    SELECT pg_has_role(current_user, 'em_demo_reader','member') AS demo,
           pg_has_role(current_user, 'em_reader','member') AS public,
           has_schema_privilege(current_user,'core','USAGE') AS privileged`);
  const role = result.rows[0];
  if (role.privileged || role.demo !== demo || role.public === demo)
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
