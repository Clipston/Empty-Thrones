import fs from "node:fs"; import { inside as I } from "../../js/ai.js";
const P = new Float32Array(fs.readFileSync(process.argv[2]).buffer.slice(0)); let at = 0; const parts = [];
for (const k in I.SIZES) { const n = I.SIZES[k], a = P.subarray(at, at + n); at += n; const s = Math.max(...a.map(Math.abs)) / 127 || 1; parts.push(s.toPrecision(5) + ":" + Buffer.from(Int8Array.from(a, x => Math.round(x / s)).buffer).toString("base64")); }
const f = new URL("../../js/ai.js", import.meta.url), src = fs.readFileSync(f, "utf8"); fs.writeFileSync(f, src.replace(/const WEIGHTS = "[^"]*";/, () => `const WEIGHTS = "${parts.join(" ")}";`));
console.log("packed", parts.join(" ").length);
