// 育休のしくみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、育児・介護休業法と同法施行規則（下の SRC。e-Gov 法令検索で 2026-11-17 に読んだ。2026-10-01 施行の版）に書いてあることだけ。
// 1問は、家族と働き方の場面を見て、法律の決まりどおりの答え（いつまで・何日・何回・使えるか）を選ぶ。正解したら2段目「これは、どの制度？」を選ぶ。
// 給付金の額（雇用保険）・会社ごとの上乗せ・労使協定で外せる人（雇われて1年未満など）・有期契約の条件は扱わない（遊び方と「このゲームについて」に書く）。
// 人の名前・会社は作り話。乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回しの並びは最後に足すだけにする（足す種類には since:"YYYY-MM-DD"（出し始める日・公開の翌日以降）を付ける。日の抽選はその日にあった種類だけから選ぶ）（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const LAW = "https://laws.e-gov.go.jp/law/403AC0000000076";
  const RULE = "https://laws.e-gov.go.jp/law/403M50002000025";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    a5: ["育児・介護休業法 第5条（育児休業の申出）", LAW],
    a6: ["育児・介護休業法 第6条（申出を拒めない・開始日の指定）", LAW],
    a9b: ["育児・介護休業法 第9条の2（出生時育児休業の申出）", LAW],
    a9c: ["育児・介護休業法 第9条の3（出生時育児休業の申出と開始日の指定）", LAW],
    a10: ["育児・介護休業法 第10条（不利益取扱いの禁止）", LAW],
    a11: ["育児・介護休業法 第11条（介護休業の申出）", LAW],
    a12: ["育児・介護休業法 第12条（介護休業の申出と開始日の指定）", LAW],
    a16b: ["育児・介護休業法 第16条の2（子の看護等休暇）", LAW],
    a16e: ["育児・介護休業法 第16条の5（介護休暇）", LAW],
    a16h: ["育児・介護休業法 第16条の8（所定外労働の制限）", LAW],
    a17: ["育児・介護休業法 第17条（時間外労働の制限）", LAW],
    a19: ["育児・介護休業法 第19条（深夜業の制限）", LAW],
    a21: ["育児・介護休業法 第21条（制度を知らせ、意向を確かめる）", LAW],
    a23: ["育児・介護休業法 第23条（所定労働時間の短縮措置）", LAW],
    r73: ["育児・介護休業法施行規則 第73条（1日6時間）", RULE],
  };

  // 2段目「これは、どの制度？」の5つ
  const GROUPS = {
    ikukyu: { name: "育児休業", sub: "子が1歳まで（のばすと最長2歳）" },
    papa: { name: "出生時育児休業（産後パパ育休）", sub: "生まれてすぐの8週間のうちに" },
    kyuka: { name: "子の看護等休暇・介護の休み", sub: "1年に何日、の休み" },
    hataraki: { name: "働き方の制限・短時間勤務", sub: "残業・深夜・1日の時間" },
    mamori: { name: "会社の義務・守り", sub: "拒めない・不利益にしない・知らせる" },
  };
  const GRP_WHY = {
    ikukyu: "育児休業は第5条〜第9条。子が1歳までで、2回に分けられ、保育所に入れないときなどは最長2歳までのばせます。",
    papa: "出生時育児休業（産後パパ育休）は第9条の2〜第9条の5。生まれてから8週間のうちに、4週間（28日）まで、2回に分けられます。",
    kyuka: "子の看護等休暇は第16条の2、介護休暇は第16条の5、介護休業は第11条〜第15条にあります。",
    hataraki: "残業の制限は第16条の8・第17条、深夜業の制限は第19条、短時間勤務は第23条にあります。",
    mamori: "申出を拒めないのは第6条、不利益な取扱いの禁止は第10条、制度を知らせることは第21条にあります。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { kosodate: "子育て", umare: "生まれてすぐ", kaigo: "介護", hataraki: "働き方", kaisha: "会社" };
  const WHO = ["Aさん", "Bさん", "Cさん", "Dさん"];
  const nOpt = (lv) => (lv === 0 ? 3 : 4);
  // 数の選び肢は、正解が大きさの順のどこにでも来るようにえらぶ。上と下に同じ数のまちがいを作ると正解がいつも真ん中になり、真ん中を選ぶだけで当たる（2026-12-22 おもしろさの見直し：4択で最大 89%）
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return !ms || ms.length !== 1 ? NaN : ms[0].endsWith("万") ? parseFloat(ms[0]) * 1e4 : parseFloat(ms[0]); };
  function choose(R, lv, ans, pool) {
    const cand = [...new Set(pool)].filter((x) => x !== ans), k = nOpt(lv) - 1, a = numOf(ans), v = cand.map(numOf);
    let wrong;
    if (!isNaN(a) && cand.length > k && v.every((x) => !isNaN(x)) && new Set(v).size === v.length && !v.includes(a)) {
      const lo = cand.filter((x, i) => v[i] < a), hi = cand.filter((x, i) => v[i] > a);
      const from = Math.max(0, k - hi.length), to = Math.min(k, lo.length), nl = from + (R() * (to - from + 1) | 0), nh = k - nl; // 正解より小さい選び肢の数を、できる範囲で同じ確率にする
      wrong = [...pickN(R, lo, nl), ...pickN(R, hi, nh)];
    } else wrong = pickN(R, cand, k);
    return shuffle(R, [ans, ...wrong]);
  }
  // 子の年齢・学年の言い方（月で持つ。6歳以上は学年で言う）
  const AGES = [
    { t: "生後3か月", m: 3, sho: false, g: 0 }, { t: "生後10か月", m: 10, sho: false, g: 0 }, { t: "1歳3か月", m: 15, sho: false, g: 0 },
    { t: "2歳", m: 24, sho: false, g: 0 }, { t: "2歳11か月", m: 35, sho: false, g: 0 }, { t: "3歳", m: 36, sho: false, g: 0 },
    { t: "4歳", m: 48, sho: false, g: 0 }, { t: "5歳（年長）", m: 66, sho: false, g: 0 },
    { t: "小学1年生", m: 80, sho: true, g: 1 }, { t: "小学2年生", m: 92, sho: true, g: 2 }, { t: "小学3年生", m: 104, sho: true, g: 3 },
    { t: "小学4年生", m: 116, sho: true, g: 4 }, { t: "小学5年生", m: 128, sho: true, g: 5 },
  ];

  const KINDS = [];
  const K = (id, lv, grp, media, name, look, key, why, src, make) => KINDS.push({ id, lv, grp, media, name, look, key, why, src, make });
  const yn = ["使える", "使えない"];

  // ---- やさしい ----
  K("ik1", 0, "ikukyu", "kosodate", "育児休業は子が1歳まで", "誕生日が1つの区切りです。", "育児休業は、原則として子が1歳になるまでです。",
    "育児休業は、1歳に満たない子を育てる人が申し出てできる休業です（第5条）。", ["a5"],
    (R, lv) => { const s = ["育児休業は、原則として子が何歳になるまで？", "子どもが生まれた。育児休業は原則いつまで取れる？", "パパもママも同じ。育児休業は原則として子が何歳まで？"], si = ri(R, 0, 2), o = choose(R, lv, "1歳まで", ["6か月まで", "1歳6か月まで", "2歳まで", "3歳まで", "小学校に入るまで"]);
      return { q: s[si], opts: o, ans: "1歳まで", v: `${si}:${o.join(".")}`, a: {} }; });
  K("ik2kai", 0, "ikukyu", "kosodate", "育児休業は2回に分けられる", "1回で全部取らなくてもよい決まりです。", "子が1歳までの育児休業は、2回に分けて取れます。",
    "子が1歳になるまでの間に、育児休業は2回まで申し出られます（第5条第2項）。", ["a5"],
    (R, lv) => { const w = ri(R, 0, 3), s = ["子が1歳になるまでの育児休業は、何回に分けて取れる？", `${WHO[w]}は、育児休業をいったん終えて仕事にもどった。子が1歳までに、合わせて何回まで取れる？`], si = ri(R, 0, 1), o = choose(R, lv, "2回", ["1回だけ", "3回", "4回", "何回でも"]);
      return { q: s[si], opts: o, ans: "2回", v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("papa28", 0, "papa", "umare", "産後パパ育休は4週間まで", "生まれてすぐの8週間のうちに取る休みです。", "出生時育児休業は、子の出生後8週間のうちに、4週間（28日）までです。",
    "出生時育児休業は、子の出生から8週間のうちに、4週間以内の期間を決めてする休業です（第9条の2）。", ["a9b"],
    (R, lv) => { const w = ri(R, 0, 3), s = ["出生時育児休業（産後パパ育休）は、合わせて最大何日？", `${WHO[w]}の子が生まれた。出生時育児休業（産後パパ育休）は合わせて何日まで？`], si = ri(R, 0, 1), o = choose(R, lv, "28日", ["7日", "14日", "56日", "93日"]);
      return { q: s[si], opts: o, ans: "28日", v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("kango5", 0, "kyuka", "kosodate", "子の看護等休暇は1年に5日", "子が2人以上なら、倍になります。", "子の看護等休暇は、子が1人なら1年に5日、2人以上なら10日です。",
    "子の看護等休暇は、1年度に5労働日（子が2人以上なら10労働日）までです（第16条の2）。", ["a16b"],
    (R, lv) => { const w = ri(R, 0, 3), j = ri(R, 0, 2), ag = ["4歳", "小学1年生", "2歳"][j], o = choose(R, lv, "5日", ["3日", "7日", "10日", "20日"]);
      return { q: `${WHO[w]}の子は${ag}の1人だけ。子が熱を出したときの子の看護等休暇は、1年に何日まで？`, opts: o, ans: "5日", v: `${w}.${j}:${o.join(".")}`, a: { n: 1 } }; });
  K("kobamu", 0, "mamori", "kaisha", "育児休業の申出は拒めない", "会社の都合で断ることはできません。", "会社は、育児休業の申出を拒むことはできません。",
    "事業主は、労働者からの育児休業の申出を拒むことができません（労使協定で外せる人などの例外あり。第6条）。", ["a6"],
    (R, lv) => { const s = ["上司に「うちは忙しいから育児休業はだめ」と言われた。", "「男の人は育児休業を取れないよ」と言われた。", "育児休業を申し出たとき、会社はどうする決まり？"], si = ri(R, 0, 2), ans = "会社は申出を拒めない", o = choose(R, lv, ans, ["忙しければ断れる", "男性は取れない", "社長が決めてよい", "1年待てば取れる", "代わりの人がいれば取れる"]);
      return { q: si < 2 ? s[si] + "　決まりはどれ？" : s[si], opts: o, ans, v: `${si}:${o.join(".")}`, a: {} }; });
  K("tanji6", 0, "hataraki", "hataraki", "短時間勤務は1日6時間", "8時間より2時間短い長さです。", "3歳未満の子を育てる人の短時間勤務には、1日6時間（原則）の働き方があります。",
    "3歳に満たない子を育てる人のために、会社は1日の所定労働時間を原則6時間とする短時間勤務を用意します（第23条・施行規則第73条）。", ["a23", "r73"],
    (R, lv) => { const w = ri(R, 0, 3), j = ri(R, 0, 2), ag = ["1歳", "2歳", "生後10か月"][j], o = choose(R, lv, "6時間", ["4時間", "5時間", "7時間", "7時間30分"]);
      return { q: `${WHO[w]}は育児休業を終えて仕事にもどる。子は${ag}。短時間勤務の1日の時間は、原則何時間？`, opts: o, ans: "6時間", v: `${w}.${j}:${o.join(".")}`, a: {} }; });

  // ---- ふつう ----
  K("kangoN", 1, "kyuka", "kosodate", "看護等休暇：子が2人以上なら10日", "1人なら5日。2人以上でも10日が上限です。", "子が1人なら1年に5日、2人以上なら10日です。",
    "子の看護等休暇は、小学3年生が終わるまでの子が1人なら5労働日、2人以上なら10労働日です（第16条の2）。", ["a16b"],
    (R, lv) => { const n = ri(R, 1, 4), w = ri(R, 0, 3), ans = (n >= 2 ? 10 : 5) + "日", o = choose(R, lv, ans, ["5日", "10日", "15日", "20日", "3日"]);
      return { q: `${WHO[w]}には、保育園と小学校低学年の子が合わせて${n}人いる。子の看護等休暇は1年に何日まで？`, opts: o, ans, v: `${n}.${w}:${o.join(".")}`, a: { n } }; });
  K("kangoAge", 1, "kyuka", "kosodate", "看護等休暇は小学3年生が終わるまで", "9歳になった後の最初の3月31日までです。", "子の看護等休暇は、子が小学3年生を終えるまで使えます。",
    "子の看護等休暇は、9歳になった日の後の最初の3月31日まで（小学3年生の終わりまで）の子を育てる人が使えます（第16条の2）。", ["a16b"],
    (R, lv) => { const cand = AGES.filter((x) => x.m >= 24), x = cand[ri(R, 0, cand.length - 1)], w = ri(R, 0, 3), ans = !x.sho || x.g <= 3 ? "使える" : "使えない", extra = ["使えるが3日まで", "会社が決める"];
      const o = lv === 0 ? choose(R, lv, ans, yn.concat(extra.slice(0, 1))) : choose(R, lv, ans, yn.concat(extra));
      return { q: `${WHO[w]}の子は${x.t}（1人）。かぜで学校や園を休む日に、子の看護等休暇は使える？`, opts: o, ans, v: `${x.m}.${w}:${o.join(".")}`, a: { m: x.m } }; });
  K("papaLeft", 1, "papa", "umare", "産後パパ育休の残りの日数", "合わせて28日から、取った日数を引きます。", "出生時育児休業は合わせて28日まで。2回に分けられます。",
    "出生時育児休業は2回まで、合わせて28日までです（第9条の2）。", ["a9b"],
    (R, lv) => { const d = [3, 5, 7, 10, 14, 20][ri(R, 0, 5)], w = ri(R, 0, 3), ans = 28 - d + "日", o = choose(R, lv, ans, [28 - d - 7, 28 - d + 7, 28, 56 - d, 14, 0].filter((x) => x >= 0).map((x) => x + "日"));
      return { q: `${WHO[w]}は、子が生まれてすぐ出生時育児休業を${d}日取った。8週間のうちに、2回目はあと何日まで取れる？`, opts: o, ans, v: `${d}.${w}:${o.join(".")}`, a: { d } }; });
  K("kaigo93", 1, "kyuka", "kaigo", "介護休業は1人につき93日・3回まで", "3か月ほど。3回に分けられます。", "介護休業は、家族1人につき合わせて93日まで、3回まで分けられます。",
    "介護休業は、対象家族1人につき3回まで、合わせて93日までです（第11条）。", ["a11"],
    (R, lv) => { const d = [10, 20, 30, 40, 50, 63][ri(R, 0, 5)], w = ri(R, 0, 3), fam = ["父", "母", "配偶者の母", "祖母"][ri(R, 0, 3)], ans = 93 - d + "日", o = choose(R, lv, ans, [93, 93 - d + 10, 93 - d - 10, 365 - d, 30].filter((x) => x > 0).map((x) => x + "日"));
      return { q: `${WHO[w]}は、${fam}の介護のために介護休業を1回、${d}日取った。この家族について、あと何日まで取れる？`, opts: o, ans, v: `${d}.${w}.${fam}:${o.join(".")}`, a: { d } }; });
  K("kaigoKai", 1, "kyuka", "kaigo", "介護休業は3回まで分けられる", "93日を何回に分けるかの上限です。", "介護休業は、家族1人につき3回まで分けて取れます。",
    "介護休業は、対象家族1人につき3回まで、合わせて93日までです（第11条）。", ["a11"],
    (R, lv) => { const k = ri(R, 1, 2), w = ri(R, 0, 3), fam = ["父", "母", "配偶者の父", "祖父"][ri(R, 0, 3)], ans = `あと${3 - k}回`, o = choose(R, lv, ans, ["あと0回", "あと1回", "あと2回", "あと3回", "何回でも"]);
      return { q: `${WHO[w]}は、${fam}の介護休業を${k}回取った（日数はまだ93日に届かない）。同じ${fam}について、あと何回取れる？`, opts: o, ans, v: `${k}.${w}.${fam}:${o.join(".")}`, a: { k } }; });
  K("kaigoKyuka", 1, "kyuka", "kaigo", "介護休暇は1年に5日（2人以上10日）", "休業（93日）とは別の、短い休みです。", "介護休暇は、介護する家族が1人なら1年に5日、2人以上なら10日です。",
    "介護休暇は、1年度に5労働日（要介護の家族が2人以上なら10労働日）までです（第16条の5）。", ["a16e"],
    (R, lv) => { const n = ri(R, 1, 3), w = ri(R, 0, 3), ans = (n >= 2 ? 10 : 5) + "日", o = choose(R, lv, ans, ["3日", "5日", "10日", "15日", "93日"]);
      return { q: `${WHO[w]}は、要介護の家族${n}人の通院に付きそう。介護休暇は1年に何日まで？`, opts: o, ans, v: `${n}.${w}:${o.join(".")}`, a: { n } }; });
  K("enchou", 1, "ikukyu", "kosodate", "のばすときは1歳6か月まで・2歳まで", "保育所に入れないときなどに、2段でのばせます。", "1歳の時点で育児休業中なら1歳6か月まで、そのあと2歳までのばせます。",
    "保育所に入れないなど特に必要なときは、1歳から1歳6か月まで、さらに1歳6か月から2歳まで育児休業をのばせます（第5条第3項・第4項）。", ["a5"],
    (R, lv) => { const st = ri(R, 0, 1), w = ri(R, 0, 3), ans = st === 0 ? "1歳6か月まで" : "2歳まで", o = choose(R, lv, ans, ["1歳3か月まで", "1歳6か月まで", "2歳まで", "3歳まで", "小学校に入るまで"]);
      const q = st === 0 ? `${WHO[w]}は子が1歳になる日まで育児休業中。保育所に入れなかった。まず、いつまでのばせる？` : `${WHO[w]}は1歳6か月まで育児休業をのばしたが、まだ保育所に入れない。次はいつまでのばせる？`;
      return { q, opts: o, ans, v: `${st}.${w}:${o.join(".")}`, a: { st } }; });
  K("zangyo24", 1, "hataraki", "hataraki", "残業の制限：月24時間・年150時間", "36協定のふつうの上限（月45時間）より短くできます。", "小学校に入る前の子を育てる人が求めたら、残業は月24時間・年150時間までです。",
    "小学校就学前の子を育てる人が求めたら、時間外労働は1か月24時間・1年150時間をこえさせてはいけません（第17条）。", ["a17"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), ans = si === 0 ? "24時間" : "150時間", o = choose(R, lv, ans, si === 0 ? ["10時間", "24時間", "45時間", "60時間", "80時間"] : ["100時間", "150時間", "240時間", "360時間", "720時間"]);
      return { q: `${WHO[w]}は4歳の子を育てていて、時間外労働の制限を求めた。残業は${si === 0 ? "1か月" : "1年"}に何時間まで？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { si } }; });
  K("fueki", 1, "mamori", "kaisha", "育休を理由に不利益にしない", "解雇・降格などはだめです。", "育児休業を申し出た・取ったことを理由に、解雇などの不利益な取扱いをしてはいけません。",
    "事業主は、育児休業の申出をしたことや、育児休業をしたことを理由に、解雇その他の不利益な取扱いをしてはいけません（第10条）。", ["a10"],
    (R, lv) => { const s = ["育児休業を申し出たら「それなら契約は更新しない」と言われた。", "育児休業から戻ったら「休んだから役職を外す」と言われた。", "育児休業を取ったことを理由に解雇できる？"], si = ri(R, 0, 2), ans = "育休を理由に不利益にできない", o = choose(R, lv, ans, ["会社が決めてよい", "休んだ分は仕方ない", "正社員でなければよい", "1回目ならよい", "本人が同意すればよい"]);
      return { q: si < 2 ? s[si] + "　決まりはどれ？" : s[si], opts: o, ans, v: `${si}:${o.join(".")}`, a: {} }; });

  // ---- むずかしい ----
  K("which", 2, "hataraki", "hataraki", "子の年齢で使える制度が変わる", "3歳未満・小学校に入る前・小学3年生まで、の区切りです。", "短時間勤務は3歳未満、残業免除・深夜の制限は小学校に入る前、看護等休暇は小学3年生までです。",
    "短時間勤務は3歳未満の子（第23条）、所定外労働の制限・深夜業の制限は小学校就学前の子（第16条の8・第19条）、子の看護等休暇は小学3年生修了までの子（第16条の2）です。", ["a23", "a16h", "a19", "a16b"],
    (R, lv) => { const x = AGES[ri(R, 1, 12)], w = ri(R, 0, 3), n = (x.m < 36 ? 1 : 0) + (!x.sho ? 2 : 0) + (!x.sho || x.g <= 3 ? 1 : 0), ans = n + "つ", o = choose(R, lv, ans, ["0つ", "1つ", "2つ", "3つ", "4つ"]);
      return { q: `${WHO[w]}の子は${x.t}。短時間勤務・残業の免除・深夜業の制限・子の看護等休暇のうち、法律で使えるのはいくつ？`, opts: o, ans, v: `${x.m}.${w}:${o.join(".")}`, a: { m: x.m } }; });
  K("shinya", 2, "hataraki", "hataraki", "深夜業の制限は夜10時〜朝5時", "大人の深夜の割増と同じ時間帯です。", "小学校に入る前の子を育てる人が求めたら、夜10時〜朝5時は働かせてはいけません。",
    "小学校就学前の子を育てる人が求めたら、事業主は午後10時から午前5時まで働かせてはいけません（事業の正常な運営をさまたげる場合などの例外あり。第19条）。", ["a19"],
    (R, lv) => { const w = ri(R, 0, 3), ag = ["2歳", "4歳", "5歳（年長）"][ri(R, 0, 2)], ans = "夜10時〜朝5時", o = choose(R, lv, ans, ["夜8時〜朝6時", "夜9時〜朝5時", "夜11時〜朝6時", "夜12時〜朝5時", "夕方6時〜朝8時"]);
      return { q: `${WHO[w]}の子は${ag}。深夜業の制限を求めたら、働かなくてよいのは何時から何時？`, opts: o, ans, v: `${w}.${ag}:${o.join(".")}`, a: {} }; });
  K("ichigetsu", 2, "mamori", "kaisha", "育児休業の申出は1か月前までに", "遅いと、会社が始まる日を決めることがあります。", "育児休業は、始めたい日の1か月前までに申し出ると、その日から休めます。",
    "申し出た日の翌日から1か月より前の日を始まる日にしたとき、会社は1か月たつ日までの範囲で始まる日を決められます（第6条第3項）。", ["a6"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), ans = si === 0 ? "1か月前" : "2週間前", o = choose(R, lv, ans, ["1週間前", "2週間前", "1か月前", "3か月前", "前日"]);
      const q = si === 0 ? `${WHO[w]}が希望の日から育児休業を始めるには、原則いつまでに申し出る？` : `${WHO[w]}は子が1歳になるまで育児休業中。1歳6か月までのばす申出は、のばし始める日の原則いつまでに？`;
      const why = si === 0 ? null : "1歳6か月・2歳までのばす申出は、のばし始める日の2週間前までにすれば、その日から休めます。遅いと、会社が2週間たつ日までの範囲で始まる日を決められます（第6条第3項）。", key = si === 0 ? null : "1歳6か月・2歳までのばす申出は、のばし始める日の2週間前までにします。";
      return { q, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { si }, ...(why ? { why, key } : {}) }; });
  K("papaKai", 2, "papa", "umare", "産後パパ育休は2回に分けられる", "28日を何回に分けるかの上限です。", "出生時育児休業は2回まで分けられ、育児休業（2回）とは別に数えます。",
    "出生時育児休業は8週間のうちに2回まで（第9条の2）。子が1歳までの育児休業2回（第5条）とは別に数えます。", ["a9b", "a5"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), ans = ["2回", "合わせて4回", "2回"][si], o = choose(R, lv, ans, ["1回だけ", "2回", "3回", "合わせて4回", "何回でも"]);
      const s = [`${WHO[w]}の子が生まれた。出生時育児休業は8週間のうちに何回に分けられる？`, `${WHO[w]}は出生時育児休業も、子が1歳までの育児休業も取りたい。法律で分けられる回数は合わせて何回？`, `出生時育児休業を28日、何回に分けて取れる？`];
      return { q: s[si], opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { si } }; });
  K("ikoKakunin", 2, "mamori", "kaisha", "妊娠・出産を伝えたら、会社は制度を知らせる", "知らせるだけでなく、取るかどうかの気持ちも確かめます。", "本人や配偶者の妊娠・出産を伝えたら、会社は育休の制度を知らせ、意向を確かめます。",
    "労働者が本人や配偶者の妊娠・出産を申し出たら、事業主は育児休業の制度などを知らせ、取るかどうかの意向を確かめます（第21条）。", ["a21"],
    (R, lv) => { const s = ["パートナーの妊娠を会社に伝えた。会社がすることは？", "自分の妊娠を会社に伝えた。会社がすることは？"], si = ri(R, 0, 1), ans = "育休の制度を知らせ、意向を確かめる", o = choose(R, lv, ans, ["何もしなくてよい", "休むかを会社が決める", "退職をすすめる", "本人が聞いたときだけ答える", "育休を取らないよう頼む"]);
      return { q: s[si], opts: o, ans, v: `${si}:${o.join(".")}`, a: {} }; });
  K("papaWhen", 2, "papa", "umare", "産後パパ育休は出生後8週間のうち", "生まれてすぐの約2か月の間です。", "出生時育児休業を取れるのは、子の出生後8週間のうちです。",
    "出生時育児休業は、子の出生の日から8週間を経過する日の翌日までの間に取る休業です（第9条の2）。", ["a9b"],
    (R, lv) => { const wk = [2, 4, 6, 7, 9, 10, 12][ri(R, 0, 6)], w = ri(R, 0, 3), ans = wk <= 7 ? "取れる" : "取れない（育児休業なら取れる）", o = choose(R, lv, ans, ["取れる", "取れない（育児休業なら取れる）", "取れない（何も取れない）", "会社が決める"]);
      return { q: `${WHO[w]}の子は生まれて${wk}週目。今から出生時育児休業（産後パパ育休）は取れる？（まだ1日も取っていない）`, opts: o, ans, v: `${wk}.${w}:${o.join(".")}`, a: { wk } }; });

  // ---- 2026-12-25 から出す種類（上級に出るむずかしい種類が6つで、上級が前の日と重なっていたので足した。since より前の日の抽選には入らない）----
  K("papaMoushide", 2, "papa", "umare", "産後パパ育休の申出は2週間前まで", "育児休業の申出（1か月前）より短い期間です。", "出生時育児休業は、始めたい日の2週間前までに申し出ると、その日から休めます。",
    "出生時育児休業は、始める日の2週間前までに申し出ればその日から取れます。遅いと、会社が2週間たつ日までの範囲で始まる日を決められます（第9条の3第3項）。", ["a9c"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), ans = "2週間前", o = choose(R, lv, ans, ["1週間前", "2週間前", "1か月前", "3か月前", "前日"]);
      const s = [`${WHO[w]}は子の出生後に、出生時育児休業（産後パパ育休）を希望の日から取りたい。原則いつまでに申し出る？`, `${WHO[w]}は産後パパ育休を取りたい。休みの始まる日の原則いつまでに申し出る？`, `子が生まれた${WHO[w]}が、出生時育児休業を始めたい日から休むには、原則いつまでに申出が要る？`];
      return { q: s[si], opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { si } }; });
  K("kaigoMoushide", 2, "kyuka", "kaigo", "介護休業の申出は2週間前まで", "産後パパ育休の申出と同じ長さです。", "介護休業は、始めたい日の2週間前までに申し出ると、その日から休めます。",
    "介護休業は、始める日の2週間前までに申し出ればその日から取れます。遅いと、会社が2週間たつ日までの範囲で始まる日を決められます（第12条第3項）。", ["a12"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 2), ans = "2週間前", o = choose(R, lv, ans, ["1週間前", "2週間前", "1か月前", "3か月前", "前日"]);
      const s = [`${WHO[w]}は家族の介護で、介護休業を希望の日から取りたい。原則いつまでに申し出る？`, `${WHO[w]}は親の介護のため介護休業を取る。始まる日の原則いつまでに申し出る？`, `介護休業を希望の日から始めたい${WHO[w]}は、原則いつまでに申出が要る？`];
      return { q: s[si], opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: { si } }; });
  for (const id of ["papaMoushide", "kaigoMoushide"]) KINDS.find((k) => k.id === id).since = "2026-12-25";

  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  // date を渡すと、since（出し始める日）より前の日には、その種類を入れない（過去の日の問題を変えないため）
  const kindsOf = (lv, date) => KINDS.filter((k) => k.lv === lv && (!date || !k.since || k.since <= date)).map((k) => k.id);
  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.media], type: "act", rev: false, src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0, date), 2), n = pickN(R, kindsOf(1, date), 2), h = pickN(R, kindsOf(2, date), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級は前の日の上級と同じ種類を避ける。種類を毎週決める順でならべ、半分ずつ1日おきに交代する（前の日と同じ半分は使わない）。
  // 前のやり方（日付だけで3つ引く）では上級の約半分が前の日と同じ種類だった（2026-12-22 おもしろさの見直し）。2026-12-24 より前の日は前のやり方のまま（過去の日は変えない）。
  const NEW_HARD = "2026-12-24";
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2, date).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  function hardTags(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date)) || date < NEW_HARD) return hardOld(date);
    const dh = dailyTags(date)[4].split("|")[0], n = Math.floor(Date.parse(date + "T00:00:00Z") / 864e5);
    const all = pickN(rng(seedOf("hardhalf:" + Math.floor(n / 14))), kindsOf(2, date).slice(), 99), cut = Math.ceil(all.length / 2);
    const mine = (n % 2 ? all.slice(cut) : all.slice(0, cut)).filter((x) => x !== dh), other = all.filter((x) => x !== dh && !mine.includes(x));
    const R = rng(seedOf("hard:" + date)), h = pickN(R, mine, 3);
    if (h.length < 3) h.push(...pickN(R, other, 3 - h.length));
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  const IKQ = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, MEDIA, AGES, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = IKQ; else root.IKQ = IKQ;
})(typeof self !== "undefined" ? self : this);
