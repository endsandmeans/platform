ALTER TABLE core.geography DROP CONSTRAINT geography_role_check;
ALTER TABLE core.geography ADD CONSTRAINT geography_role_check CHECK
    (role IN ('funding_origin','activity','registration','headquarters','target','beneficiary','filing_jurisdiction'));
