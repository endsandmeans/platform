// Next's Web Request has no peer socket. Admit requests at the Node HTTP
// boundary, where the transport supplies the address, before Next handles them.
const { channel } = require("node:diagnostics_channel");
const { randomBytes } = require("node:crypto");
const policy = require("../apps/web/ui/metric-registry.json").watch_publication["2"].parameters;
const token = process.env.EM_WATCH_GATE || randomBytes(32).toString("hex");
process.env.EM_WATCH_GATE = token;
const clients = new Map();
const interval = 60_000;
setInterval(() => {
  const now = Date.now();
  for (const [peer,bucket] of clients) if (now >= bucket.until) clients.delete(peer);
}, interval).unref();
channel("http.server.request.start").subscribe(({request}) => {
  delete request.headers["x-em-watch-gate"];
  delete request.headers["x-em-watch-limited"];
  if (request.url?.split("?")[0].replace(/\/$/,"") !== "/api/v1/watch") return;
  const peer = request.socket.remoteAddress;
  if (!peer) return;
  const now = Date.now();
  let bucket = clients.get(peer);
  if (!bucket || bucket.until <= now) {
    bucket = {until:now+interval,count:0};
    clients.set(peer,bucket);
  }
  bucket.count++;
  request.headers["x-em-watch-gate"] = token;
  request.headers["x-em-watch-limited"] = bucket.count > policy.requestsPerMinute ? "1" : "0";
});
