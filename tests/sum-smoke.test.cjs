"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const html = fs.readFileSync(path.join(__dirname, "..", "sum", "index.html"), "utf8");
const homepage = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const historyPage = fs.readFileSync(path.join(__dirname, "..", "history", "index.html"), "utf8");
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert(scriptMatch, "sum/index.html must contain an inline script");
const script = scriptMatch[1];

function createHarness() {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const elements = Object.fromEntries(ids.map(id => [id, {
    value: "", checked: false, hidden: false, textContent: "",
    validity: { badInput: false }, listeners: {},
    addEventListener(type, handler) { this.listeners[type] = handler; },
    dispatchEvent(event) { this.listeners[event.type]?.(event); }
  }]));
  for (const [id, value] of Object.entries({
    examPoints: "40", approxWords: "100", minWords: "80",
    maxWords: "120", withinWords: "100",
    problem: "Mind wandering may be helpful or harmful.",
    answer: "注意がそれることには益も害もある。"
  })) elements[id].value = value;
  const selections = { kind: "ja", wordmode: "within", outputFormat: "screen" };
  const units = Array.from({ length: 8 }, () => ({ textContent: "" }));
  const document = {
    getElementById(id) {
      assert(elements[id], "Unknown element id: " + id);
      return elements[id];
    },
    querySelector(query) {
      for (const [name, value] of Object.entries(selections)) {
        if (query === 'input[name="' + name + '"]:checked') return { value };
      }
      throw new Error("Unknown querySelector: " + query);
    },
    querySelectorAll(query) { return query === ".word-unit" ? units : []; }
  };
  const context = vm.createContext({ document, window: {}, navigator: {}, Event: class { constructor(type, options) { this.type = type; this.bubbles = options?.bubbles; } } });
  vm.runInContext(script, context, { timeout: 4000 });
  return {
    elements, selections, units,
    call(name) { return vm.runInContext(name + "()", context, { timeout: 4000 }); }
  };
}

test("HTML includes the official label and all nine menus in the required order", () => {
  assert.match(html, /より抜き図書館/);
  assert.match(html, /<div class="seal" aria-hidden="true">図<\/div>/);
  assert.match(html, /<p class="kicker">Too many cooks spoil the broth\. - 船頭多くして船山へ上る<\/p>/);
  assert.match(html, /<h1>より抜き図書館｜要約問題<\/h1>/);
  assert.match(html, /大学・年度を問わず、独自の基準に基づき添削します。/);
  assert.match(homepage, /<a class="card sum" href="\.\/sum\/">/);
  assert.match(homepage, /<a class="card dojo"[^>]*><h2>ブレスト道場<\/h2><p>手始め｜自由英作文入門<\/p>/);
  assert.match(homepage, /<a class="card ito"[^>]*><h2>伊都への恋文<\/h2>/);
  assert.match(homepage, /<a class="card sum"[^>]*><h2>よりぬき図書館<\/h2>/);
  assert.match(homepage, /<a class="card eiken"[^>]*><span class="new-mark">試験運用中<\/span>/);
  assert.match(homepage, /<h2>よりぬき図書館<\/h2>/);
  assert.match(homepage, /<p>船頭多くして｜要約問題<\/p>/);
  const order = [...homepage.matchAll(/class="card [^"]+" href="\.\/([^/]+)\//g)].map(m => m[1]);
  assert.deepEqual(order, ["brain", "misc", "ito", "trans", "sum", "eiken", "buncan", "mita", "outpost"]);
  assert.match(homepage, /入試英語の支援ツール<span class="lead-detsu">でつ<\/span>/);
});

test("History page has noindex, ordered dates, and consistent date labels", () => {
  assert.match(historyPage, /<meta name="robots" content="noindex">/);
  assert.match(historyPage, /<h1>更新履歴<\/h1>/);
  assert.match(historyPage, /<li><time datetime="2026-11-30">2026\.11\.30<\/time><p><a href="\.\.\/brain\/">ブレスト道場<\/a>を更新（入力方法を刷新）<\/p><\/li>/);
  assert.match(historyPage, /<li><time datetime="2026-12-09">2026\.12\.09<\/time><p>入力内容の自動保存・復元機能を追加<\/p><\/li>/);
  assert.ok(historyPage.includes("<li><time datetime=\"2026-12-25\">2026.12.25</time><p><a href=\"../outpost/\">出張所</a>を公開（冬期講習向けコンテンツ）</p></li>"));
  const dates = [...historyPage.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">(\d{4}\.\d{2}\.\d{2})<\/time>/g)];
  assert(dates.length > 0, "History entries must include valid date labels");
  for (let i = 0; i < dates.length; i++) {
    assert.equal(dates[i][2], dates[i][1].replace(/-/g, "."));
    if (i > 0) assert(dates[i - 1][1] >= dates[i][1], "History dates must be newest first");
  }
  assert.match(historyPage, /<footer><a class="footer-home-link" href="\.\.\/">Shibata Writing Lab｜柴田答案ラボ<\/a><\/footer>/);
});

test("input IDs are unique and script references exist", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const match of script.matchAll(/el\("([^"]+)"\)/g)) {
    assert(ids.includes(match[1]), "Missing #" + match[1]);
  }
});

