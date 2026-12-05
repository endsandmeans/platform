import { publishedPage } from "../lib/publishedPage";
import { StatusPage } from "../ui/templates/StatusPage";
function Missing() {
  return <StatusPage />;
}

export default publishedPage(Missing);
