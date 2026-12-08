-- The primary key serves entity-first reads. A filing can find its cited
-- organizations through this index without scanning unrelated associations.
-- The migration runner uses a transaction, so build this index in that batch.
CREATE INDEX entity_source_filing ON core.entity_source(dataset,source_id,entity_id);
