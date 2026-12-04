import { search, param, type Params } from "../../lib/research";
import { rows } from "../../lib/db";
import { options as filterOptions } from "../../lib/research";
import { Filters } from "../ui";
export default async function Search({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const p = await searchParams;
  const [hits, options] = await Promise.all([search(p), filterOptions()]);
  return (
    <>
      <p className="eyebrow">Research index</p>
      <h1>Search the atlas</h1>
      <form className="searchform" action="/search">
        <input
          type="search"
          name="q"
          aria-label="Search records"
          defaultValue={param(p, "q")}
          maxLength={150}
        />
        {["category", "place", "role", "from", "to"].map(
          (k) =>
            param(p, k) && (
              <input type="hidden" name={k} value={param(p, k)} key={k} />
            ),
        )}
        <button>Search</button>
      </form>
      <Filters p={p} options={options} action="/search" />
      <h2>
        {hits.length}
        {hits.length === 60 ? " (first 60)" : ""} results
      </h2>
      <ul className="results">
        {hits.map((h) => (
          <li key={h.href}>
            <small>{h.kind}</small>
            <a href={h.href}>{h.title}</a>
          </li>
        ))}
      </ul>
      {!hits.length && (
        <p className="empty">
          No published records match this search and its filters.
        </p>
      )}
    </>
  );
}
