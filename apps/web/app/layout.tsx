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
  return <AtlasShell demo={demo}>{children}</AtlasShell>;
}
