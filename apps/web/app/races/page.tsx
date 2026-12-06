import { notFound } from "next/navigation";
import { publishedPage } from "../../lib/publishedPage";
import { getContestChoices } from "../../lib/queries/getContestChoices";
import { getContest } from "../../lib/queries/getContest";
import { param, uuid, type Params } from "../../lib/research";
import { copy } from "../../ui/copy";
import { routes } from "../../ui/navigation";
import { RacePage, RaceSelector } from "../../ui/patterns/RacePage";
import { ResearchPage } from "../../ui/templates/ResearchPage";

async function Page({searchParams}: {searchParams:Promise<Params>}) {
  const p=await searchParams;
  const id=param(p,"contest"), after=param(p,"after");
  if ((id && !uuid(id)) || (after && !uuid(after))) notFound();
  if (id) {
    const contest=await getContest(id,after || null);
    if (!contest) notFound();
    return <ResearchPage reading title={copy.racePage.total}><RacePage data={contest} after={Boolean(after)}/></ResearchPage>;
  }
  const choices=await getContestChoices();
  return <ResearchPage reading title={copy.racePage.find}>
    <RaceSelector choices={choices} state={param(p,"state")} district={param(p,"district")}/>
  </ResearchPage>;
}
export default publishedPage(Page,routes.races);
