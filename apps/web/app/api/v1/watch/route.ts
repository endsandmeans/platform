import { watchResponse } from "../../../../lib/watchResponse";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return watchResponse(request);
}
