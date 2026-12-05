-- The sole real place is the federal filing jurisdiction already present on both samples.
-- The reference source is the IRS Form 8975 instructions, Schedule A, Part I.
INSERT INTO core.geographic_place VALUES
 ('public_record','00000000-0000-0000-0001-000000000001','ISO 3166-1 alpha-2','US'),
 ('synthetic','00000000-0000-0000-0002-000000000001','fictional','FC'),
 ('synthetic','00000000-0000-0000-0002-000000000002','fictional','FC-N'),
 ('synthetic','00000000-0000-0000-0002-000000000003','fictional','FC-S');
INSERT INTO core.geographic_version(dataset,id,place_id,parent_id,name,place_type,terms_key,reference_url,locator,verified) VALUES
 ('public_record','00000000-0000-0000-0003-000000000001','00000000-0000-0000-0001-000000000001',NULL,'United States','country','irs',
     'https://www.irs.gov/instructions/i8975','Schedule A, Part I, Tax Jurisdiction Information',true),
 ('synthetic','00000000-0000-0000-0004-000000000001','00000000-0000-0000-0002-000000000001',NULL,'Fictional Commonwealth','country','synthetic',
     'urn:endsandmeans:fixture:geography','Fictional jurisdiction register, FC',true),
 ('synthetic','00000000-0000-0000-0004-000000000002','00000000-0000-0000-0002-000000000002','00000000-0000-0000-0002-000000000001','Fictional North','subdivision','synthetic',
     'urn:endsandmeans:fixture:geography','Fictional jurisdiction register, FC-N',true),
 ('synthetic','00000000-0000-0000-0004-000000000003','00000000-0000-0000-0002-000000000003','00000000-0000-0000-0002-000000000001','Fictional South','subdivision','synthetic',
     'urn:endsandmeans:fixture:geography','Fictional jurisdiction register, FC-S',true);

-- Preserve any unmapped legacy label with the supporting assertion's terms, for later verification.
CREATE TEMP TABLE legacy_geographies ON COMMIT DROP AS
SELECT DISTINCT g.dataset,g.place,s.terms_key,
    md5(jsonb_build_array('legacy-place',g.dataset,g.place,s.terms_key)::text)::uuid AS place_id,
    md5(jsonb_build_array('legacy-place-version',g.dataset,g.place,s.terms_key)::text)::uuid AS version_id
FROM core.geography g JOIN core.assertion a ON (a.dataset,a.id)=(g.dataset,g.assertion_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
WHERE NOT EXISTS (SELECT FROM core.geographic_version v WHERE (v.dataset,v.name)=(g.dataset,g.place));
INSERT INTO core.geographic_place SELECT dataset,place_id,'legacy-'||terms_key,place_id::text FROM legacy_geographies;
INSERT INTO core.geographic_version(dataset,id,place_id,name,place_type,terms_key,reference_url,locator,verified)
SELECT dataset,version_id,place_id,place,'unclassified',terms_key,'','Legacy source label',false FROM legacy_geographies;

ALTER TABLE core.geography ADD COLUMN place_version_id uuid;
UPDATE core.geography g SET place_version_id=v.id FROM core.geographic_version v,core.assertion a,core.source_record s
WHERE (a.dataset,a.id)=(g.dataset,g.assertion_id) AND (s.dataset,s.id)=(a.dataset,a.source_id)
    AND (v.dataset,v.name)=(g.dataset,g.place) AND (v.verified OR v.terms_key=s.terms_key);
ALTER TABLE core.geography ALTER COLUMN place_version_id SET NOT NULL;
ALTER TABLE core.geography ADD FOREIGN KEY(dataset,place_version_id) REFERENCES core.geographic_version;
ALTER TABLE core.geography DROP CONSTRAINT geography_pkey;
ALTER TABLE core.geography ADD PRIMARY KEY(dataset,assertion_id,role,place_version_id);
CREATE OR REPLACE VIEW api.place WITH (security_barrier=true) AS
SELECT r.dataset,r.id AS assertion_id,p.name AS place,g.role,p.place_id,p.version_id AS place_version_id,p.code_scheme,p.code
FROM api.relationship r JOIN core.geography g ON (g.dataset::text,g.assertion_id)=(r.dataset,r.id)
JOIN api.geographic_reference p ON (p.dataset,p.version_id)=(g.dataset::text,g.place_version_id);
ALTER TABLE core.geography DROP COLUMN place;
CREATE INDEX geography_reference_role ON core.geography(dataset,place_version_id,role);
