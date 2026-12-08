// Only the query budget runner loads this hook.
const { appendFileSync } = require("node:fs");
const { Client } = require("pg");

const query = Client.prototype.query;
Client.prototype.query = function (...args) {
  appendFileSync(process.env.EM_TEST_QUERY_COUNT, "1");
  return query.apply(this, args);
};