test("Japanese and English switch labels; switching back clears quotation checkbox", () => {
  const h = createHarness();
  assert.equal(h.elements.paraphraseBox.hidden, true);
  h.selections.kind = "en";
  h.call("refresh");
  assert.equal(h.elements.paraphraseBox.hidden, false);
  assert.equal(h.elements.answerLabel.textContent, "英文要約の答案（テキスト）");
  assert(h.units.every(u => u.textContent === "words"));
  h.elements.paraphrase.checked = true;
  h.selections.kind = "ja";
  h.call("refresh");
  assert.equal(h.elements.paraphraseBox.hidden, true);
  assert.equal(h.elements.paraphrase.checked, false);
  assert(h.units.every(u => u.textContent === "字"));
});

test("word limit modes and their boundary calculations", () => {
  const h = createHarness();
  h.selections.wordmode = "approx";
  const cases = [
    ["30", true, 30, 33],
    ["40", true, 40, 44],
    ["50", false, 45, 55],
    ["80", false, 70, 90],
    ["100", false, 90, 110],
    ["150", false, 135, 165]
  ];
  for (const [target, exempt, low, high] of cases) {
    h.elements.approxWords.value = target;
    const w = h.call("wordRules");
    assert.equal(w.exempt, exempt);
    assert.equal(w.freeLow, low);
    assert.equal(w.freeHigh, high);
  }
  h.selections.wordmode = "range";
  h.elements.minWords.value = "80";
  h.elements.maxWords.value = "120";
  assert.equal(h.call("wordRules").exempt, false);
  h.elements.minWords.value = "120";
  h.elements.maxWords.value = "80";
  assert.equal(h.call("wordRules"), null);
  h.selections.wordmode = "within";
  h.elements.withinWords.value = "10";
  assert.equal(h.call("wordRules").exempt, false);
});

test("100 characters within incurs no lower-bound deduction and has a 15-point cap penalty", () => {
  const h = createHarness();
  const prompt = h.call("makePrompt");
  assert(prompt.includes("100字以内"));
  assert(prompt.includes("上限を超えたら超過量によらず一律－15点"));
  assert(prompt.includes("下限は設けず"));
});

test("zero-score shortcut preserves defaults and enables score-free feedback for both summary types", () => {
  assert.match(html, /id="zeroScore"[^>]*>０点に設定する<\/button>/);
  assert.match(html, /id="scoreHint">※ヒント：０点に設定すると得点なしで添削します<\/p>/);
  const h = createHarness();
  assert.equal(h.elements.examPoints.value, "40");
  for (const kind of ["ja", "en"]) {
    h.selections.kind = kind;
    h.elements.examPoints.value = "40";
    h.elements.zeroScore.listeners.click();
    assert.equal(h.elements.examPoints.value, "0");
    assert.match(h.call("makePrompt"), /【得点なし添削：最優先指示】/);
    h.elements.examPoints.value = "25";
    assert.match(h.call("makePrompt"), /配点：25点満点/);
  }
});

