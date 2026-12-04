CREATE TABLE core.entity_attribute (
    dataset core.dataset NOT NULL,
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    entity_id uuid NOT NULL,
    attribute text NOT NULL CHECK (attribute IN ('name','type','description','stated_mission',
        'registration_detail','address','leadership_role')),
    series text NOT NULL DEFAULT '',
    revision integer NOT NULL CHECK (revision>0),
    value text NOT NULL CHECK (btrim(value)<>''),
    source_id uuid NOT NULL,
    locator text NOT NULL CHECK (btrim(locator)<>''),
    classification core.claim_class NOT NULL,
    methodology text NOT NULL REFERENCES core.methodology,
    source_period integer NOT NULL DEFAULT 0,
    reviewed boolean NOT NULL DEFAULT false,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (dataset,id),
    UNIQUE (dataset,entity_id,attribute,series,revision),
    UNIQUE (dataset,entity_id,attribute,series,source_id,locator),
    FOREIGN KEY (dataset,entity_id) REFERENCES core.entity,
    FOREIGN KEY (dataset,source_id) REFERENCES core.source_record,
    CHECK (attribute NOT IN ('name','type') OR series='')
);
CREATE TRIGGER entity_attribute_history BEFORE UPDATE OR DELETE ON core.entity_attribute
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
CREATE FUNCTION core.record_entity_attribute(ds core.dataset,entity_key uuid,field text,series_key text,
    words text,document uuid,source_locator text,period_key integer,confidence core.claim_class,verified boolean)
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE old core.entity_attribute; next_revision integer; result uuid;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended(ds::text||entity_key::text||field||series_key,0));
    SELECT * INTO old FROM core.entity_attribute a WHERE
        (a.dataset,a.entity_id,a.attribute,a.series,a.source_id,a.locator)=(ds,entity_key,field,series_key,document,source_locator);
    IF FOUND THEN
        IF (old.value,old.classification,old.source_period,old.reviewed) IS DISTINCT FROM (words,confidence,period_key,verified) THEN
            RAISE EXCEPTION 'Conflicting attribute extraction from the same version and locator';
        END IF;
        RETURN old.id;
    END IF;
    SELECT coalesce(max(a.revision),0)+1 INTO next_revision FROM core.entity_attribute a
        WHERE (a.dataset,a.entity_id,a.attribute,a.series)=(ds,entity_key,field,series_key);
    INSERT INTO core.entity_attribute(dataset,entity_id,attribute,series,revision,value,source_id,locator,classification,
        methodology,source_period,reviewed) VALUES(ds,entity_key,field,series_key,next_revision,words,document,source_locator,
        confidence,'1',period_key,verified) RETURNING id INTO result;
    RETURN result;
END $$;

CREATE FUNCTION core.extract_entity_attributes(ds core.dataset,entity_key uuid,document uuid)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    e core.entity; s core.source_record; record jsonb; name_value text; name_field text; kind_value text;
    type_field text; identity_field text; period_key integer:=0; fixture jsonb;
BEGIN
    SELECT * INTO STRICT e FROM core.entity WHERE (dataset,id)=(ds,entity_key);
    SELECT * INTO STRICT s FROM core.source_record WHERE (dataset,id)=(ds,document);
    record:=s.original;
    IF ds='synthetic' AND s.source_key='Fictional entity register' THEN
        fixture:=record->'entities'->entity_key::text;
        IF fixture IS NULL THEN RETURN; END IF;
        name_value:=fixture->>'name'; kind_value:=fixture->>'type';
        name_field:='entities.'||entity_key::text||'.name'; type_field:='entities.'||entity_key::text||'.type';
    ELSIF ds='public_record' AND s.publisher='Federal Election Commission' AND record ?& ARRAY['CMTE_ID','CMTE_NM'] THEN
        identity_field:='CMTE_ID'; type_field:='CMTE_ID';
        period_key:=coalesce((substring(s.original_url FROM '/bulk-downloads/([0-9]{4})/'))::int*100,0);
        IF EXISTS (SELECT FROM core.external_id x WHERE (x.dataset,x.entity_id)=(ds,entity_key)
             AND x.namespace='FEC committee ID' AND x.identifier=record->>identity_field) THEN
            kind_value:='organization'; name_field:='CMTE_NM'; name_value:=btrim(record->>name_field);
        ELSIF e.kind='registration' AND s.source_key=record->>identity_field THEN
            kind_value:='registration'; name_field:=identity_field; name_value:='Committee registration '||(record->>identity_field);
        ELSE RETURN; END IF;
    ELSIF ds='public_record' AND s.publisher='Internal Revenue Service' AND record ?& ARRAY['EIN','OBJECT_ID','TAXPAYER_NAME','RETURN_TYPE'] THEN
        identity_field:='EIN'; type_field:='RETURN_TYPE';
        IF record->>'TAX_PERIOD' ~ '^[0-9]{6}$' THEN period_key:=(record->>'TAX_PERIOD')::int; END IF;
        IF EXISTS (SELECT FROM core.external_id x WHERE (x.dataset,x.entity_id)=(ds,entity_key)
             AND x.namespace='IRS EIN' AND x.identifier=record->>identity_field) THEN
            kind_value:='organization'; name_field:='TAXPAYER_NAME'; name_value:=btrim(record->>name_field);
        ELSIF e.kind='filing' AND s.source_key=record->>'OBJECT_ID' THEN
            kind_value:='filing'; name_field:='OBJECT_ID'; name_value:='Form 990 filing '||(record->>name_field);
        ELSE RETURN; END IF;
    ELSE RETURN; END IF;
    PERFORM core.record_entity_attribute(ds,entity_key,'name','',name_value,document,name_field,period_key,'documented',true);
    PERFORM core.record_entity_attribute(ds,entity_key,'type','',kind_value,document,type_field,period_key,'documented',true);
    IF identity_field IS NOT NULL THEN
        PERFORM core.record_entity_attribute(ds,entity_key,'registration_detail',identity_field,record->>identity_field,document,
            identity_field,period_key,'documented',true);
    END IF;
