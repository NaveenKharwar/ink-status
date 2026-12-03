import { existsSync, readFileSync, writeFileSync } from "node:fs";

const path = "status-page/data/response-times.json";
const data = existsSync(path)
  ? JSON.parse(readFileSync(path, "utf8"))
  : { "ink-app": {}, "ink-api": {} };
const date = new Date().toISOString().slice(0, 10);

for (const slug of ["ink-app", "ink-api"]) {
  const history = readFileSync(`history/${slug}.yml`, "utf8");
  const responseTime = Number(history.match(/^responseTime:\s*(\d+)/m)?.[1]);
  const status = history.match(/^status:\s*(\w+)/m)?.[1] ?? "unknown";

  if (Number.isFinite(responseTime)) {
    data[slug] ??= {};
    data[slug][date] ??= { responseTime, status };
  }
}

for (const slug of Object.keys(data)) {
  const dates = Object.keys(data[slug]).sort().slice(-30);
  data[slug] = Object.fromEntries(dates.map((key) => [key, data[slug][key]]));
}

writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