test("score-free operation does not request numerical grading", () => {
  const h = createHarness();
  for (const input of ["0", ""]) {
    h.elements.examPoints.value = input;
    const prompt = h.call("makePrompt");
    assert(prompt.includes("【得点なし添削：最優先指示】"));
    assert(prompt.includes("最終得点は一切表示しない"));
  }
});

test("paraphrase ON/OFF, 20-word and 21-word clause rules", () => {
  const h = createHarness();
  h.selections.kind = "en";
  h.call("refresh");
  let prompt = h.call("makePrompt");
  assert(prompt.includes("引用を含め，表現の流用を理由に一切減点しない（Q=0）"));
  h.elements.paraphrase.checked = true;
  h.elements.withinWords.value = "20";
  prompt = h.call("makePrompt");
  assert(prompt.includes("今回の指定上限は20 words以下のため"));
  assert(prompt.includes("文全体の完全引用はMの50％減点"));
  h.elements.withinWords.value = "21";
  prompt = h.call("makePrompt");
  assert(prompt.includes("今回の画面指定上限は20 wordsを超えるため"));
  assert(prompt.includes("接続詞だけの置換では，引用違反を回避できない"));
  h.selections.wordmode = "none";
  assert(h.call("makePrompt").includes("画面では語数指定なし。設問に20 words以下の指定"));
});

test("Japanese character count and English whitespace-split word count", () => {
  const h = createHarness();
  assert.equal(vmCount(h, "countJapaneseChars", "ＡI、２人。"), 6);
  assert.equal(vmCount(h, "countJapaneseChars", "あ い\nう　え"), 4);
  assert.equal(vmCount(h, "countWords", "Mind-wandering can help."), 3);
});
function vmCount(h, fn, text) {
  h.elements.answer.value = text;
  const origKind = h.selections.kind;
  h.selections.kind = fn === "countWords" ? "en" : "ja";
  h.call("refresh");
  const match = h.call("makePrompt").match(/【入力欄全体の参考(?:語数|字数)[^\n]*\n(\d+)/);
  h.selections.kind = origKind;
  return Number(match && match[1]);
}

test("Word and PDF output modes are file-first", () => {
  const h = createHarness();
  for (const [format, expected] of [
    ["word", "Word（.docx）"], ["pdf", "PDF（.pdf）"],
    ["both", "PDF（.pdf）とWord（.docx）"]
  ]) {
    h.selections.outputFormat = format;
    const prompt = h.call("makePrompt");
    assert(prompt.includes("指定形式：" + expected));
    assert(prompt.includes("完成ファイルがあれば本文を画面に重複表示しない"));
    assert(prompt.includes("語数／字数条件"));
  }
});

test("photo/PDF input accepted only when explicitly marked", () => {
  const h = createHarness();
  h.elements.problem.value = "";
  assert.throws(() => h.call("makePrompt"), /英文本文/);
  h.elements.problemFile.checked = true;
  assert(h.call("makePrompt").includes("あり（ChatGPT側で添付を確認）"));
  h.elements.answer.value = "";
  assert.throws(() => h.call("makePrompt"), /要約答案/);
  h.elements.answerFile.checked = true;
  assert(h.call("makePrompt").includes("画像答案を含むため画面側では未計数"));
});


test("Audit: Japanese counting normalizes decomposed kana without rewriting answer", () => {
  const h = createHarness();
  const composed = "あ".repeat(99) + "が";
  const decomposed = "あ".repeat(99) + "か\u3099";
  assert.equal(vmCount(h, "countJapaneseChars", composed), 100);
  assert.equal(vmCount(h, "countJapaneseChars", decomposed), 100);
  assert.equal(vmCount(h, "countJapaneseChars", "は\u309a"), 1);
  assert.equal(vmCount(h, "countJapaneseChars", "あ　い\nう"), 3);
  assert.equal(h.elements.answer.value, "あ　い\nう", "Answer input must remain unchanged");
});

