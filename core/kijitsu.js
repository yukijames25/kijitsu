// kijitsu core: 期限・営業日の計算（純関数・依存なし・通信なし）。
// 日付は "YYYY-MM-DD" 文字列。内部では UTC の通し日数で扱い、時差の影響を受けない。
(function (root) {
  "use strict";
  var DOW = ["日", "月", "火", "水", "木", "金", "土"];

  function parse(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s));
    if (!m) throw new Error("日付は YYYY-MM-DD で指定してください: " + s);
    var y = +m[1], mo = +m[2], d = +m[3];
    var n = Date.UTC(y, mo - 1, d) / 864e5;
    if (fmt(n) !== s) throw new Error("存在しない日付です: " + s);
    return n;
  }
  function fmt(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  function ymd(n) { var d = new Date(n * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() }; }
  function label(n) { var p = ymd(n); return p.y + "/" + p.m + "/" + p.d + "（" + DOW[p.w] + "）"; }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

  // 休日の種類を返す（休日でなければ null）。
  // kinds: { sunday, saturday, holiday, yearEnd }
  function offReason(n, H, kinds) {
    var s = fmt(n), p = ymd(n);
    if (kinds.holiday && H.days[s]) return H.days[s] === "休日" ? "振替休日など（祝日法の休日）" : H.days[s];
    if (kinds.yearEnd && ((p.m === 12 && p.d >= 29) || (p.m === 1 && p.d <= 3))) return "年末年始（12/29〜1/3）";
    if (kinds.sunday && p.w === 0) return "日曜日";
    if (kinds.saturday && p.w === 6) return "土曜日";
    return null;
  }

  function rangeWarn(ns, H) {
    var bad = {};
    ns.forEach(function (n) { var y = ymd(n).y; if (y < H.firstYear || y > H.lastYear) bad[y] = 1; });
    var ys = Object.keys(bad);
    return ys.length ? ["祝日データ範囲外: " + ys.join("・") + " 年（収録は " + H.firstYear + "〜" + H.lastYear + " 年）。この年の祝日は数えていません。"] : [];
  }

  var MODES = {
    // 民法 142 条: 日曜・国民の祝日・その他の休日。土曜と年末年始は「その他の休日」に含めるかを選べる。
    civil: { sunday: true, holiday: true, saturday: false, yearEnd: false },
    // 行政機関の休日に関する法律 1 条: 日曜・土曜・祝日法の休日・12/29〜1/3。
    admin: { sunday: true, saturday: true, holiday: true, yearEnd: true },
    none: { sunday: false, saturday: false, holiday: false, yearEnd: false }
  };
  function kindsFor(opt) {
    var base = MODES[opt.mode || "civil"];
    if (!base) throw new Error("mode は civil / admin / none");
    var k = { sunday: base.sunday, saturday: base.saturday, holiday: base.holiday, yearEnd: base.yearEnd };
    if (opt.mode === "civil" || !opt.mode) { if (opt.saturday) k.saturday = true; if (opt.yearEnd) k.yearEnd = true; }
    return k;
  }
  var LAW_EXT = {
    civil: "民法 142 条（末日が日曜・祝日その他の休日で、その日に取引をしない慣習があるときは翌日に満了）",
    admin: "行政機関の休日に関する法律 2 条（期限の末日が行政機関の休日なら翌日に満了）",
    none: "延長なし"
  };

  // 末日が休日なら翌日へ延ばす。飛ばした日を記録。
  function extend(end, H, kinds, skipped) {
    var guard = 0;
    for (;;) {
      var r = offReason(end, H, kinds);
      if (!r) return end;
      skipped.push({ date: fmt(end), label: label(end), reason: r });
      end++;
      if (++guard > 60) throw new Error("延長が長すぎます");
    }
  }

  // 1. 起算日から N 日以内
  // opt: { mode: civil|admin|none, includeFirstDay: bool（午前0時始まりなど）, saturday, yearEnd }
  function withinDays(start, days, H, opt) {
    opt = opt || {};
    if (!(days >= 1) || days !== Math.floor(days)) throw new Error("日数は 1 以上の整数");
    var s = parse(start), mode = opt.mode || "civil", kinds = kindsFor(opt);
    var first = opt.includeFirstDay ? s : s + 1;
    var raw = first + days - 1, skipped = [];
    var end = extend(raw, H, kinds, skipped);
    var rules = [opt.includeFirstDay
      ? "民法 140 条ただし書（午前 0 時から始まるので初日を算入）"
      : "民法 140 条（初日不算入。" + label(s) + " は数えず " + label(first) + " を 1 日目とする）",
      "民法 141 条（末日の終了で満了）"];
    if (mode !== "none") rules.push(LAW_EXT[mode]);
    return { kind: "withinDays", start: fmt(s), firstDay: fmt(first), rawEnd: fmt(raw), end: fmt(end), endLabel: label(end),
      skipped: skipped, rules: rules, warnings: rangeWarn([s, end], H) };
  }

  // 3. N か月以内（民法 143 条）
  function withinMonths(start, months, H, opt) {
    opt = opt || {};
    if (!(months >= 1) || months !== Math.floor(months)) throw new Error("月数は 1 以上の整数");
    var s = parse(start), mode = opt.mode || "civil", kinds = kindsFor(opt);
    var first = opt.includeFirstDay ? s : s + 1, f = ymd(first), raw, note;
    var tm = f.m - 1 + months, ty = f.y + Math.floor(tm / 12); tm = tm % 12 + 1;
    if (f.d === 1) {
      raw = parse(ty + "-" + pad(tm) + "-01") - 1;
      note = "民法 143 条 1 項（月の初めから数えるので、暦に従い " + label(raw) + " で満了）";
    } else if (f.d <= daysInMonth(ty, tm)) {
      raw = parse(ty + "-" + pad(tm) + "-" + pad(f.d)) - 1;
      note = "民法 143 条 2 項本文（起算日 " + label(first) + " の応当日 " + label(raw + 1) + " の前日に満了）";
    } else {
      raw = parse(ty + "-" + pad(tm) + "-" + pad(daysInMonth(ty, tm)));
      note = "民法 143 条 2 項ただし書（" + ty + "/" + tm + " には " + f.d + " 日がないので、その月の末日に満了）";
    }
    var skipped = [], end = extend(raw, H, kinds, skipped);
    var rules = [opt.includeFirstDay ? "民法 140 条ただし書（初日を算入）" : "民法 140 条（初日不算入）", note];
    if (mode !== "none") rules.push(LAW_EXT[mode]);
    return { kind: "withinMonths", start: fmt(s), firstDay: fmt(first), rawEnd: fmt(raw), end: fmt(end), endLabel: label(end),
      skipped: skipped, rules: rules, warnings: rangeWarn([s, end], H) };
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function bizKinds(opt) { return { sunday: true, saturday: true, holiday: true, yearEnd: opt.yearEnd !== false }; }

  // 2. N 営業日後（負なら前）。基準日は数えない。
  // opt: { yearEnd: true（12/29〜1/3 も休み。既定 true） }
  function addBusinessDays(start, n, H, opt) {
    opt = opt || {};
    if (n !== Math.floor(n) || n === 0) throw new Error("営業日数は 0 以外の整数");
    var s = parse(start), kinds = bizKinds(opt), step = n > 0 ? 1 : -1, left = Math.abs(n), d = s, skipped = [], guard = 0;
    while (left > 0) {
      d += step;
      var r = offReason(d, H, kinds);
      if (r) skipped.push({ date: fmt(d), label: label(d), reason: r }); else left--;
      if (++guard > 5000) throw new Error("範囲が大きすぎます");
    }
    return { kind: "addBusinessDays", start: fmt(s), end: fmt(d), endLabel: label(d), skipped: skipped,
      rules: ["営業日 = 土日・国民の祝日・休日" + (kinds.yearEnd ? "・年末年始（12/29〜1/3）" : "") + " を除いた日。基準日 " + label(s) + " は数えない"],
      warnings: rangeWarn([s, d], H) };
  }

  // 4. 2 つの日付の間の営業日数（両端を含む）。
  function businessDaysBetween(a, b, H, opt) {
    opt = opt || {};
    var x = parse(a), y = parse(b);
    if (y < x) { var t = x; x = y; y = t; }
    if (y - x > 3700) throw new Error("範囲が大きすぎます（10 年まで）");
    var kinds = bizKinds(opt), count = 0, skipped = [];
    for (var d = x; d <= y; d++) {
      var r = offReason(d, H, kinds);
      if (r) skipped.push({ date: fmt(d), label: label(d), reason: r }); else count++;
    }
    return { kind: "businessDaysBetween", start: fmt(x), end: fmt(y), count: count, calendarDays: y - x + 1, skipped: skipped,
      rules: ["両端の日を含めて数える（" + label(x) + "〜" + label(y) + "）。土日・祝日" + (kinds.yearEnd ? "・年末年始" : "") + " を除く"],
      warnings: rangeWarn([x, y], H) };
  }

  var api = { withinDays: withinDays, withinMonths: withinMonths, addBusinessDays: addBusinessDays,
    businessDaysBetween: businessDaysBetween, label: label, parse: parse, fmt: fmt };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Kijitsu = api;
})(this);
