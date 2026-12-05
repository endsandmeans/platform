import { EditionFormFields } from "../primitives/PublishedDataVersion";
import { MetricMethodLink } from "../primitives/ResearchContent";
import type { FilterOption } from "../../lib/queries/getFilterOptions";
import { ResearchLink, SupportingText } from "../primitives/ResearchContent";
import { copy } from "../copy";
import { slot, componentOptions } from "../appearance";
import {
  Form,
  Row,
  Col,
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
    label: copy.filterRelationshipLabel,
    control: "filter-relationship-type",
  },
  {
    name: "place",
    label: copy.filterGeographyLabel,
    control: "filter-geography",
  },
  {
    name: "role",
    label: copy.filterGeographicRoleLabel,
    control: "filter-geographic-role",
  },
  { name: "from", label: copy.filterFromLabel, control: "filter-start-date" },
  { name: "to", label: copy.filterThroughLabel, control: "filter-end-date" },
] as const satisfies ReadonlyArray<{
  name: (typeof filterFields)[number];
  label: string;
  control: ControlName;
}>;

export function PreservedFields({
  params,
  names,
}: {
  params: Params;
  names: readonly string[];
}) {
  return <><EditionFormFields />{names.map(
    (name) =>
      queryValue(params, name) && (
        <FormControl
          data-ui="PreservedFields"
          key={name}
          type="hidden"
          name={name}
          value={queryValue(params, name)}
        />
      ),
  )}</>;
}
export function AtlasSearchForm({
  params = {},
  placement,
}: {
  params?: Params;
  placement: "navigation" | "results";
}) {
  const header = placement === "navigation";
  const label = header ? copy.navigationSearchLabel : copy.resultsSearchLabel;
  return (
    <Form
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
        {copy.submitSearchLabel}
      </Button>
    </Form>
  );
}
export function RelationshipFilterForm({
  params,
  options,
  action = routes.atlas,
}: {
  params: Params;
  options: FilterOption[];
  action?: string;
}) {
  const place = queryValue(params, "place");
  const selectedPlace = options.find(
    (option) =>
      option.key === "place" &&
      (option.value === place || option.label === place),
  );
  return (
    <Row
      as="form"
      data-ui="RelationshipFilterForm"
      method="get"
      action={action}
      {...slot("filterForm")}
    >
      {options.length > 1 && <MetricMethodLink metric="filter_order" />}
      <PreservedFields
        params={params}
        names={["q", "focus", "depth", "order", "basis"]}
      />
      {fields.map((f) => (
        <Col
          {...componentOptions.filterFieldColumn}
          {...slot("filterFieldColumn")}
          key={f.name}
        >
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
              defaultValue={
                f.name === "place"
                  ? (selectedPlace?.value ?? place)
                  : queryValue(params, f.name)
              }
            >
              <option value="">{copy.allFilterOption}</option>
              {options
                .filter((o) => o.key === f.name)
                .map((o) => (
                  <option key={o.value} value={o.value}>
                    {(o.label ?? o.value).replaceAll("_", " ")}
                  </option>
                ))}
            </FormSelect>
          )}
          {f.name === "place" && selectedPlace?.code && (
            <SupportingText>
              {copy.geographicCode(
                selectedPlace.code_scheme!,
                selectedPlace.code,
              )}
              {selectedPlace.reference_url?.startsWith("https://") ? (
                <ResearchLink
                  control="open-geographic-reference"
                  href={selectedPlace.reference_url}
                >
                  {selectedPlace.locator}
                </ResearchLink>
              ) : (
                selectedPlace.locator
              )}
            </SupportingText>
          )}
        </Col>
      ))}
      <Col
        {...componentOptions.filterSubmitColumn}
        {...slot("filterSubmitColumn")}
      >
        <Button type="submit" data-control="apply-relationship-filters">
          {copy.applyFiltersLabel}
        </Button>
      </Col>
    </Row>
  );
}
