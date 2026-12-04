import { slot } from "../appearance";
import {
  FormControl,
  FormSelect,
  FormLabel,
  Button,
} from "../primitives/bootstrap";
import { filterFields, queryValue, routes, type Params } from "../navigation";
import type { ControlName } from "../registry";

const fields = [
  {
    name: "category",
    label: "Relationship",
    control: "filter-relationship-type",
  },
  { name: "place", label: "Geography", control: "filter-geography" },
  { name: "role", label: "Geographic role", control: "filter-geographic-role" },
  { name: "from", label: "From", control: "filter-start-date" },
  { name: "to", label: "Through", control: "filter-end-date" },
] as const satisfies ReadonlyArray<{
  name: (typeof filterFields)[number];
  label: string;
  control: ControlName;
}>;

function PreservedFields({
  params,
  names,
}: {
  params: Params;
  names: readonly string[];
}) {
  return names.map(
    (name) =>
      queryValue(params, name) && (
        <input
          key={name}
          type="hidden"
          name={name}
          value={queryValue(params, name)}
        />
      ),
  );
}
export function AtlasSearchForm({
  params = {},
  placement,
}: {
  params?: Params;
  placement: "navigation" | "results";
}) {
  const header = placement === "navigation";
  const label = header ? "Search the atlas" : "Search records";
  return (
    <form
      data-ui="AtlasSearchForm"
      aria-label={label}
      role="search"
      method="get"
      action={routes.search}
      {...slot("searchForm")}
    >
      <FormControl
        data-control="search-query"
        aria-label={label}
        type="search"
        name="q"
        maxLength={150}
        defaultValue={queryValue(params, "q")}
        placeholder={header ? label : undefined}
      />
      <PreservedFields params={params} names={filterFields} />
      <Button data-control="submit-atlas-search" type="submit">
        Search
      </Button>
    </form>
  );
}
export function RelationshipFilterForm({
  params,
  options,
  action = routes.atlas,
}: {
  params: Params;
  options: { key: string; value: string }[];
  action?: string;
}) {
  return (
    <form
      data-ui="RelationshipFilterForm"
      method="get"
      action={action}
      {...slot("filterForm")}
    >
      <PreservedFields params={params} names={["q", "focus", "depth"]} />
      {fields.map((f) => (
        <div {...slot("filterFieldColumn")} key={f.name}>
          <FormLabel htmlFor={f.control}>{f.label}</FormLabel>
          {f.name === "from" || f.name === "to" ? (
            <FormControl
              type="date"
              data-control={f.control}
              id={f.control}
              name={f.name}
              defaultValue={queryValue(params, f.name)}
            />
          ) : (
            <FormSelect
              data-control={f.control}
              id={f.control}
              name={f.name}
              defaultValue={queryValue(params, f.name)}
            >
              <option value="">All</option>
              {options
                .filter((o) => o.key === f.name)
                .map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.value.replaceAll("_", " ")}
                  </option>
                ))}
            </FormSelect>
          )}
        </div>
      ))}
      <div {...slot("filterSubmitColumn")}>
        <Button type="submit" data-control="apply-relationship-filters">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
