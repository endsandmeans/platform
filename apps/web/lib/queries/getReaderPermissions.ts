import type { ReaderPool } from "./client";
type ReaderPermissions = {
  major_version: number;
  demo: boolean;
  public: boolean;
  privileged: boolean;
  local_samples: boolean;
};
export async function getReaderPermissions(
  pool: ReaderPool,
): Promise<ReaderPermissions> {
  const { rows } = await pool.query<ReaderPermissions>(`
    SELECT major_version, pg_has_role(current_user, 'em_demo_reader','member') AS demo,
           pg_has_role(current_user, 'em_reader','member') AS public,
           pg_has_role(current_user,'em_local_samples_reader','member') AS local_samples,
           has_schema_privilege(current_user,'core','USAGE') AS privileged FROM api.contract_version`);
  return rows[0];
}
