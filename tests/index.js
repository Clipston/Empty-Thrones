// `node --test tests/` runs this file (newer Node versions treat a folder argument as one module): load every *.test.mjs next to it.
import { readdirSync } from "node:fs";
for (const f of readdirSync(new URL(".", import.meta.url)).filter(f => f.endsWith(".test.mjs")).sort()) await import("./" + f);
