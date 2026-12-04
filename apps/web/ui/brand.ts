import { copy } from "./copy";
export const atlasBrand = {
  name: copy.brandName,
  tagline: copy.brandTagline,
  description: copy.brandDescription,
} as const;
