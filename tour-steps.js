/* 使い方ガイドの手順（kijitsu） */
window.addEventListener("load", function () {
  Tour.init({ key: "kijitsu", steps: [
    { title: "kijitsu へようこそ", text: "「〇日以内」「〇営業日後」の期限を、祝日と年末年始を飛ばして数えます。" },
    { sel: "#start", title: "1. 起算日", text: "書類を受け取った日など、数え始める日を入れます。" },
    { sel: "#n", title: "2. 日数", text: "「7 日以内」なら 7 を入れます。" },
    { sel: "#mode", title: "3. 数え方", text: "民法の数え方（初日を入れない）か、営業日で数えるかを選びます。" },
    { sel: "#out", title: "4. 結果", text: "期限の日と、飛ばした日（祝日・土日・年末年始）、根拠の条文が出ます。" }
  ]});
});