test("Audit: English counting recognizes Unicode letters and numbers", () => {
  const h = createHarness();
  assert.equal(vmCount(h, "countWords", "We need ２０ volunteers."), 4);
  assert.equal(vmCount(h, "countWords", "We need 20 volunteers."), 4);
  assert.equal(vmCount(h, "countWords", "Mind-wandering can help."), 3);
  assert.equal(vmCount(h, "countWords", "We need ! volunteers."), 3);
  assert.equal(vmCount(h, "countWords", "apples\tbananas\noranges"), 3);
});

test("Audit: short summary limits waive only lower-bound deductions, never excess length", () => {
  assert.match(html, /<legend>字数・語数の指定<\/legend>/);
  const h = createHarness();
  for (const kind of ["ja", "en"]) {
    h.selections.kind = kind;
    h.call("refresh");
    const unit = kind === "ja" ? "字" : "words";
    const desc = kind === "ja" ? "字数" : "語数";
    h.selections.wordmode = "range";
    h.elements.minWords.value = "30";
    h.elements.maxWords.value = "40";
    const w = h.call("wordRules");
    assert.equal(w.exempt, true, "Short-range low-bound exemption remains");
    assert.equal(w.freeHigh, 40);
    let prompt = h.call("makePrompt");
    assert(prompt.includes("下限不足による" + desc + "減点Wは0点"));
    assert(prompt.includes("上限40" + unit + "を１字または１語でも超えた場合は，超過量によらず一律－15点"));
    assert(!prompt.includes("指定された" + desc + "が少ないため" + desc + "減点Wは0点"));
    h.selections.wordmode = "approx";
    h.elements.approxWords.value = "40";
    assert.equal(h.call("wordRules").freeHigh, 44);
    prompt = h.call("makePrompt");
    assert(prompt.includes("上限44" + unit + "を１字または１語でも超えた場合は，超過量によらず一律－15点"));
    h.selections.wordmode = "within";
    h.elements.withinWords.value = "40";
    prompt = h.call("makePrompt");
    assert(prompt.includes("一律－15点"));
  }
});

test("Audit: upper-bound deduction remains fixed at 15 even when full mark is 10", () => {
  const h = createHarness();
  h.selections.wordmode = "range";
  h.elements.minWords.value = "30";
  h.elements.maxWords.value = "40";
  h.elements.examPoints.value = "10";
  const prompt = h.call("makePrompt");
  assert(prompt.includes("10点満点"));
  assert(prompt.includes("一律－15点"));
  assert(prompt.includes("max(0, M－C－E－W－Q)"));
});

test("Audit: changing a word in one clause does not exempt a separate verbatim clause", () => {
  const h = createHarness();
  h.selections.kind = "en";
  h.call("refresh");
  h.elements.paraphrase.checked = true;
  const prompt = h.call("makePrompt");
  assert(prompt.includes("変更されていない各節は独立に照合し"));
  assert(prompt.includes("変更されていない各節は別々に判定する"));
  assert(prompt.includes("節の完全引用は８語以上の場合に原則Mの25％減点"));
});


test("Audit: independent content-deduction groups follow max(L,P)+D without double counting", () => {
  const h = createHarness();
  const prompt = h.call("makePrompt");
  assert(prompt.includes("内容減点合計Cは min(M, max(L,P)+D)"));
  assert(prompt.includes("追加分 max(0,P-L)"));
  assert(prompt.includes("min(M, L＋max(0,P-L)＋D) がCと一致するよう検算する"));
  assert(prompt.includes("LとPを両方足してはならない"));
  assert(prompt.includes("M=40，L=18，P=20，D=11ならC=31，最終得点は9"));

  // Specification arithmetic only. This does not score an essay or detect semantic error groups.
  const cases = [
    { M: 40, L: 18, P: 20, D: 11, contentLoss: 31, score: 9 }, // Claude J5-like
    { M: 40, L: 20, P: 20, D: 0, contentLoss: 20, score: 20 }, // Claude J6-like
    { M: 40, L: 25, P: 10, D: 3, contentLoss: 28, score: 12 },
    { M: 40, L: 0, P: 0, D: 5, contentLoss: 5, score: 35 },
    { M: 40, L: 30, P: 20, D: 15, contentLoss: 40, score: 0 },
    { M: 10, L: 2, P: 5, D: 4, contentLoss: 9, score: 1 }
  ];
  for (const c of cases) {
    const extraPenalty = Math.max(0, c.P - c.L);
    const calculatedLoss = Math.min(c.M, c.L + extraPenalty + c.D);
    assert.equal(calculatedLoss, c.contentLoss);
    assert.equal(Math.max(0, c.M - calculatedLoss), c.score);
  }
});

