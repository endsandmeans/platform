import { getSourceAttributions } from "../lib/queries/getSourceAttributions";
import { StatusPage } from "../ui/templates/StatusPage";
import { copy } from "../ui/copy";
import { atlasBrand } from "../ui/brand";
import type { Metadata } from "next";
import { demo } from "../lib/dataset";
import { AtlasShell } from "../ui/templates/AtlasShell";
import "../ui/theme.scss";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: atlasBrand.name + copy.metadataAtlasSuffix,
  description: atlasBrand.description,
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const credits = await getSourceAttributions().catch(() => null);
  return (
    <AtlasShell demo={demo} credits={credits ?? []}>
      {credits ? children : <StatusPage reload />}
    </AtlasShell>
  );
}
