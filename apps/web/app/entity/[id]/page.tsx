import { RecordProfile } from "../../RecordProfile";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <RecordProfile id={(await params).id} campaign={false} />;
}
