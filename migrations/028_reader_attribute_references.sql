-- Reader projections execute this pure field-identifier function under caller privileges.
GRANT EXECUTE ON FUNCTION core.attribute_reference(uuid,text,text,uuid,text) TO em_reader,em_demo_reader;
