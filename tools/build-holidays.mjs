// 内閣府「国民の祝日」CSV（Shift_JIS）を data/holidays.js に変換する。
// 使い方: node tools/build-holidays.mjs <syukujitsu.csv のパス> [取得日 YYYY-MM-DD]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const src = process.argv[2];
if (!src) { console.error("usage: node tools/build-holidays.mjs <csv> [fetched-date]"); process.exit(1); }
const fetched = process.argv[3] || new Date().toISOString().slice(0, 10);
const text = new TextDecoder("shift_jis").decode(readFileSync(src));
const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
const header = lines.shift();
const days = {};
for (const line of lines) {
  const [d, name] = line.split(",").map((s) => s.trim());
  const m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(d);
  if (!m || !name) throw new Error("unexpected line: " + line);
  const key = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  if (days[key]) throw new Error("duplicate: " + key);
  days[key] = name;
}
const keys = Object.keys(days).sort();
const data = {
  source: "内閣府「国民の祝日」について（https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html）のCSVを加工して作成",
  fetched,
  count: keys.length,
  firstYear: Number(keys[0].slice(0, 4)),
  lastYear: Number(keys[keys.length - 1].slice(0, 4)),
  days: Object.fromEntries(keys.map((k) => [k, days[k]])),
};
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "holidays.js");
writeFileSync(out,
  "// 自動生成: node tools/build-holidays.mjs で作成。手で編集しない。\n" +
  "// " + data.source + "\n" +
  "(function (root) {\n  var KIJITSU_HOLIDAYS = " + JSON.stringify(data) + ";\n" +
  "  if (typeof module !== \"undefined\" && module.exports) module.exports = KIJITSU_HOLIDAYS;\n" +
  "  else root.KIJITSU_HOLIDAYS = KIJITSU_HOLIDAYS;\n})(this);\n");
console.log(`header: ${header}`);
console.log(`count=${data.count} range=${keys[0]}..${keys[keys.length - 1]} fetched=${fetched}`);
