import { atlasBrand } from "../ui/brand";
import type { Metadata } from "next";
import { demo } from "../lib/db";
import { AtlasShell } from "../ui/templates/AtlasShell";
import "../ui/theme.scss";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: atlasBrand.name + " | Research atlas",
  description: atlasBrand.description,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AtlasShell demo={demo}>{children}</AtlasShell>
      </body>
    </html>
  );
}
