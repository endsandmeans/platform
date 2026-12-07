import { optionalCalculation, rows } from "./client";
import type { EntityAttribute } from "./getEntityAttributes";

export type DatedProfileAttribute = Pick<EntityAttribute,
  "attribute" | "series" | "revision" | "value" | "source_id" | "locator" | "is_current"
> & {
  publisher_filed_at: string | null;
  filing_period: string | null;
  first_published_at: string | null;
};

type ProfileAttributeInputs = {
  attributes: EntityAttribute[] | null;
  dated_attributes: DatedProfileAttribute[] | null;
};

export async function getSyntheticProfileAttributeInputs(id: string): Promise<ProfileAttributeInputs | undefined> {
  return optionalCalculation(async () => {
    const [inputs] = await rows<ProfileAttributeInputs>(
      "SELECT * FROM api.synthetic_profile_attribute_inputs($1::uuid)",
      [id], "synthetic_profile_attribute_inputs",
    );
    return inputs;
  });
}
