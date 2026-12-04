import type { ReaderPool } from "./client";
type ReaderPermissions = {
  demo: boolean;
  public: boolean;
  privileged: boolean;
};
export async function getReaderPermissions(
  pool: ReaderPool,
): Promise<ReaderPermissions> {
  const { rows } = await pool.query<ReaderPermissions>(`
    SELECT pg_has_role(current_user, 'em_demo_reader','member') AS demo,
           pg_has_role(current_user, 'em_reader','member') AS public,
           has_schema_privilege(current_user,'core','USAGE') AS privileged`);
  return rows[0];
}