test("Audit: original 25/50 percent thresholds remain and do not affect fixed 15-point length rule", () => {
  const h = createHarness();
  const prompt = h.call("makePrompt");
  assert(prompt.includes("原文にない軽微な補足でも原文の趣旨を損なわなければ，それ自体では減点しない"));
  assert(prompt.includes("要約の適切さを明らかに損なう場合はMの25％"));
  assert(prompt.includes("原文と明らかに矛盾する重大な内容を加えた場合はMの50％"));
  assert(prompt.includes("超過量によらず一律－15点"));
});


test("Audit: manually reviewed 2025 content-boundary fixtures retain exact character counts", () => {
  const markdown = fs.readFileSync(path.join(__dirname, "yorinuki-content-boundary-cases.md"), "utf8");
  const base = markdown.match(/共通部分（全６ケース）：\s*\n> ([^\n]+)/)?.[1];
  assert(base, "Missing shared answer text");
  const cases = [...markdown.matchAll(/^\| B([1-6]) \| ([^|]+) \| (\d+) \|/gm)];
  assert.equal(cases.length, 6);
  const h = createHarness();
  for (const [, id, suffix, expectedLength] of cases) {
    const measured = vmCount(h, "countJapaneseChars", base + suffix.trim());
    assert.equal(measured, Number(expectedLength), "Case B" + id + " has stale length");
    assert(measured <= 120, "Case B" + id + " must stay below the 120-character cap");
  }
  const extraCases = [...markdown.matchAll(/^\| C([1-4]) \| ([^|]+) \| (\d+) \|/gm)];
  assert.equal(extraCases.length, 4);
  for (const [, id, suffix, expectedLength] of extraCases) {
    const measured = vmCount(h, "countJapaneseChars", base + suffix.trim());
    assert.equal(measured, Number(expectedLength), "Case C" + id + " has stale length");
    assert(measured <= 120, "Case C" + id + " must stay below the 120-character cap");
  }
  assert(base.includes("有害になりうる"), "Fixture must preserve the original may/can nuance");
  assert(base.includes("偶然の結びつき"), "Fixture must include the creativity mechanism");
});


test("Free-plan thinking guidance is identical across the homepage and all eight contents", () => {
  const pages = ["index.html", ...["brain", "misc", "ito", "trans", "sum", "eiken", "buncan", "mita"].map(name => name + "/index.html")];
  const pattern = /<span style="color:#c62828;font-weight:700">※無料プランをご利用の場合は、より丁寧な結果が得られる「思考モード」を送信前に選ぶことをおすすめします。<\/span><span style="font-weight:400">[\s\S]*?<\/span>/g;
  let expected;
  for (const file of pages) {
    const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
    const matches = source.match(pattern) || [];
    assert.equal(matches.length, 1, file);
    const guide = matches[0];
    assert.equal((guide.match(/<svg\b/g) || []).length, 1, file);
    assert(guide.includes("（入力欄左の「＋」または入力欄右のメニューから、<svg"), file);
    assert(guide.includes("「考えて／より深く思考する／思考／Think」などを選んでください。表示名称は利用環境によって異なります）"), file);
    if (expected === undefined) expected = guide;
    else assert.equal(guide, expected, file);
  }
});


