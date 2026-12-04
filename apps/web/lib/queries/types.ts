export type SourcePointer = {
  source_id: string | null;
  assertion_id?: string | null;
  classification?: string;
};
export type EntityIdentifier = SourcePointer & {
  namespace: string;
  identifier: string;
};
export type SourceRecord = SourcePointer & {
  id: string;
  publisher: string;
  source_key: string;
  version: number;
  original_url: string;
  publisher_item_url: string | null;
  retrieved_at: Date;
  published_on: Date | null;
  filed_on: Date | null;
  license: string;
  source_kind: string;
  extraction: string;
  transformation: string;
  checksum_sha256: string | null;
};
export type Claim = SourcePointer & {
  id: string;
  revision: number;
  subject: string;
  object: string;
  src: string;
  dst: string;
  statement: string;
  classification: string;
  predicate: string;
  challenged: boolean;
  attribution: string;
  methodology: string;
  limitations: string;
  effective_from: Date | null;
  locator: string;
};
export type CitationRecord = SourceRecord & { locator: string; stance: string };
export type ImportCoverage = SourcePointer & {
  source: string;
  period: string;
  archive_sha256: string;
  sample_rule: string;
  imported_at: Date;
  selected_count: number;
  eligible_count: number;
  jurisdiction: string;
};
export type FinancialTotal = SourcePointer & {
  currency: string;
  gross_known: string | null;
  external_known: string | null;
  internal_known: string | null;
  outgoing_known: string | null;
  unknown_amounts: string;
  transaction_count: string;
};
