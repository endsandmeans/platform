import { human, type Edge, type Params, param } from "../lib/research";

export function Filters({
  p,
  options,
  action = "/",
}: {
  p: Params;
  options: { key: string; value: string }[];
  action?: string;
}) {
  return (
    <form className="filters" action={action}>
      {["q", "focus", "depth"].map(
        (k) =>
          param(p, k) && (
            <input type="hidden" name={k} value={param(p, k)} key={k} />
          ),
      )}
      {(["category", "place", "role"] as const).map((k, i) => (
        <label key={k}>
          {["Relationship", "Geography", "Geographic role"][i]}
          <select name={k} defaultValue={param(p, k)}>
            <option value="">All</option>
            {options
              .filter((o) => o.key === k)
              .map((o) => (
                <option key={o.value} value={o.value}>
                  {human(o.value)}
                </option>
              ))}
          </select>
        </label>
      ))}
      <label>
        From
        <input name="from" type="date" defaultValue={param(p, "from")} />
      </label>
      <label>
        Through
        <input name="to" type="date" defaultValue={param(p, "to")} />
      </label>
      <button>Apply filters</button>
    </form>
  );
}
export function EdgeTable({ edges }: { edges: Edge[] }) {
  if (!edges.length)
    return <p className="empty">No published relationships match this view.</p>;
  return (
    <div className="tablewrap">
      <table>
        <caption className="sr">Relationships and supporting evidence</caption>
        <thead>
          <tr>
            <th>From</th>
            <th>Relationship</th>
            <th>To</th>
            <th>Evidence</th>
          </tr>
        </thead>
        <tbody>
          {edges.map((e) => (
            <tr key={e.id}>
              <td>
                <a href={"/entity/" + e.subject}>{e.src}</a>
              </td>
              <td>
                {human(e.predicate)}
                {e.currency && (
                  <small>
                    {e.amount ?? "Undisclosed"} {e.currency}
                  </small>
                )}
              </td>
              <td>
                <a href={"/entity/" + e.object}>{e.dst}</a>
              </td>
              <td>
                <a href={"/evidence/" + e.id}>
                  {human(e.classification)}
                  {e.challenged ? " · challenged" : ""}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function link(path: string, p: Params, patch: Record<string, string>) {
  const query = new URLSearchParams();
  for (const k of [
    "q",
    "category",
    "place",
    "role",
    "from",
    "to",
    "focus",
    "depth",
    "after",
  ])
    if (param(p, k)) query.set(k, param(p, k));
  for (const [k, v] of Object.entries(patch)) {
    if (v) query.set(k, v);
    else query.delete(k);
  }
  return path + "?" + query.toString();
}
