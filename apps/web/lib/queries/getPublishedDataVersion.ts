import { rows } from "./client";

export async function getPublishedDataVersion(): Promise<string> {
  const [release] = await rows<{ data_version: string }>(
    "SELECT data_version FROM api.data_version", [], "published_data_version",
  );
  return release.data_version;
}
