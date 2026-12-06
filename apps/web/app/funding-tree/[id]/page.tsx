import { notFound } from "next/navigation";
import { demo } from "../../../lib/dataset";
import { publishedPage } from "../../../lib/publishedPage";
import { getEntity } from "../../../lib/queries/getEntity";
import { getFilterOptions } from "../../../lib/queries/getFilterOptions";
import { getFundingTree } from "../../../lib/queries/getFundingTree";
import { uuid, type Params } from "../../../lib/research";
import { sourceCitation } from "../../../ui/citations";
import { copy } from "../../../ui/copy";
import { routes } from "../../../ui/navigation";
import { FundingTree } from "../../../ui/patterns/FundingTree";
import { RelationshipFilterForm } from "../../../ui/patterns/ResearchForms";
import { CitedValue } from "../../../ui/primitives/Citations";
import { ResearchPage } from "../../../ui/templates/ResearchPage";

async function Page({params,searchParams}: {params: Promise<{id:string}>; searchParams: Promise<Params>}) {
  const {id} = await params;
  if (!demo || !uuid(id)) notFound();
  const [entity] = await getEntity(id);
  if (!entity) notFound();
  const scope = await searchParams;
  const [tree,options] = await Promise.all([getFundingTree(entity.id,scope),getFilterOptions()]);
  return <ResearchPage reading section={copy.fundingTree.title}
    title={<CitedValue value={entity.name} citation={sourceCitation(entity)} />}
    description={copy.fundingTree.intro}>
    <RelationshipFilterForm action={routes.fundingTree(entity.id)} params={scope} options={options} />
    <FundingTree origin={entity} tree={tree} params={scope} />
  </ResearchPage>;
}
export default publishedPage(Page,routes.fundingTree);
