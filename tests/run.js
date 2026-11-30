// node tests/run.js — 依存なし。正解はカレンダーを見て手で決めた値。
"use strict";
var K = require("../core/kijitsu.js"), H = require("../data/holidays.js");
var pass = 0, fail = 0;
function t(name, got, want) {
  var ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : "\n     got  " + JSON.stringify(got) + "\n     want " + JSON.stringify(want)));
}
function skippedDates(r) { return r.skipped.map(function (s) { return s.date; }); }

// --- N 日以内（民法 140・142 条 / 行政機関の休日） ---
var r = K.withinDays("2026-12-25", 7, H, { mode: "civil" });
t("01 年末年始 民法: 12/25 から 7 日 → 末日 1/1 元日 → 1/2（土曜は延長しない）", [r.end, skippedDates(r)], ["2027-01-02", ["2027-01-01"]]);
r = K.withinDays("2026-12-25", 7, H, { mode: "admin" });
t("02 年末年始 行政: 1/1・1/2・1/3 を飛ばして 1/4（月）", [r.end, skippedDates(r)], ["2027-01-04", ["2027-01-01", "2027-01-02", "2027-01-03"]]);
r = K.withinDays("2026-12-25", 7, H, { mode: "civil", yearEnd: true });
t("03 民法＋年末年始を休日扱い: 1/4", r.end, "2027-01-04");
r = K.withinDays("2026-04-24", 10, H, { mode: "civil" });
t("04 GW 民法: 4/24 から 10 日 → 5/4・5/5・5/6（振替休日）を飛ばし 5/7", [r.end, skippedDates(r)], ["2026-05-07", ["2026-05-04", "2026-05-05", "2026-05-06"]]);
r = K.withinDays("2026-09-07", 14, H, { mode: "civil" });
t("05 シルバーウィーク: 末日 9/21 敬老の日 → 9/22 休日 → 9/23 秋分の日 → 9/24", r.end, "2026-09-24");
r = K.withinDays("2026-11-01", 8, H, { mode: "none", includeFirstDay: true });
t("06 初日算入・延長なし（クーリングオフ型）: 11/1 から 8 日 → 11/8", r.end, "2026-11-08");
r = K.withinDays("2026-11-01", 8, H, { mode: "civil", includeFirstDay: true });
t("07 初日算入・民法延長: 11/8 は日曜 → 11/9", r.end, "2026-11-09");
r = K.withinDays("2026-11-01", 8, H, { mode: "civil" });
t("08 初日不算入: 11/1 から 8 日 → 11/9（月）", [r.firstDay, r.end], ["2026-11-02", "2026-11-09"]);

// --- N か月以内（民法 143 条） ---
r = K.withinMonths("2026-01-30", 1, H, { mode: "civil" });
t("09 応当日なし: 1/30 から 1 か月 → 起算日 1/31、2/31 がないので 2/28（土）", r.end, "2026-02-28");
r = K.withinMonths("2026-01-30", 1, H, { mode: "admin" });
t("10 応当日なし・行政: 2/28 土・3/1 日を飛ばして 3/2", r.end, "2026-03-02");
r = K.withinMonths("2024-01-30", 1, H, { mode: "civil" });
t("11 閏年: 2024/1/30 から 1 か月 → 2/29（木）", r.end, "2024-02-29");
r = K.withinMonths("2026-01-15", 1, H, { mode: "civil" });
t("12 応当日の前日: 1/15 から 1 か月 → 2/15（日）→ 2/16", [r.rawEnd, r.end], ["2026-02-15", "2026-02-16"]);
r = K.withinMonths("2026-03-31", 1, H, { mode: "civil" });
t("13 月初めから: 3/31 から 1 か月 → 起算日 4/1 → 4/30", r.end, "2026-04-30");
r = K.withinMonths("2026-11-30", 3, H, { mode: "civil" });
t("14 3 か月・年またぎ: 11/30 から → 2027/2/28（日）→ 3/1", [r.rawEnd, r.end], ["2027-02-28", "2027-03-01"]);
r = K.withinMonths("2025-11-30", 3, H, { mode: "none" });
t("15 閏年でない 2 月末: 2025/11/30 から 3 か月 → 2026/2/28", r.end, "2026-02-28");

// --- N 営業日後／前 ---
r = K.addBusinessDays("2026-04-30", 3, H);
t("16 GW 営業日: 4/30 の 3 営業日後 → 5/1, 5/7, 5/8", r.end, "2026-05-08");
r = K.addBusinessDays("2026-05-07", -1, H);
t("17 GW 営業日前: 5/7 の 1 営業日前 → 5/1", r.end, "2026-05-01");
r = K.addBusinessDays("2026-12-28", 1, H, { yearEnd: true });
t("18 年末年始休み: 12/28 の 1 営業日後 → 2027/1/4", [r.end, r.skipped.length], ["2027-01-04", 6]);
r = K.addBusinessDays("2026-12-28", 1, H, { yearEnd: false });
t("19 年末年始を営業: 12/28 の 1 営業日後 → 12/29", r.end, "2026-12-29");
r = K.addBusinessDays("2027-03-19", 1, H);
t("20 振替休日: 2027/3/19（金）の翌営業日 → 3/21 春分の日(日)・3/22 休日を飛ばし 3/23", r.end, "2027-03-23");

// --- 2 つの日付の間の営業日数 ---
r = K.businessDaysBetween("2026-05-01", "2026-05-08", H);
t("21 GW 区間: 5/1〜5/8 は 3 営業日", r.count, 3);
r = K.businessDaysBetween("2026-12-28", "2027-01-05", H, { yearEnd: true });
t("22 年末年始区間（休み扱い）: 12/28, 1/4, 1/5 の 3 営業日", r.count, 3);
r = K.businessDaysBetween("2026-12-28", "2027-01-05", H, { yearEnd: false });
t("23 年末年始区間（営業扱い）: 6 営業日", r.count, 6);
r = K.businessDaysBetween("2024-02-26", "2024-03-01", H);
t("24 閏年 2/29 を含む週: 5 営業日", r.count, 5);

// --- 警告・入力チェック ---
r = K.withinDays("2028-01-04", 10, H);
t("25 範囲外の年は警告", r.warnings.length, 1);
var threw = false; try { K.withinDays("2026-02-30", 1, H); } catch (e) { threw = true; }
t("26 存在しない日付はエラー", threw, true);
t("27 データ件数と範囲", [H.count, H.firstYear, H.lastYear], [1067, 1955, 2027]);

// --- 通信しないこと ---
var fs = require("fs"), path = require("path"), root = path.join(__dirname, "..");
var html = fs.readFileSync(path.join(root, "index.html"), "utf8");
var js = ["app.js", "core/kijitsu.js"].map(function (f) { return fs.readFileSync(path.join(root, f), "utf8"); }).join("\n");
t("28 CSP で通信を止めている（default-src 'none'・connect-src 'none'）", /default-src 'none'/.test(html) && /connect-src 'none'/.test(html), true);
t("29 通信・保存の API を使っていない", /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|<script[^>]+src="https?:/.test(js + html), false);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
