/* 使い方ガイドの台本（kijitsu）。初めて開いた人には自動で再生する（約 38 秒）。
 * 年末年始の直前（2026/12/25）から 7 日を数えて、休みを飛ばす様子を見せる。
 * 終わったら（途中で閉じても）入力を見る前の状態に戻す。 */
window.addEventListener("load", function () {
  var $ = function (id) { return document.getElementById(id); };
  var IDS = ["start", "end", "n", "mode", "first", "sat", "ye", "bizYe"];
  var snap = null, token = 0;

  function fire(e) { e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); }
  function set(id, v) { var e = $(id); if (e.type === "checkbox") e.checked = v; else e.value = v; fire(e); }
  function curTab() { var b = document.querySelector('.tabs button[aria-selected="true"]'); return b ? b.getAttribute("data-tab") : "days"; }
  function setTab(t) { if (curTab() !== t) document.querySelector('.tabs button[data-tab="' + t + '"]').click(); }

  // 最初に今の入力を覚えておく（「戻る」で 1 枚目に来ても上書きしない）
  function save() {
    if (snap) return;
    snap = { tab: curTab(), v: {} };
    IDS.forEach(function (id) { var e = $(id); snap.v[id] = e.type === "checkbox" ? e.checked : e.value; });
  }
  function restore() {
    if (!snap) return;
    var s = snap; snap = null; token++;
    setTab(s.tab); // タブを替えると日数が変わることがあるので、タブを先に戻す
    IDS.forEach(function (id) { var e = $(id); if (e.type === "checkbox") e.checked = s.v[id]; else e.value = s.v[id]; });
    fire($("mode"));
  }
  // カーソルが部品に着いたころに値を入れる（動画らしく見せるため）。手順が先へ進んでいたら何もしない。
  function soon(fn) { var my = ++token; setTimeout(function () { if (my === token && snap) fn(); }, 1250); }
  // 例の条件（12/25 から 7 日、民法の数え方）にそろえる。「戻る」で戻ってきたときも同じ画面になるように。
  function base(mode) {
    save(); token++;
    setTab("days");
    set("first", false); set("sat", false); set("ye", false); set("bizYe", true);
    set("start", "2026-12-25"); set("n", "7");
    if (mode) set("mode", mode);
  }

  // ガイドを閉じたら（最後まで見ても、途中で閉じても）入力を元に戻す
  new MutationObserver(function (list) {
    list.forEach(function (m) {
      m.removedNodes.forEach(function (n) { if (n.getAttribute && n.getAttribute("role") === "dialog") restore(); });
    });
  }).observe(document.body, { childList: true });

  Tour.init({ key: "kijitsu-v2", steps: [
    { sel: ".lead", ms: 4600, onEnter: save,
      title: "期限の日を、正しく数えます",
      text: "祝日・年末年始・「初日は数えない」まで入れて計算します。通信はしません。" },
    { sel: "#start", act: "click", ms: 4400,
      onEnter: function () { save(); token++; setTab("days"); set("mode", "civil"); soon(function () { set("start", "2026-12-25"); }); },
      title: "1. できごとの日",
      text: "書類を受け取った日などを入れます。例は 12 月 25 日。" },
    { sel: "#n", act: "click", ms: 4000,
      onEnter: function () { base("civil"); set("n", "1"); soon(function () { set("n", "7"); }); },
      title: "2. 日数",
      text: "「7 日以内」なら 7 です。" },
    { sel: "#out", ms: 6400, onEnter: function () { base("civil"); },
      title: "3. 期限と根拠が出ます",
      text: "期限は 1/2（土）。1/1 が祝日なので 1 日のびました。\n飛ばした日と、民法の条文も出ます。" },
    { sel: "#mode", act: "click", ms: 4600,
      onEnter: function () { base("civil"); soon(function () { set("mode", "admin"); }); },
      title: "4. 数え方を切り替える",
      text: "役所への手続きなら「行政手続き」を選びます。" },
    { sel: "#out", ms: 5400, onEnter: function () { base("admin"); },
      title: "年末年始も飛ばしました",
      text: "1/2・1/3 も休みなので、期限は 1/4（月）になります。" },
    { sel: '.tabs button[data-tab="biz"]', act: "click", real: true, ms: 4200,
      onEnter: function () { base("civil"); },
      title: "5. 営業日で数える",
      text: "「〇営業日後」はこのタブで数えます。" },
    { sel: "#out", ms: 6200, onEnter: function () { base(); setTab("biz"); },
      title: "7 営業日後は 1/12（火）",
      text: "土日・年末年始・成人の日を飛ばしました。\n終わると、入力は元に戻ります。" }
  ]});
});