test("Brain original questions are shuffled without repetition within each category and difficulty", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "brain", "index.html"), "utf8");
  const bankStart = source.indexOf("const bank=");
  const bankEnd = source.indexOf("function syncDifficulty()", bankStart);
  const orderStart = source.indexOf("const questionOrders=new Map()");
  const orderEnd = source.indexOf("let current=", orderStart);
  assert(bankStart >= 0 && bankEnd > bankStart && orderStart >= 0 && orderEnd > orderStart);
  const context = vm.createContext({});
  vm.runInContext(source.slice(bankStart, bankEnd) + source.slice(orderStart, orderEnd), context);
  const groups = JSON.parse(vm.runInContext("JSON.stringify(Object.entries(bank).flatMap(([k, qs]) => [...new Set(qs.map(q => difficultyOf(k, q)))].map(d => ({k, d, pool: qs.filter(q => difficultyOf(k, q) === d)}))))", context));
  assert.equal(groups.length, 5);
  assert.equal(groups.reduce((n,g)=>n+g.pool.length,0),41);
  const draw = g => vm.runInContext("nextOriginalQuestion("+JSON.stringify(g.k)+","+JSON.stringify(g.d)+")", context);
  for (const g of groups) {
    g.seen = [draw(g)];
    assert(g.pool.includes(g.seen[0]));
  }
  // Switching category/difficulty must not reset the other groups' orders.
  for (const g of groups) {
    while (g.seen.length < g.pool.length) g.seen.push(draw(g));
    assert.equal(new Set(g.seen).size,g.pool.length,g.k+":"+g.d);
    assert.deepEqual([...g.seen].sort(),[...g.pool].sort());
    const second = Array.from({length:g.pool.length},()=>draw(g));
    if (g.pool.length > 1) assert.notEqual(second[0],g.seen.at(-1));
    assert.deepEqual([...second].sort(),[...g.pool].sort());
  }
});


test("Brain original question shuffle uses controlled random values and preserves the order until exhaustion", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "brain", "index.html"), "utf8");
  const bankStart = source.indexOf("const bank=");
  const bankEnd = source.indexOf("function syncDifficulty()", bankStart);
  const orderStart = source.indexOf("const questionOrders=new Map()");
  const orderEnd = source.indexOf("let current=", orderStart);
  assert(bankStart >= 0 && bankEnd > bankStart && orderStart >= 0 && orderEnd > orderStart);
  const setup = source.slice(bankStart, bankEnd) + source.slice(orderStart, orderEnd);
  const fixture = vm.createContext({});
  vm.runInContext(setup, fixture);
  const groups = JSON.parse(vm.runInContext("JSON.stringify(Object.entries(bank).flatMap(([k, qs]) => [...new Set(qs.map(q => difficultyOf(k, q)))].map(d => ({k, d, pool: qs.filter(q => difficultyOf(k, q) === d)}))))", fixture));
  const eligible = groups.filter(g => g.pool.length >= 3);
  assert(eligible.length > 0, "Need at least one pool with three or more questions");
  for (const g of eligible) {
    const n = g.pool.length;
    // Fisher-Yates: choosing the current index leaves the order unchanged;
    // choosing index zero at each step rotates the original order left once.
    for (const [value, expected] of [
      [0.999999, g.pool],
      [0, [...g.pool.slice(1), g.pool[0]]],
    ]) {
      let calls = 0;
      const context = vm.createContext({ randomForTest: () => { calls++; return value; } });
      vm.runInContext(setup + "\nMath.random = randomForTest;", context);
      const draw = () => vm.runInContext("nextOriginalQuestion(" + JSON.stringify(g.k) + "," + JSON.stringify(g.d) + ")", context);
      const actual = [];
      for (let i = 0; i < n; i++) {
        actual.push(draw());
        assert.equal(calls, n - 1, g.k + ":" + g.d + " must shuffle once per cycle");
      }
      assert.deepEqual(actual, expected, g.k + ":" + g.d + " random=" + value);
    }
  }
});
