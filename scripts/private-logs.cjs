// Next 14 records request URLs in .next/trace even with access logs hidden.
// This preload is confined to the development CLI and its server worker.
const { reporter } = require("next/dist/trace/report");
const redact = value => value.replace(/[a-f0-9]{64}/gi, "[redacted]");
const report = reporter.report.bind(reporter);
reporter.report = event => {
  if (typeof event.name === "string") event = { ...event, name: redact(event.name) };
  if (event.tags) event = { ...event, tags: JSON.parse(redact(JSON.stringify(event.tags))) };
  report(event);
};
for (const stream of [process.stdout, process.stderr]) {
  const write = stream.write.bind(stream);
  stream.write = (chunk, ...args) => write(typeof chunk === "string" ? redact(chunk) : chunk, ...args);
}
