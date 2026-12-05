-- Chain sentences have a separate version history from individual claims.
CREATE TABLE core.public_chain_template (
    version integer PRIMARY KEY CHECK (version > 0),
    contents jsonb NOT NULL CHECK (jsonb_typeof(contents) = 'object')
);
CREATE TRIGGER retain_public_chain_template BEFORE UPDATE OR DELETE ON core.public_chain_template
    FOR EACH ROW EXECUTE FUNCTION core.immutable();
