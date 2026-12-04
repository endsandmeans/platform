import { Profile } from "../../profile";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Profile id={(await params).id} campaign={false} />;
}
