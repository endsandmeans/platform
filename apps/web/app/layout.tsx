import { copy } from "../ui/copy";
import { atlasBrand } from "../ui/brand";
import type { Metadata } from "next";
import { demo } from "../lib/dataset";
import { AtlasShell } from "../ui/templates/AtlasShell";
import "../ui/theme.scss";
export const dynamic = "force-dynamic";
const title = atlasBrand.name + copy.metadataAtlasSuffix + copy.separator + copy.previewEvidence + " " + copy.connectionLimitation;
const description = atlasBrand.description + " " + copy.previewEvidence + " " + copy.connectionLimitation;
export const metadata: Metadata = {
  title, description,
  openGraph: { type: "website", title, description },
  twitter: { card: "summary", title, description },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AtlasShell demo={demo}>{children}</AtlasShell>;
}
