// One Next instance writes .next. Expose only the wedding pages and their same-origin actions.
const http = require("node:http");
const net = require("node:net");
const [ip, bits] = process.argv.slice(2);
if (!net.isIPv4(ip) || !/^\d+$/.test(bits) || +bits < 8 || +bits > 32) throw Error("IPv4 non valido");
const subnet = new net.BlockList();
const mask = 0xffffffff << (32 - Number(bits));
const network = ip.split(".").map((part,i) => Number(part) & (mask >>> (24 - i*8)) & 255).join(".");
subnet.addSubnet(network, +bits);
const authority = ip + ":3000";
const api = /^\/api\/rsvp\/[a-f0-9]{64}$/i;
const admin = /^\/(?:admin(?:\/access)?|guestList|api\/admin\/(?:session|guests|rsvp-token))$/;
const guest = /^\/(?:invite(?:\/[a-f0-9]{64}(?:\/rsvp)?)?|rsvp\/[a-f0-9]{64}|_next\/image|assets\/images\/(?:left|right)-flower\.webp|favicon\.ico|_next\/static\/[A-Za-z0-9_./%()[\]-]+)?$/i;
http.createServer((req,res) => {
  const path = req.url.split("?")[0];
  const origin = req.headers.origin;
  if(path==="/_next/image" && new URL(req.url,"http://local").searchParams.get("url")!=="/assets/tenuta-la-quassa.png"){res.writeHead(403).end();return}
  const allowed = api.test(path) || admin.test(path);
  const read = ["GET","HEAD"].includes(req.method);
  if (!subnet.check(req.socket.remoteAddress) || req.headers.host !== authority ||
      (origin && origin !== "http://" + authority) ||
      /(\.\.|%2e|%2f|%5c|%25)/i.test(path) ||
      !(read ? guest.test(path) || path === "/images/Ispra.svg" || path === "/matrimonio.ics" || path === "/indicazioni" || allowed || path === "/guestlist" : req.method === "POST" && allowed && origin)) {
    res.writeHead(403).end();
    return;
  }
  const headers = { host: authority, "x-forwarded-for": req.socket.remoteAddress };
  for (const key of ["cookie","next-action","accept","content-type","content-length","origin","rsc","next-router-state-tree","next-router-prefetch","next-url"]) {
    if (req.headers[key]) headers[key] = req.headers[key];
  }
  const upstream = http.request({ hostname:"127.0.0.1", port:3000, path:req.url, method:req.method, headers }, reply => {
    reply.headers["referrer-policy"] = admin.test(path) ? "same-origin" : "no-referrer";
    res.writeHead(reply.statusCode,reply.headers);
    reply.pipe(res);
  });
  upstream.on("error", () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.pipe(upstream);
}).listen(3000,ip);
setTimeout(() => process.exit(0), 2 * 60 * 60 * 1000);
