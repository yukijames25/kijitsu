// 画面の配線だけ。計算はすべて core/kijitsu.js。
(function () {
  "use strict";
  var H = window.KIJITSU_HOLIDAYS, K = window.Kijitsu, tab = "days";
  var $ = function (id) { return document.getElementById(id); };
  function pad(n) { return ("0" + n).slice(-2); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  var q = /[?&]start=(\d{4}-\d{2}-\d{2})/.exec(location.search);
  $("start").value = q ? q[1] : today();
  $("end").value = $("start").value;
  $("src").textContent = H.source + "（" + H.firstYear + "〜" + H.lastYear + " 年・" + H.count + " 件・" + H.fetched + " 取得）";

  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function list(title, items) {
    var f = document.createDocumentFragment(); f.appendChild(el("h3", title));
    var ul = el("ul"); items.forEach(function (s) { ul.appendChild(el("li", s)); }); f.appendChild(ul); return f;
  }
  function render() {
    document.querySelectorAll("[data-for]").forEach(function (e) { e.hidden = e.getAttribute("data-for").split(" ").indexOf(tab) < 0; });
    $("civilOpts").hidden = $("mode").value !== "civil";
    $("nLabel").textContent = tab === "months" ? "月数" : tab === "biz" ? "営業日数（前はマイナス）" : "日数";
    $("startLabel").textContent = tab === "biz" ? "基準日" : tab === "between" ? "始まりの日" : "起算のもとになる日（できごとの日）";
    var out = $("out"); out.textContent = "";
    try {
      var n = Number($("n").value), r;
      var o = { mode: $("mode").value, includeFirstDay: $("first").checked, saturday: $("sat").checked, yearEnd: $("ye").checked };
      if (tab === "days") r = K.withinDays($("start").value, n, H, o);
      else if (tab === "months") r = K.withinMonths($("start").value, n, H, o);
      else if (tab === "biz") r = K.addBusinessDays($("start").value, n, H, { yearEnd: $("bizYe").checked });
      else r = K.businessDaysBetween($("start").value, $("end").value, H, { yearEnd: $("bizYe").checked });
      if (tab === "between") {
        out.appendChild(el("div", r.count + " 営業日", "big"));
        out.appendChild(el("div", "暦日 " + r.calendarDays + " 日（両端を含む）のうち、休み " + r.skipped.length + " 日"));
      } else {
        out.appendChild(el("div", tab === "biz" ? r.endLabel : "期限 " + r.endLabel + " の終わりまで", "big"));
        if (r.rawEnd && r.rawEnd !== r.end) out.appendChild(el("div", "休みで延長する前の末日: " + K.label(K.parse(r.rawEnd))));
      }
      out.appendChild(list("飛ばした日", r.skipped.length ? r.skipped.map(function (s) { return s.label + " " + s.reason; }) : ["なし"]));
      out.appendChild(list("使った規則・根拠", r.rules));
      r.warnings.forEach(function (w) { out.appendChild(el("div", w, "warn")); });
    } catch (e) { out.appendChild(el("div", e.message, "err")); }
  }
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      tab = b.getAttribute("data-tab");
      document.querySelectorAll(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      if (tab === "months" && $("n").value === "7") $("n").value = "1";
      render();
    });
  });
  ["start", "end", "n", "mode", "first", "sat", "ye", "bizYe"].forEach(function (id) {
    $(id).addEventListener("input", render); $(id).addEventListener("change", render);
  });
  render();
})();