END $$;
CREATE FUNCTION core.extract_linked_attributes() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM core.extract_entity_attributes(NEW.dataset,NEW.entity_id,NEW.source_id);
    RETURN NEW;
END $$;
CREATE TRIGGER linked_entity_attributes AFTER INSERT ON core.entity_source FOR EACH ROW EXECUTE FUNCTION core.extract_linked_attributes();
DO $$ DECLARE link record;
BEGIN
    FOR link IN SELECT x.* FROM core.entity_source x JOIN core.source_record s ON (s.dataset,s.id)=(x.dataset,x.source_id)
        ORDER BY s.retrieved_at,s.version,s.id,x.entity_id LOOP
        PERFORM core.extract_entity_attributes(link.dataset,link.entity_id,link.source_id);
    END LOOP;
END $$;
CREATE TRIGGER preserve_entity_seed BEFORE UPDATE OF name,kind ON core.entity FOR EACH ROW
    WHEN (OLD.name IS DISTINCT FROM NEW.name OR OLD.kind IS DISTINCT FROM NEW.kind) EXECUTE FUNCTION core.immutable();

CREATE VIEW core.ranked_attributes AS
SELECT a.*,row_number() OVER(PARTITION BY a.dataset,a.entity_id,a.attribute,a.series
    ORDER BY a.source_period DESC,s.retrieved_at DESC,s.version DESC,a.revision DESC,a.id) AS position
FROM core.entity_attribute a JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id);

CREATE OR REPLACE VIEW api.entity WITH (security_barrier=true) AS
WITH documents AS MATERIALIZED (SELECT dataset,id FROM api.source),
authorized AS MATERIALIZED (
    SELECT x.dataset,x.entity_id FROM core.entity_source x LEFT JOIN documents s
      ON (x.dataset::text,x.source_id)=(s.dataset,s.id)
    GROUP BY x.dataset,x.entity_id HAVING bool_and(s.id IS NOT NULL)
), attributes AS MATERIALIZED (
    SELECT a.* FROM core.ranked_attributes a JOIN documents s ON (s.dataset,s.id)=(a.dataset::text,a.source_id)
    WHERE a.position=1 AND a.reviewed AND a.attribute IN ('name','type')
)
SELECT e.dataset::text,e.id,k.value AS kind,n.value AS name,n.source_id AS name_source_id,
       n.id AS name_attribute_id,k.source_id AS type_source_id,k.id AS type_attribute_id
FROM core.entity e JOIN attributes n ON (n.dataset,n.entity_id)=(e.dataset,e.id) AND n.attribute='name'
JOIN attributes k ON (k.dataset,k.entity_id)=(e.dataset,e.id) AND k.attribute='type'
WHERE e.publishable AND (e.dataset,e.id) IN (SELECT * FROM authorized)
 AND k.value NOT IN ('objective','outcome')
 AND (k.value<>'campaign' OR (e.dataset::text,e.id) IN(SELECT dataset,entity_id FROM api.campaign_declaration));

CREATE VIEW api.entity_attribute WITH (security_barrier=true) AS
WITH admitted AS MATERIALIZED (SELECT dataset,id FROM api.entity), documents AS MATERIALIZED (SELECT dataset,id FROM api.source)
SELECT a.dataset::text,a.id,a.entity_id,a.attribute,a.series,a.revision,a.value,a.source_id,a.locator,
    a.classification::text,a.methodology,a.recorded_at,a.position=1 AS is_current
FROM core.ranked_attributes a JOIN admitted e ON (e.dataset,e.id)=(a.dataset::text,a.entity_id)
JOIN documents d ON (d.dataset,d.id)=(a.dataset::text,a.source_id)
JOIN core.source_record s ON (s.dataset,s.id)=(a.dataset,a.source_id)
JOIN core.admitted_terms t ON t.terms_key=s.terms_key
WHERE a.reviewed AND (a.attribute IN ('name','type','registration_detail') OR
  ((t.policy->'display_attributes') ? a.attribute AND (a.attribute<>'stated_mission' OR EXISTS(
    SELECT FROM api.objective_source_entry o WHERE (o.entity_id,o.source_id,o.quotation)=(a.entity_id,a.source_id,a.value)))));

CREATE OR REPLACE VIEW api.alias WITH (security_barrier=true) AS
SELECT DISTINCT a.dataset,a.entity_id,a.value AS name FROM api.entity_attribute a
JOIN api.entity e ON (e.dataset,e.id)=(a.dataset,a.entity_id)
WHERE a.attribute='name' AND NOT a.is_current AND a.value<>e.name;
GRANT SELECT ON api.entity_attribute TO em_reader,em_demo_reader;
