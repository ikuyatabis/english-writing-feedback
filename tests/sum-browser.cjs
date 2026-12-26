"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const target = pathToFileURL(path.resolve(__dirname, "..", "sum", "index.html")).href;
const homeTarget = pathToFileURL(path.resolve(__dirname, "..", "index.html")).href;
const historyTarget = pathToFileURL(path.resolve(__dirname, "..", "history", "index.html")).href;
const artifacts = path.resolve(__dirname, "..", "test-artifacts");
// All export prompts use quiet screen mode and actual milestone-only file progress.
for(const name of ["brain/index.html","misc/index.html","ito/index.html","trans/index.html","sum/index.html","eiken/index.html","buncan/index.html","mita/index.html"]){
  const html=fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
  assert(html.includes("【画面表示のみ：速度優先】進捗表示や作業経過の報告は自主的に行わず，必要な確認を除き，結果を直接画面に示す。Word・PDFファイルは作成しない。"),name+" screen mode");
  assert(html.includes("【Word・PDF出力時の進捗表示：共通規定】画面上の作業中メッセージを表示できる場合は，本来の処理の節目で，次の５段階の進捗を簡潔に示す。第１段階　問題・答案の確認／第２段階　採点・添削／第３段階　改善例・解答例の作成／第４段階　指定形式のファイル作成／第５段階　最終確認。各段階の名称は実際のコンテンツ・依頼に合わせる（構想メモの確認・構想への助言・希望されたフレーズや解答例の作成等）。希望されていない作業は追加せず，第３段階は必要に応じて学習資料の整理とする。第４段階はWordのみならWordファイルの作成，PDFのみならPDFファイルの作成，両方ならWord・PDFファイルの作成と表示する。可能なら５段階の一覧で完了済みを✓，現在の工程を太字と「処理中」，未着手を未完了として示し，末尾に「５工程中○工程が完了」と実際の完了工程数を示す。１回の表示を簡潔にし，実際に工程が変わったときだけ更新する。工程の完了が確認できない場合は完了と表示しない。工程数は所要時間や処理全体の進捗率ではないため，残り時間・時間ベースの進捗率を推測で表示しない。進捗表示のための別処理・待機・ツール呼び出し・確認・利用者との往復は追加しない。作業中メッセージを表示できない場合は進捗表示を省略し，処理を継続する。進捗一覧を完成ファイルや最終回答に記載しない。保留・失敗の場合は既定の案内を優先し，完了したと装わない。技術的な作業報告は従来どおり省く。"),name+" file progress");
}
// Verify the shared circled item-number typography and the dojo source-first structure.
for(const name of ["brain/index.html","misc/index.html","ito/index.html","trans/index.html","sum/index.html","eiken/index.html","buncan/index.html","mita/index.html"]){
  const html=fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
  assert(html.includes("項目番号として用いる丸付き数字（①②③④…）は，その文字自体の和文・欧文フォント（eastAsia／ASCII／hAnsi）をすべてＭＳ ゴシックに直接指定し，東アジア文字優先（hint=eastAsia）を設定し，太字とする。通常の英数字に対するCenturyの指定を継承させない。"),name+" circled item numbers");
}
{
  const dojo=fs.readFileSync(path.resolve(__dirname,"..","brain","index.html"),"utf8");
  assert(dojo.includes("タイトルは「ブレスト道場／構想メモへのアドバイス」とする。タイトルの直後に【入力された問題・課題】の独立した見出しを設け、実際の問題文・課題を全文掲載する。画面入力・オリジナル問題・写真提出のいずれでも、誤字・脱字、句読点、全角・半角、意味のある改行や空白を勝手に変更せず、写真は既定の判読・確認手順に従う。「課題：」に続けて１行で示す形式にしない。次に【入力された構想メモ】、その後に【良い点】【改善点】を置き、英語表現への指摘は必要時に示し、【おすすめフレーズ】【英語の解答例】は希望時のみ続ける。Word・PDFではタイトルと各項目見出しをＭＳ ゴシック・太字・10.5ptとし、原資料・助言の本文は通常書式を用い、タイトル後及び独立項目間には既定の空行を入れる。"));
  assert(dojo.includes("$('ownText').value:current"));
  assert(dojo.includes("if(!problemPhoto&&!q.trim())"));
}
// Dojo phrase typography: regular Century by default, selective Century Schoolbook bold.
{
  const dojo=fs.readFileSync(path.resolve(__dirname,"..","brain","index.html"),"utf8");
  assert(dojo.includes("おすすめフレーズの英語はCentury（通常色・非太字）を基本とし、強調が必要な箇所に限りCentury Schoolbookの太字（Bold）を使用する。おすすめフレーズ全体を一律に太字にしない"));
  assert(!dojo.includes("おすすめフレーズの英語はCentury Schoolbook Bold（通常色）"));
}
// All canonical export prompts must suppress technical status reports without skipping validation.
for(const name of ["brain/index.html","misc/index.html","ito/index.html","trans/index.html","sum/index.html","eiken/index.html","buncan/index.html","mita/index.html"]){
  const html=fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
  for(const clause of ["【ファイル作成時の画面表示：共通最優先規定】","検証を省略しない","技術的な作業経過や検証結果","原則として完成ファイルのダウンロードリンクのみ","実質的な支障が残る場合","目視検証だけに代替フォントを使用したことは，それ自体を報告しない"])assert(html.includes(clause),name+" missing "+clause);
  assert(!html.includes("置換や埋め込みの制約があれば利用者に明示する"),name+" contradictory font disclosure");
}
fs.mkdirSync(artifacts, { recursive: true });

async function checkPage(browser, name, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    window.open = () => ({ opener: null });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async text => { window.__lastCopied = text; } }
    });
  });
  await page.goto(target, { waitUntil: "domcontentloaded" });
  assert.match(await page.title(), /より抜き図書館｜要約問題/);
  assert.equal(await page.locator(".seal").innerText(), "図");
  const points = page.locator("#examPoints"), zeroButton = page.locator("#zeroScore"), hint = page.locator("#scoreHint"), unit = page.locator(".score-row .score-unit");
  assert.equal(await points.inputValue(), "40");
  assert.equal(await zeroButton.innerText(), "０点に設定する");
  assert.equal(await zeroButton.getAttribute("type"), "button");
  assert.equal(await unit.innerText(), "点満点");
  assert.equal(await points.getAttribute("aria-describedby"), "scoreHint");
  assert.equal(await hint.innerText(), "※ヒント：０点に設定すると得点なしで添削します");
  assert.equal(await hint.evaluate(e => getComputedStyle(e).color), "rgb(204, 0, 0)");
  assert.equal(await hint.evaluate(e => getComputedStyle(e).fontWeight), "700");
  assert.equal(await page.locator('label[for="examPoints"]').count(), 0);
  const pBox = await points.boundingBox(), uBox = await unit.boundingBox(), bBox = await zeroButton.boundingBox(), hBox = await hint.boundingBox();
  assert(pBox && uBox && bBox && hBox && uBox.x >= pBox.x+pBox.width && bBox.x >= uBox.x+uBox.width && Math.abs((pBox.y+pBox.height/2)-(uBox.y+uBox.height/2)) <= 2 && Math.abs((pBox.y+pBox.height/2)-(bBox.y+bBox.height/2)) <= 2 && bBox.x+bBox.width <= width && hBox.y >= Math.max(pBox.y+pBox.height,bBox.y+bBox.height), name+" summary score row and hint must align without overflow");
  assert.equal(await page.locator('input[name="kind"][value="ja"]').isChecked(), true);
  assert.equal(await page.locator("#paraphraseBox").isVisible(), false);
  assert.equal(await page.locator("#approxBox").isVisible(), true);
  assert.equal(await page.locator("#withinBox").isVisible(), false);
  assert.equal(await page.getByText("字数・語数の指定", { exact: true }).count(), 1);
  const layout = await page.evaluate(() => ({
    innerWidth: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth
  }));
  assert(layout.scrollWidth <= width + 1, name + " has horizontal overflow: " + JSON.stringify(layout));

  await page.screenshot({ path: path.join(artifacts, "sum-" + name + ".png"), fullPage: true });

  await page.locator('input[name="kind"][value="en"]').check();
  assert.equal(await page.locator("#paraphraseBox").isVisible(), true);
  assert.match(await page.locator("#answerLabel").innerText(), /英文要約/);
  await page.locator("#paraphrase").check();
  await page.locator('input[name="wordmode"][value="within"]').check();
  assert.equal(await page.locator("#withinBox").isVisible(), true);
  await page.locator("#withinWords").fill("20");
  await page.locator("#problem").fill("Mind wandering can be dangerous, but it can improve creativity.");
  await page.locator("#answer").fill("Mind wandering can be helpful.");
  await zeroButton.click();
  assert.equal(await points.inputValue(), "0");
  assert.match(await page.evaluate(() => makePrompt()), /配点：0点（得点なし添削）/);
  assert.match(await page.evaluate(() => makePrompt()), /【得点なし添削：最優先指示】/);
  await points.fill("25");
  assert.match(await page.evaluate(() => makePrompt()), /配点：25点満点/);
  await points.fill("");
  assert.match(await page.evaluate(() => makePrompt()), /配点：空欄（得点なし添削）/);
  await points.fill("40");
  await page.locator("#go").click();
  const prompt = await page.locator("#manual").inputValue();
  assert(prompt.includes("20words以内"), "within 20 words missing from generated prompt");
  assert(prompt.includes("今回の指定上限は20 words以下のため"));
  assert(prompt.includes("文全体の完全引用はMの50％減点"));
  await page.locator('input[name="kind"][value="ja"]').check();
  assert.equal(await page.locator("#paraphraseBox").isVisible(), false);
  assert.equal(await page.locator("#paraphrase").isChecked(), false);
  assert.match(await page.locator("#answerLabel").innerText(), /日本文要約/);
  await page.locator("#answer").fill("注意がそれることにも利点がある。");
  await zeroButton.click();
  assert.equal(await points.inputValue(), "0");
  assert.match(await page.evaluate(() => makePrompt()), /配点：0点（得点なし添削）/);
  assert.match(await page.evaluate(() => makePrompt()), /【得点なし添削：最優先指示】/);
  assert.equal(errors.length, 0, "JS page errors: " + errors.join("; "));
  console.log(name + ": PASS; width=" + width + "; screenshot=sum-" + name + ".png");
  await context.close();
}

async function checkHome(browser, name, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width <= 560 });
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  await page.goto(homeTarget, { waitUntil: "domcontentloaded" });
  const titles = await page.locator(".grid .card h2").evaluateAll(nodes => nodes.map(node => node.firstChild?.textContent?.trim() || ""));
  for (const [selector, weight] of [["h1","700"],[".card h2","700"],[".howto-title","700"]]) {
    const styles = await page.locator(selector).evaluateAll(nodes => nodes.map(node => ({family:getComputedStyle(node).fontFamily,weight:getComputedStyle(node).fontWeight})));
    assert(styles.length > 0, "Missing homepage heading "+selector);
    for (const style of styles) {
      assert.match(style.family, /^["']?Yu Mincho["']?,/);
      assert.equal(style.weight, weight);
    }
  }
  assert.equal(await page.locator(".card.ito .new-mark").count(), 0);
  assert.equal(await page.locator(".card.sum .new-mark").count(), 0);
  assert.equal(await page.locator(".card.dojo .new-mark").count(), 0);
  for (const [card, label] of [["eiken", "試験運用中"], ["outpost", "冬期講習"]]) {
    const badge = page.locator(".card." + card + " .new-mark");
    assert.equal(await badge.innerText(), label);
    assert.equal(await badge.isVisible(), true);
    const badgeX = await badge.evaluate(e => e.getBoundingClientRect().x);
    const titleX = await page.locator(".card." + card + " h2").evaluate(e => e.getBoundingClientRect().x);
    assert(badgeX > titleX, name + " " + card + " badge must appear to the right of the title start");
  }
  assert.deepEqual(titles, [
    "ブレスト道場", "持ち込み診療所", "伊都への恋文",
    "ことのは研究室", "よりぬき図書館", "英検の庵",
    "待ってろ文キャン", "三田キャンへの道", "出張所"
  ]);
  assert.equal(await page.locator('.card.sum p').innerText(), '船頭多くして｜要約問題');
  assert.equal(await page.locator(".card.buncan p").innerText(), "早大 文･文構｜英文要約");
  assert.equal(await page.locator(".card.mita p").innerText(), "慶応大 経済｜自由英作文");
  assert.match(await page.locator(".lead").innerText(), /入試英語の支援ツール\s*でつ/);
  assert.equal(await page.locator(".lead-detsu").innerText(), "でつ");
  assert.equal(await page.locator(".lead-detsu").evaluate(e => getComputedStyle(e).display), "block");
  for (const selector of [".howto-title"]) {
    const lineCount = await page.locator(selector).evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set(Array.from(range.getClientRects()).map(rect => Math.round(rect.top))).size;
    });
    assert.equal(lineCount, 1, name + " unwanted wrapping in " + selector);
  }
  const bounds = await page.locator(".grid .card").evaluateAll(nodes => nodes.map(n => {
    const b = n.getBoundingClientRect();
    return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width) };
  }));
  assert.equal(bounds.length, 9, "Homepage must show nine content cards");
  assert.equal(await page.locator(".card.outpost").getAttribute("href"), "./outpost/");
  assert.equal(await page.locator(".card.outpost p").innerText(), "京大英語と慶大英語");
  assert.equal(await page.locator(".card.outpost").evaluate(n => getComputedStyle(n).borderTopColor), "rgb(212, 119, 50)");
  assert.equal(await page.locator(".card.outpost .new-mark").evaluate(n => getComputedStyle(n).backgroundColor), "rgb(212, 119, 50)");
  assert.equal(await page.locator(".card.eiken .new-mark").evaluate(n => getComputedStyle(n).backgroundColor), "rgb(52, 125, 146)");
  for (const tag of ["h2", "p"]) {
    const outpostAlign = await page.locator(`.card.outpost ${tag}`).evaluate(n => getComputedStyle(n).textAlign);
    const mitaAlign = await page.locator(`.card.mita ${tag}`).evaluate(n => getComputedStyle(n).textAlign);
    assert.equal(outpostAlign, mitaAlign, `Outpost ${tag} must align like existing cards`);
    assert(["left", "start"].includes(outpostAlign), `Outpost ${tag} must be left-aligned`);
  }
  assert(await page.locator(".grid .card").evaluateAll(nodes => nodes.every(n => n.parentElement === nodes[0].parentElement)), "All nine cards must share one grid");
  assert.equal(await page.locator(".card.dojo").getAttribute("href"), "./brain/");
  assert.equal(await page.locator(".card.dojo p").innerText(), "手始め｜自由英作文入門");
  assert.equal(await page.locator(".card.eiken p").innerText(), "ライティング");
  if(name==="mobile"){
    await page.setViewportSize({width:852,height:393});
    assert.equal(await page.locator(".card.eiken p").innerText(), "ライティング");
    const lastRow=await page.locator(".card.buncan, .card.mita, .card.outpost").evaluateAll(nodes=>nodes.map(n=>Math.round(n.getBoundingClientRect().y)));
    assert.equal(new Set(lastRow).size,1,"Final three cards must share a row in landscape");
    await page.setViewportSize({width,height});
    assert.equal(await page.locator(".card.eiken p").innerText(), "ライティング");
  }
  if (width > 830 || (width > 650 && width >= height)) {
    // Three equally wide cards per row, including the final row.
    for (const [first, last] of [[0, 2], [3, 5], [6, 8]]) {
      for (let i = first + 1; i <= last; i++) {
        assert.equal(bounds[i].y, bounds[first].y);
        assert(bounds[i].x > bounds[i - 1].x);
        assert.equal(bounds[i].width, bounds[first].width);
      }
    }
    assert(bounds[3].y > bounds[2].y);
    assert(bounds[6].y > bounds[5].y);
    assert.equal(bounds[6].width, bounds[0].width);
  } else if (width > 650) {
    // Two columns in portrait tablet mode.
    for(const i of [0,2,4,6]) assert.equal(bounds[i].y,bounds[i+1].y);
    for(const i of [2,4,6,8]) assert(bounds[i].y>bounds[i-2].y);
    assert.equal(bounds[8].width,bounds[6].width);
  } else {
    assert(bounds.every((item, i) => i === 0 || item.y > bounds[i-1].y));
    assert(bounds.every(item => item.width === bounds[0].width));
  }
  const maxWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  assert(maxWidth <= width + 1, "Homepage overflow: " + maxWidth + " > " + width);
  assert.equal(errors.length, 0, errors.join("; "));
  await page.screenshot({ path: path.join(artifacts, "home-" + name + ".png"), fullPage: true });
  console.log("Homepage " + name + ": PASS; nine cards in correct order");
  await context.close();
}

async function checkDojo(browser, name, width, height) {
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<=560||name==="tablet"});
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, route => route.abort());
  try {
    const page=await context.newPage(), errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.open=()=>({opener:null});
      Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{if(window.__failCopy)throw Error("test clipboard failure");window.__lastCopied=text;}}});
      const execCommand=document.execCommand.bind(document);document.execCommand=(...args)=>window.__failCopy&&args[0]==="copy"?false:execCommand(...args);
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,"..","brain","index.html")).href);
    assert.equal(await page.locator("h1").innerText(),"ブレスト道場｜自由英作文入門");
    assert.deepEqual(await page.locator(".masthead-inner").evaluate(el => [...el.children].slice(0,5).map(child => child.textContent.trim())), ["道", "Baby steps to giant strides. ― 千里の道も一歩から", "ブレスト道場｜自由英作文入門", "", "日本語で構想メモを作る練習を行います。"]);
    assert.equal(await page.locator(".lede strong").innerText(),"日本語");
    assert.equal(await page.locator(".lede strong").evaluate(e=>getComputedStyle(e).color),"rgb(198, 40, 40)");
    assert.equal(await page.locator(".lede strong").evaluate(e=>getComputedStyle(e).fontWeight),"700");
    assert.equal(await page.locator(".tricolor span").count(), 3);
    assert.match(await page.locator("body").evaluate(e => getComputedStyle(e).fontFamily), /Zen Kaku Gothic New/);
    assert.match(await page.locator("h1").evaluate(e => getComputedStyle(e).fontFamily), /Shippori Mincho/);
    const cards=page.locator(".sheet-wrap > .panel");
    assert.equal(await cards.count(), 5);
    assert.equal(await cards.first().locator("#clearDraftTop").count(), 1);
    assert.equal(await cards.nth(1).locator("h2").innerText(), "問題を選ぶ");
    assert.equal(await page.locator(".sheet-wrap > .panel:not(.lab-draft-top-card)").count(), 4);
    assert.equal(await page.locator("#go").innerText(),"ChatGPTを開く");
    assert.equal(await page.getByText("指示文を表示",{exact:true}).count(),0);
    assert.equal(await page.locator("#manualBox").isVisible(),false);
    const capturePrompt=async()=>{await page.evaluate(()=>{delete window.__lastCopied;});await page.locator("#go").click();await page.waitForFunction(()=>typeof window.__lastCopied==="string");return page.evaluate(()=>window.__lastCopied);};
    assert.equal(await page.locator(".login-guide > .tool-howto").count(), 1);
    assert.equal(await page.locator(".login-guide + .control-dock > .timer-setup").count(), 1);
    assert.equal(await page.locator(".control-dock .tool-howto").count(), 0);
    assert.equal(await page.locator(".login-guide").evaluate(e=>getComputedStyle(e).position),"static");
    assert.equal(await page.locator(".control-dock").evaluate(e => getComputedStyle(e).position), "sticky");
    assert.equal(await page.locator(".tool-howto summary").innerText(), "ChatGPTへの事前ログイン推奨（詳しい使い方はこちら）");
    assert.equal(await page.locator(".tool-howto").evaluate(e => e.open), false);
    await page.locator(".tool-howto summary").click();
    assert.equal(await page.locator(".tool-howto").evaluate(e => e.open), true);
    assert.equal(await page.locator(".control-dock").evaluate(e => getComputedStyle(e).position), "sticky");
    assert.equal(await page.locator('input[name="source"][value="own"]').locator('..').innerText(),"自分で問題を準備する");
    assert(await page.locator('input[name="problemMode"][value="photo"]').isChecked());
    assert.equal(await page.locator("#ownText").isVisible(),false);
    assert(await page.locator("#problemPhotoNote").isVisible());
    await page.locator('input[name="problemMode"][value="text"]').check();
    await page.locator("#ownText").click({trial:true});
    await page.locator(".tool-howto summary").click();
    assert.equal(await page.locator(".tool-howto").evaluate(e => e.open), false);
    assert.equal(await page.locator(".masthead").evaluate(e => getComputedStyle(e).position), "static");
    assert.deepEqual(await page.locator('input[name="timer"]').evaluateAll(es=>es.map(e=>e.value)), ["off","on"]);
    assert(await page.locator('input[name="timer"][value="off"]').isChecked());
    assert.equal(await page.locator("#timerPanel").isVisible(),false);
    assert.equal(await page.locator("#minutes").inputValue(),"5");
    assert.equal(await page.locator("#floatingTimer").isVisible(),false);
    assert(await page.locator(".timer-guidance summary").isVisible());
    const disclosureMarkers=await page.evaluate(()=>{
      return [".tool-howto summary",".timer-guidance summary"].map(selector=>{
        const e=document.querySelector(selector),marker=getComputedStyle(e,"::before");
        return {x:e.getBoundingClientRect().left+parseFloat(marker.left),position:marker.position,width:marker.borderLeftWidth};
      });
    });
    assert(disclosureMarkers.every(m=>m.position==="absolute"&&m.width==="7px"),name+": disclosure markers must use the same positioning");
    assert(Math.abs(disclosureMarkers[0].x-disclosureMarkers[1].x)<.75,name+": disclosure markers must align: "+JSON.stringify(disclosureMarkers));
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    await page.locator(".timer-guidance summary").click();
    assert(await page.locator(".timer-guidance .note").isVisible());
    await page.locator('input[name="timer"][value="on"]').check();
    assert(await page.locator("#timerPanel").isVisible());
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),true);
    await page.locator('input[name="timer"][value="off"]').check();
    assert.equal(await page.locator("#timerPanel").isVisible(),false);
    assert(await page.locator(".timer-guidance .note").isVisible());
    await page.locator(".timer-guidance summary").click();
    await page.locator('input[name="timer"][value="on"]').check();
    assert(await page.locator("#timerPanel").isVisible());
    assert.equal(await page.locator("#clock").innerText(),"05:00");
    assert.equal(await page.locator("#start svg path").getAttribute("d"),"M4 1.5 L14 8 L4 14.5 Z");
    assert(await page.locator("#start svg").isVisible());
    assert.equal(await page.locator("#pause").innerText(),"Ⅱ");
    assert.equal(await page.locator("#reset").innerText(),width<=560&&height>=width?"ﾘｾｯﾄ":"リセット");
    if(name==="iphone15pro-portrait"){
      await page.setViewportSize({width:height,height:width});
      assert.equal(await page.locator("#reset").innerText(),"リセット");
      assert.equal(await page.locator("#clock").innerText(),"05:00");
      assert.equal(await page.locator("#clock").evaluate(e=>getComputedStyle(e).marginLeft),"-4px");
      assert.equal(await page.locator(".timer-group:first-child").evaluate(e=>getComputedStyle(e).marginRight),"-4px");
      const landscapeGaps=await page.evaluate(()=>{
        remaining=-5;draw();
        const unit=document.querySelector(".timer-unit").getBoundingClientRect(),clock=document.getElementById("clock").getBoundingClientRect(),start=document.getElementById("start").getBoundingClientRect();
        const result={display:document.getElementById("clock").textContent,left:clock.left-unit.right,right:start.left-clock.right};
        reset();return result;
      });
      assert.equal(landscapeGaps.display,"+00:05");
      assert(landscapeGaps.left>0&&Math.abs(landscapeGaps.left-landscapeGaps.right)<.75,name+": equal landscape overtime gaps");
      await page.setViewportSize({width,height});
      assert.equal(await page.locator("#reset").innerText(),"ﾘｾｯﾄ");
    }
    const dockWidths=await page.locator(".control-dock").evaluate(el=>{
      const dock=el.getBoundingClientRect(),guide=document.querySelector(".login-guide > .tool-howto").getBoundingClientRect(),timer=el.querySelector(".timer-setup").getBoundingClientRect();
      return {aligned:Math.abs(guide.left-timer.left)<1&&Math.abs(guide.right-timer.right)<1,left:guide.left-dock.left,right:dock.right-guide.right};
    });
    assert(dockWidths.aligned,name+": login guide and timer must align");
    if(width<=560)assert(Math.abs(dockWidths.left-26)<1&&Math.abs(dockWidths.right-26)<1,name+": mobile guide margins must be 26px: "+JSON.stringify(dockWidths));
    const timerLayout=await page.locator(".timer-controls").evaluate(el=>{
      const container=el.getBoundingClientRect(),rects=["#minutes",".timer-unit","#clock","#start","#pause","#reset"].map(id=>el.querySelector(id).getBoundingClientRect());
      const centers=rects.map(r=>r.top+r.height/2);
      const sameLine=rs=>Math.max(...rs)-Math.min(...rs)<3;
      return {sameLine:sameLine(centers),groupsAligned:sameLine(centers.slice(0,3))&&sameLine(centers.slice(3)),contained:rects.every(r=>r.left>=container.left-1&&r.right<=container.right+1),gaps:rects.slice(1).flatMap((r,i)=>Math.abs(centers[i+1]-centers[i])<3?[{index:i,gap:r.left-rects[i].right}]:[])};
    });
    assert(timerLayout.groupsAligned&&timerLayout.contained&&(width<390||timerLayout.sameLine),name+": timer controls must fit with each group on one line: "+JSON.stringify(timerLayout));
    const expectedGap=width<=360?5:width<=560?6:12;
    const gapAdjustment=index=>index===1||index===2?(width<=560?1.5:name==="tablet"?-4:-2.5):0;
    assert(timerLayout.gaps.every(({index,gap})=>Math.abs(gap-expectedGap-gapAdjustment(index))<0.75),name+": timer control gaps must match spacing before and after clock: "+JSON.stringify(timerLayout));
    if(width<=1024){
      for(const selector of ["#start","#pause","#reset"]){
        const box=await page.locator(selector).boundingBox();
        assert(box&&box.width>=44&&box.height>=44,name+": touch target too small "+selector);
      }
    }
    // The plus sign and changing overtime digits must not change the control layout.
    const overtimeLayout=await page.evaluate(()=>{
      const sizes=()=>[".timer-controls","#clock","#start","#pause","#reset","#floatingClock"].map(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect();
        return [r.left,r.top,r.width,r.height];
      });
      const initial=sizes();
      const frames=[];
      for(const seconds of [0,-1,-8,-11,-22,-27,-32,-58,-61,-88]){
        remaining=seconds;draw();
        frames.push(sizes());
      }
      reset();
      return {initial,frames};
    });
    for(const frame of overtimeLayout.frames)assert.deepEqual(frame,overtimeLayout.initial,name+": overtime must not reflow timer controls");
    if(timerLayout.sameLine){
      const gaps=await page.evaluate(()=>{
        remaining=-5;draw();
        const unit=document.querySelector(".timer-unit").getBoundingClientRect(),clock=document.getElementById("clock").getBoundingClientRect(),start=document.getElementById("start").getBoundingClientRect();
        const result={display:document.getElementById("clock").textContent,left:clock.left-unit.right,right:start.left-clock.right};
        reset();return result;
      });
      assert.equal(gaps.display,"+00:05");
      assert(gaps.left>0&&Math.abs(gaps.left-gaps.right)<.75,name+": equal overtime gaps");
    }
    assert.equal(await page.locator("#start").getAttribute("aria-label"),"開始");
    assert.equal(await page.locator("#pause").getAttribute("aria-label"),"一時停止");
    assert.equal(await page.locator("#start").isEnabled(),true);
    assert.equal(await page.locator("#pause").isEnabled(),false);
    await page.screenshot({ path: path.join(artifacts, "dojo-" + name + ".png"), fullPage: true });
    assert.equal(await page.title(), "ブレスト道場｜自由英作文入門");
    assert.equal(await page.locator("header").getByText("Baby steps to giant strides. ― 千里の道も一歩から", { exact: true }).count(), 1);
    assert(await page.locator('input[name="source"][value="own"]').isChecked());
    assert.equal(await page.locator("#kind").isVisible(), false);
    assert.equal(await page.locator('label[for="kind"],label[for="ownKind"]').count(),0);
    assert(await page.locator("#ownKind").isVisible());
    assert.equal(await page.locator("#ownKind").inputValue(), "opinion");
    assert.deepEqual(await page.locator("#ownKind option").evaluateAll(es=>es.map(e=>e.value)),["opinion","advice","personal","own"]);
    assert.deepEqual(await page.locator("#ownKind option").evaluateAll(es=>es.map(e=>e.textContent)),["分類① 意見の表明","分類② 提案・助言","分類③ 自分自身についての記述","指定なし"]);
    assert.deepEqual(await page.locator("#kind option").evaluateAll(es=>es.map(e=>e.textContent)),["分類① 意見の表明","分類② 提案・助言","分類③ 自分自身についての記述"]);
    assert.equal(await page.locator("#ownPersonalHint").isVisible(),false);
    assert.equal(await page.locator("#originalPersonalHint").isVisible(),false);
    assert(await page.locator("#ownKind").evaluate(e => Boolean(e.compareDocumentPosition(document.getElementById("ownText")) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.equal(await page.locator("#difficulty").isVisible(), false);
    assert(await page.locator('input[name="guide"][value="no"]').isChecked());
    assert.equal(await page.locator("#brainstormStart").innerText(),"誘導の有無を選んだら、ひとりブレインストーミング開始です！ 慣れてきたら、タイマーをonに🕒");
    assert(await page.locator('input[name="memoMode"][value="photo"]').isChecked());
    assert.equal(await page.locator("#memoModeHint").count(),0);
    assert.equal(await page.locator("#memo-free").isVisible(),false);
    assert(await page.locator("#photoMemoNote").isVisible());
    await page.locator("#ownText").fill("制服は必要ですか。");
    let photoPrompt=await capturePrompt();
    assert.match(photoPrompt,/写真が未添付の場合は/);
    const assertPhotoReadingPolicy=prompt=>{
      for(const part of ["【写真の判読不能箇所の確認：最優先指示】","確認が済むまでこれらの処理を保留する","直前・直後の短い日本語または英語を引用","判読不能箇所を [?] で示す","合理的な候補がある場合だけ","番号を付けて一度にまとめて尋ねる","全文の再入力は求めない","確認への回答それ自体を構想メモの改善・訂正として扱わない","軽微な判読上の疑義まで一律に確認・保留を求めない","Word・PDFファイルは作成しない"])assert(prompt.includes(part),part);
    };
    const assertMemoReprintPolicy=prompt=>{
      for(const clause of ["【構想メモの原文再掲・解釈：必須】","【入力された問題・課題】の直後、良い点・改善点などの助言の前に","【入力された構想メモ】","句読点（「、」「，」等）","原文保持を通常の表記統一","意味や助言に影響しない軽微な日本語の誤字・脱字は指摘せず","該当する原文とどのように解釈したか","英語表現の明らかな誤りに対する既定の学習上の指摘"])assert(prompt.includes(clause),clause);
    };
    assertMemoReprintPolicy(photoPrompt);
    assertPhotoReadingPolicy(photoPrompt);
    assert.match(photoPrompt,/"提出方法": "写真をChatGPTに添付"/);
    assert(await page.locator('input[name="problemMode"][value="text"]').isChecked());
    await page.locator('input[name="problemMode"][value="photo"]').check();
    assert.equal(await page.locator("#ownText").isVisible(),false);
    assert(await page.locator("#problemPhotoNote").isVisible());
    const bothPhotos=await capturePrompt();
    assert.match(bothPhotos,/【写真で提出する問題文：最優先確認】/);
    assert.match(bothPhotos,/問題文と構想メモの両方を写真で提出する指定/);
    assertPhotoReadingPolicy(bothPhotos);
    assertMemoReprintPolicy(bothPhotos);
    assert(!bothPhotos.includes("制服は必要ですか。"));
    await page.locator('input[name="memoMode"][value="text"]').check();
    await page.locator("#memo-free").fill("写真問題の構想");
    const problemOnly=await capturePrompt();
    assert.match(problemOnly,/写真で提出する問題文/);
    assert.match(problemOnly,/写真問題の構想/);
    assertPhotoReadingPolicy(problemOnly);
    assertMemoReprintPolicy(problemOnly);
    assert(!problemOnly.includes("【写真で提出する構想メモ：最優先確認】"));
    await page.locator("#memo-free").fill("");
    await page.locator('input[name="memoMode"][value="photo"]').check();
    await page.locator('input[name="problemMode"][value="text"]').check();
    assert(await page.locator("#ownText").isVisible());
    assert.equal(await page.locator("#ownText").inputValue(),"制服は必要ですか。");
    assert.equal(await page.locator("#problemPhotoNote").isVisible(),false);
    await page.locator('input[name="guide"][value="yes"]').check();
    assert(await page.locator('label[for="memo-r1"]').isVisible());
    assert.equal(await page.locator("#memo-r1").isVisible(),false);
    await page.locator("#add").click();
    assert(await page.locator('label[for="memo-r2"]').isVisible());
    await page.locator("#addConclusion").click();
    assert(await page.locator('label[for="memo-conclusion"]').isVisible());
    photoPrompt=await capturePrompt();
    assert.match(photoPrompt,/"誘導": "あり"/);
    assert.match(photoPrompt,/"理由２"/);
    await page.locator("#remove-conclusion").click();
    await page.locator("#remove-item-2").click();
    await page.locator('input[name="guide"][value="no"]').check();
    await page.locator('input[name="memoMode"][value="text"]').check();
    assert.equal(await page.locator("#memoModeHint").count(),0);
    assert.equal(await page.locator("#photoMemoNote").isVisible(),false);
    await page.locator("#memo-free").fill("直接入力の下書き");
    await page.locator('input[name="memoMode"][value="photo"]').check();
    assert(!(await capturePrompt()).includes("直接入力の下書き"));
    await page.locator('input[name="memoMode"][value="text"]').check();
    assert.equal(await page.locator("#memo-free").inputValue(),"直接入力の下書き");
    await page.locator("#memo-free").fill("");
    await page.locator("#ownText").fill("");
    assert(await page.locator("#memo-free").isVisible());
    assert.equal(await page.locator("#fields textarea").count(), 1);
    assert.equal(await page.locator("#memo-r1").count(), 0);
    assert.equal(await page.locator("#memo-stance").count(), 0);
    assert.equal(await page.locator("#add").isVisible(), false);
    assert.equal(await page.locator("#addConclusion").isVisible(),false);
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    await page.locator('input[name="guide"][value="yes"]').check();
    assert(await page.locator("#memo-stance").isVisible());
    assert.equal(await page.locator('label[for="memo-r1"]').innerText(),"理由１");
    await page.locator("#ownText").fill("制服は必要ですか。");
    await page.locator("#memo-r1").fill("意見の表明の初期選択");
    assert.match(await capturePrompt(), /"問題の種類": "意見の表明"/);
    await page.locator("#memo-r1").fill("");
    await page.locator("#ownKind").selectOption("own");
    assert(await page.locator("#memo-direction").isVisible());
    assert(await page.locator("#addConclusion").isVisible());
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    assert.equal(await page.locator("#remove-item-1").count(),0);
    assert.equal(await page.locator("#addConclusion").innerText(),"＋ 結論を追加する");
    assert.equal(await page.locator('label[for="memo-direction"]').innerText(),"全体の方向性（自由記述／空欄も可）");
    assert.equal(await page.locator("#fields textarea").first().getAttribute("id"),"memo-direction");
    assert.equal(await page.locator("#memo-direction").inputValue(),"");
    assert(await page.locator("#memo-r1").isVisible());
    assert(await page.locator("#memo-s1").isVisible());
    assert.equal(await page.locator("#memo-r2").count(), 0);
    assert.equal(await page.locator("#memo-s2").count(), 0);
    assert.equal(await page.locator('label[for="memo-r1"]').innerText(), "１つ目の項目");
    assert(await page.locator('input[name="level"][value="basic"]').isChecked());
    assert.deepEqual(await page.locator('input[name="level"]').evaluateAll(es=>es.map(e=>[e.value,e.parentElement.textContent.trim()])),[["basic","基礎"],["advanced","発展"]]);
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    await page.locator('input[name="level"][value="advanced"]').check();
    assert(await page.locator("#advancedQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#basicQuestionAdviceHint").isVisible(),false);
    await page.locator('input[name="level"][value="basic"]').check();
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    assert.deepEqual(await page.locator("#difficulty option").evaluateAll(es=>es.map(e=>[e.value,e.textContent.trim()])),[["basic","基礎"],["advanced","発展"]]);
    assert(await page.locator('input[name="output"][value="screen"]').isChecked());
    assert.equal(await page.locator(".output-format-picker label").allTextContents().then(xs=>xs.map(x=>x.trim())).then(xs=>xs.join("|")),"画面表示のみ（標準）※最速です|Word|PDF|Word＋PDF");
    assert.equal(await page.locator(".output-format-picker .note").innerText(),"Word・PDFはJIS B5（182×257 mm）・縦向き。");
    assert.equal(await page.getByText("アドバイスのみ（標準）※最速です",{exact:true}).count(),0);
    assert.equal(await page.getByText("※ 不要であれば✓を外してください。",{exact:true}).count(),1);
    assert.equal(await page.locator("#phrases").evaluate(e=>e.parentElement.textContent.trim()),"テーマに即したおすすめフレーズを入手する");
    assert.equal(await page.locator("#example").evaluate(e=>e.parentElement.textContent.trim()),"構想メモを生かした英語の解答例を入手する");
    assert(await page.locator("#example").evaluate(e=>e.parentElement.nextElementSibling.textContent==="※ 不要であれば✓を外してください。"));
    assert.equal(await page.getByText("※英文の解答例の作成には時間がかかる場合があります。",{exact:true}).count(),0);
    assert(await page.locator("#phrases").isChecked());
    assert(await page.locator("#example").isChecked());
    await page.locator("#ownText").fill("制服は必要ですか。");
    await page.locator("#memo-r1").fill("安全面");
    let p=await capturePrompt();
    assert.match(p,/おすすめフレーズ：希望あり/);
    assert.match(p,/英語の解答例：希望あり/);
    await page.locator("#example").uncheck();
    p=await capturePrompt();
    assert.match(p,/おすすめフレーズ：希望あり/);
    assert.match(p,/英語の解答例：希望なし/);
    await page.locator("#phrases").uncheck();
    await page.locator("#example").check();
    p=await capturePrompt();
    assert.match(p,/おすすめフレーズ：希望なし/);
    assert.match(p,/英語の解答例：希望あり/);
    await page.locator("#example").uncheck();
    p=await capturePrompt();
    assert.match(p,/おすすめフレーズ：希望なし/);
    await page.waitForFunction(()=>document.getElementById("feedback").textContent.includes("コピーしました"));
    assert.equal(await page.locator("#manualBox").isVisible(),false);
    assert.match(p,/ワンバウンド/);assert.match(p,/構想メモ中の英単語・英語表現も必ず確認/);assert.match(p,/英語表現へのアドバイス/);assert.match(p,/英語の解答例：希望なし/);assert.match(p,/安全面/);assert.match(p,/"問題の種類": "持ち込み・指定なし（問題文の指示を優先）"/);
    await page.locator("#memo-direction").fill("制服の利点を中心に考える");
    assert.match(await capturePrompt(),/制服の利点を中心に考える/);
    await page.locator("#addConclusion").click();
    assert(await page.locator("#memo-conclusion").isVisible());
    assert.equal(await page.locator("#addConclusion").isVisible(),false);
    await page.locator("#memo-conclusion").fill("学校生活に適した服装を考える");
    assert.match(await capturePrompt(),/学校生活に適した服装を考える/);
    await page.locator("#ownKind").selectOption("opinion");
    assert(await page.locator("#addConclusion").isVisible());
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    assert.equal(await page.locator("#memo-direction").count(),0);
    assert(await page.locator("#memo-stance").isVisible());
    assert.equal(await page.locator('label[for="memo-r1"]').innerText(), "理由１");
    await page.locator("#memo-r1").fill("学習環境");
    assert.match(await capturePrompt(), /"問題の種類": "意見の表明"/);
    await page.locator("#ownKind").selectOption("personal");
    assert(await page.locator("#ownPersonalHint").isVisible());
    assert.equal(await page.locator("#ownPersonalHint").innerText(),"過去の体験や将来の目標など");
    assert.equal(await page.locator("#originalPersonalHint").isVisible(),false);
    assert(await page.locator("#addConclusion").isVisible());
    assert.equal(await page.locator("#add").isVisible(),false);
    assert.equal(await page.locator("#memo-direction").count(),0);
    assert(await page.locator("#memo-a").isVisible());
    await page.locator("#ownKind").selectOption("advice");
    assert.equal(await page.locator("#ownPersonalHint").isVisible(),false);
    assert(await page.locator("#addConclusion").isVisible());
    assert(await page.locator("#memo-direction").isVisible());
    assert.equal(await page.locator("#memo-direction").inputValue(),"");
    assert.equal(await page.locator("#fields textarea").first().getAttribute("id"),"memo-direction");
    assert.equal(await page.locator('label[for="memo-r1"]').innerText(), "１つ目の項目");
    await page.locator("#ownKind").selectOption("opinion");
    assert.equal(await page.locator("#memo-r1").inputValue(), "学習環境");
    await page.locator("#ownKind").selectOption("own");
    assert.equal(await page.locator("#memo-direction").inputValue(),"制服の利点を中心に考える");
    assert.equal(await page.locator("#memo-r1").inputValue(), "安全面");
    assert.equal(await page.locator("#memo-conclusion").inputValue(),"学校生活に適した服装を考える");
    await page.locator('input[name="source"][value="original"]').check();
    assert(await page.locator("#addConclusion").isVisible());
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    assert(!(await page.locator("#ownKind").isVisible()));
    assert(!(await page.locator("#ownText").isVisible()));
    assert(await page.locator("#kind").isVisible());
    assert(await page.locator("#difficulty").isVisible());
    const difficultyBank=await page.evaluate(()=>Object.entries(bank).flatMap(([k,qs])=>qs.map(q=>({k,q,d:difficultyOf(k,q)}))));
    assert.equal(difficultyBank.length,41);
    assert.equal(difficultyBank.filter(r=>r.d==="basic").length,12);
    assert.equal(difficultyBank.filter(r=>r.d==="advanced").length,19);
    assert.equal(difficultyBank.filter(r=>r.d==="standard"&&r.k==="personal").length,10);
    assert.deepEqual(difficultyBank.filter(r=>r.q==="あなたの恩師・お世話になった人について書きなさい。"),[{k:"personal",q:"あなたの恩師・お世話になった人について書きなさい。",d:"standard"}]);
    assert.deepEqual(difficultyBank.filter(r=>r.q==="趣味・部活動・習い事での思い出を書きなさい。"),[{k:"personal",q:"趣味・部活動・習い事での思い出を書きなさい。",d:"standard"}]);
    assert.deepEqual(difficultyBank.filter(r=>r.q==="これまでの人生でうれしかった経験について述べなさい。"),[{k:"personal",q:"これまでの人生でうれしかった経験について述べなさい。",d:"standard"}]);
    for(const [prefix,expected] of [["定額制の動画配信サービス","advanced"],["日本社会の中で変えるべき","basic"],["高校在学中に文系か理系か","advanced"],["学校で生徒を年齢ではなく","advanced"],["外国から日本を訪れる観光客","advanced"]]){
      const matching=difficultyBank.filter(r=>r.q.startsWith(prefix));
      assert.equal(matching.length,1,prefix);
      assert.equal(matching[0].d,expected,prefix);
    }
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#basicQuestionAdviceHint").innerText(),"「発展」では、より多角的な視点から構想を深める助言を受けられます。");
    assert(await page.locator('input[name="level"][value="basic"]').isChecked());
    assert.equal(await page.locator("#memo-direction").count(),0);
    assert.equal(await page.locator("#memo-r1").inputValue(),"");
    assert.equal(await page.locator("#question").isVisible(),false);
    assert.equal(await page.locator("#question").textContent(),"");
    assert.equal(await page.locator("#next").innerText(),"問題を見る");
    const questionControlGap=await page.evaluate(()=>document.getElementById("next").getBoundingClientRect().top-document.getElementById("difficulty").getBoundingClientRect().bottom);
    assert(questionControlGap>=11.5,"Question button must have at least 12px of vertical spacing after the difficulty selector");
    await page.locator('input[name="level"][value="advanced"]').check();
    assert(await page.locator("#advancedQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#basicQuestionAdviceHint").isVisible(),false);
    assert.equal(await page.locator("#difficulty").inputValue(),"basic");
    await page.locator('input[name="level"][value="basic"]').check();
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    await page.locator("#difficulty").selectOption("advanced");
    assert(await page.locator("#advancedQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#basicQuestionAdviceHint").isVisible(),false);
    assert.equal((await page.locator("#advancedQuestionAdviceHint").innerText()).trim(),"基礎的な改善点のみシンプルに知りたい場合は「基礎」を選択してください。");
    assert(await page.locator('input[name="level"][value="advanced"]').isChecked());
    await page.locator('input[name="level"][value="basic"]').check();
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    assert.equal(await page.locator("#difficulty").inputValue(),"advanced");
    await page.locator('input[name="level"][value="advanced"]').check();
    assert(await page.locator("#advancedQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#basicQuestionAdviceHint").isVisible(),false);
    await page.locator('input[name="level"][value="basic"]').check();
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    assert.equal(await page.locator("#question").isVisible(),false);
    await page.locator("#go").click();
    assert.match(await page.locator("#feedback").innerText(),/問題を見る/);
    await page.locator('input[name="timer"][value="on"]').check();
    const beforeReveal=await page.locator("#clock").innerText();
    await page.locator("#next").click();
    assert(await page.locator("#question").isVisible());
    assert.match(await page.locator("#question").innerText(),/^（発展レベル）.+/);
    assert.equal(await page.locator("#next").innerText(),"問題を変更する");
    assert(await page.locator('input[name="level"][value="basic"]').isChecked());
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    assert.equal(await page.locator("#clock").innerText(),beforeReveal);
    assert(await page.locator("#start").isEnabled());
    assert(!(await page.locator("#pause").isEnabled()));
    const previous=await page.locator("#question").innerText();
    await page.locator("#memo-r1").fill("前の問題のメモ");
    const originalPrompt=await capturePrompt();
    assert.match(originalPrompt,/【学習モード】基礎/);
    assert.match(originalPrompt,/【答案構成上の重要な指導方針：冒頭の意見表明】/);
    assert.match(originalPrompt,/命題の内容を明示する意見表明のいずれも認めます/);
    assert.match(originalPrompt,/一方の形式を一律に要求しないでください/);
    assert.match(originalPrompt,/80語程度など指定語数が限られる問題/);
    assert.match(originalPrompt,/【答案構成上の重要な指導方針：譲歩パターン】/);
    assert.match(originalPrompt,/基礎では、平易なテーマで生徒が理解し自力で活用しやすい場合には、簡潔な譲歩パターンを提案してください/);
    assert.match(originalPrompt,/譲歩を機械的に要求したり、譲歩がないこと自体を欠点としたりしないでください/);
    assert.match(originalPrompt,/"問題の難易度": "発展"/);
    await page.locator("#next").click();
    assert.notEqual(await page.locator("#question").innerText(),previous);
    assert.match(await page.locator("#question").innerText(),/^（発展レベル）.+/);
    assert.equal(await page.locator("#clock").innerText(),beforeReveal);
    await page.locator('input[name="timer"][value="off"]').check();
    assert.equal(await page.locator("#memo-r1").inputValue(),"");
    await page.locator("#kind").selectOption("personal");
    assert(await page.locator("#originalPersonalHint").isVisible());
    assert.equal(await page.locator("#originalPersonalHint").innerText(),"過去の体験や将来の目標など");
    assert.equal(await page.locator("#ownPersonalHint").isVisible(),false);
    await page.locator("#kind").selectOption("opinion");
    assert.equal(await page.locator("#originalPersonalHint").isVisible(),false);
    assert.equal(await page.locator("#difficulty").inputValue(),"basic");
    assert.deepEqual(await page.locator("#difficulty option").evaluateAll(es=>es.map(e=>[e.value,e.textContent.trim()])),[["basic","基礎"],["advanced","発展"]]);
    await page.locator("#kind").selectOption("personal");
    assert.equal(await page.locator("#difficulty").inputValue(),"standard");
    assert.deepEqual(await page.locator("#difficulty option").evaluateAll(es=>es.map(e=>[e.value,e.textContent.trim()])),[["standard","標準"]]);
    assert.equal(await page.locator("#advancedQuestionAdviceHint").isVisible(),false);
    assert(await page.locator("#basicQuestionAdviceHint").isVisible());
    assert.equal(await page.locator("#basicQuestionAdviceHint").innerText(),"「発展」では、より多角的な視点から構想を深める助言を受けられます。");
    assert(await page.locator('input[name="level"][value="basic"]').isChecked());
    assert.equal(await page.locator("#question").isVisible(),false);
    assert.equal(await page.locator("#next").innerText(),"問題を見る");
    await page.locator("#next").click();
    assert.match(await page.locator("#question").innerText(),/^（標準）.+/);
    assert(await page.locator("#memo-a").isVisible());
    await page.locator("#memo-a").fill("経験");
    const standardPrompt=await capturePrompt();
    assert.match(standardPrompt,/"問題の難易度": "標準"/);
    assert.match(standardPrompt,/【学習モード】基礎/);
    await page.locator('input[name="source"][value="own"]').check();
    assert.equal(await page.locator("#kind").isVisible(), false);
    assert.equal(await page.locator("#memo-stance").count(), 0);
    assert(await page.locator("#ownKind").isVisible());
    assert.equal(await page.locator("#ownKind").inputValue(), "own");
    assert.equal(await page.locator("#ownText").inputValue(),"制服は必要ですか。");
    assert.equal(await page.locator("#memo-r1").inputValue(),"安全面");
    assert.equal(await page.locator("#memo-r2").count(), 0);
    await page.locator("#add").click();
    assert(await page.locator("#memo-r2").isVisible());
    assert(await page.locator("#memo-s2").isVisible());
    assert.equal(await page.locator("#memo-r3").count(), 0);
    assert.equal(await page.locator("#memo-r1").inputValue(),"安全面");
    await page.locator("#add").click();
    assert(await page.locator("#memo-r3").isVisible());
    assert(await page.locator("#memo-s3").isVisible());
    assert.equal(await page.locator("#memo-conclusion").inputValue(),"学校生活に適した服装を考える");
    assert.equal(await page.locator("#memo-conclusion").evaluate(e=>Boolean(document.getElementById("memo-s3").compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)),true);
    assert.equal(await page.locator("#remove-item-1").count(),0);
    await page.locator("#memo-r2").fill("削除する項目");
    await page.locator("#memo-s2").fill("削除する補足");
    await page.locator("#memo-r3").fill("残す項目");
    await page.locator("#memo-s3").fill("残す補足");
    const captureManual=async()=>{await page.evaluate(()=>{window.__failCopy=true});await page.locator("#go").click();await page.locator("#manualBox").waitFor({state:"visible"});assert.match(await page.locator("#feedback").innerText(),/自動コピーできませんでした/);return page.locator("#manual").inputValue()};
    const assertCopyCleared=async()=>{assert.equal(await page.locator("#manual").inputValue(),"");assert.equal(await page.locator("#manualBox").isVisible(),false);assert.equal(await page.locator("#feedback").textContent(),"");assert.equal(await page.locator("#feedback").getAttribute("class"),"")};
    const itemPrompt=await captureManual();assert(itemPrompt.includes("削除する項目")&&itemPrompt.includes("削除する補足"));
    page.once("dialog",d=>d.dismiss());
    await page.locator("#remove-item-2").click();
    assert.equal(await page.locator("#memo-r2").inputValue(),"削除する項目");
    assert(await page.locator("#manualBox").isVisible());assert.equal(await page.locator("#manual").inputValue(),itemPrompt);
    page.once("dialog",d=>d.accept());
    await page.locator("#remove-item-2").click();
    assert.equal(await page.locator("#memo-r2").inputValue(),"残す項目");
    assert.equal(await page.locator("#memo-s2").inputValue(),"残す補足");
    await assertCopyCleared();
    assert.equal(await page.locator("#memo-r3").count(),0);
    assert.equal(await page.locator("#memo-r1").inputValue(),"安全面");
    await page.locator("#add").click();
    assert.equal(await page.locator("#memo-r3").inputValue(),"");
    assert.equal(await page.locator("#memo-s3").inputValue(),"");
    await page.locator("#remove-item-3").click();
    assert.equal(await page.locator("#memo-r3").count(),0);
    const conclusionPrompt=await captureManual();assert(conclusionPrompt.includes("学校生活に適した服装を考える"));assert(!conclusionPrompt.includes("削除する項目"));assert(!conclusionPrompt.includes("削除する補足"));
    page.once("dialog",d=>d.dismiss());
    await page.locator("#remove-conclusion").click();
    assert.equal(await page.locator("#memo-conclusion").inputValue(),"学校生活に適した服装を考える");
    assert(await page.locator("#manualBox").isVisible());assert.equal(await page.locator("#manual").inputValue(),conclusionPrompt);
    page.once("dialog",d=>d.accept());
    await page.locator("#remove-conclusion").click();
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    await assertCopyCleared();await page.evaluate(()=>{window.__failCopy=false});
    assert(await page.locator("#addConclusion").isVisible());
    await page.locator("#addConclusion").click();
    assert.equal(await page.locator("#memo-conclusion").inputValue(),"");
    await page.locator("#remove-conclusion").click();
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    await page.locator('input[name="guide"][value="no"]').check();
    assert.equal(await page.locator("#addConclusion").isVisible(),false);
    assert.equal(await page.locator("#memo-conclusion").count(),0);
    assert.equal(await page.locator("#memo-direction").count(),0);
    await page.locator("#memo-free").fill("友人と協力");
    await page.locator('input[name="level"][value="advanced"]').check();
    await page.locator("#phrases").check();await page.locator("#example").check();
    await page.locator('input[name="output"][value="both"]').check();
    p=await capturePrompt();
    assert.match(p,/【答案構成上の重要な指導方針：譲歩パターン】/);
    assert.match(p,/発展では、異なる立場の妥当性や自分の主張の限界・成立条件にも目を向け、譲歩を生かした説得力のある論理展開を積極的に検討し、有効な場合は提案してください/);
    assert.match(p,/何を認め、なぜそれでも自分の主張が成り立つのか/);
    assert.match(p,/譲歩のために主要な理由の説明や設問への対応が手薄にならないようにし/);
    assert.match(p,/【答案構成上の重要な指導方針：冒頭の意見表明】/);
    assert.match(p,/これは誤りの指摘ではなく、語数配分に関する助言として扱ってください/);
    assert.match(p,/この方針は基礎・発展の両方、おすすめフレーズ・英語の解答例にも適用します/);
    assert.match(p,/冒頭の意見表明は上記の指導方針に従い/);
    assert.match(p,/学習モード】発展/);assert.match(p,/おすすめフレーズ：希望あり/);assert(p.includes("テーマや文脈により的確な語彙・熟語・自然な語の組み合わせを選び、表現の幅を広げる。不必要な難語は避ける。"));assert(p.includes("論理を深め、内容に即した的確な語彙・多様な構文で表現力を高める。ただし、不必要な難語・複雑な構文は避け、高校生が学習して再現できる自然な英語にする。"));assert(!p.includes("高校生が自力で使いやすい、平易で汎用性の高い語彙・表現を優先する。"));assert(!p.includes("高校生が自力で再現しやすい平易な語彙・構文を用いる。大学入試の答案として十分な正確さ・明快さ・論理性を保つ。"));
    assert.match(p,/英語の解答例：希望あり/);assert.match(p,/JIS B5/);
    assert.match(p,/Word＋PDF/);assert.match(p,/友人と協力/);
    await page.locator('input[name="timer"][value="off"]').check();
    assert.equal(await page.locator("#timerPanel").isVisible(), false);
    assert.equal(await page.locator("#floatingTimer").isVisible(), false);
    await page.locator('input[name="timer"][value="on"]').check();
    assert.equal(await page.locator(".masthead").evaluate(e => getComputedStyle(e).position), "static");
    assert.equal(await page.locator("#clock").innerText(),"05:00");
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForFunction(()=>document.getElementById("floatingTimer").hidden && !document.querySelector(".control-dock").classList.contains("is-docked"));
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    assert.equal(await page.locator(".timer-guidance summary").innerText(),"（使い方のヒント）");
    await page.locator(".timer-guidance summary").click();
    assert(await page.locator(".timer-guidance .note").isVisible());
    assert.match(await page.locator(".timer-guidance").innerText(), /構想を練るのが苦手な人は、まずは時間制限を設けずに取り組むのがおすすめです。\s*慣れてきたら、タイマーを設定してみましょう。10分→５分→３分と徐々に短くするのが理想です。\s*スマホやキーボードでの入力が苦手なら、設定時間は長めに。/);
    await page.locator(".timer-guidance summary").click();
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    await page.waitForFunction(()=>!document.getElementById("floatingTimer").hidden);
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    const pinnedScroll=await page.evaluate(()=>window.scrollY);
    assert(pinnedScroll>0);
    assert(await page.locator("#floatingStart").isVisible(),name+": compact start before timing");
    const guideBox=await page.locator(".login-guide").boundingBox();
    assert(guideBox&&guideBox.y+guideBox.height<=1,name+": login guide must scroll out of view");
    for(const selector of ["#start","#pause","#reset"]){
      const box=await page.locator(selector).boundingBox();
      assert(box&&box.y>=0&&box.y+box.height<=height, name+": fixed control not visible "+selector);
    }
    await page.locator("#start").click();
    assert.equal(await page.evaluate(()=>window.scrollY),pinnedScroll, name+": start unexpectedly scrolled page");
    assert.equal(await page.locator("#floatingTimer").evaluate(e=>getComputedStyle(e).position),"fixed");
    assert.equal(await page.evaluate(()=>document.getElementById("clock").textContent===document.getElementById("floatingClock").textContent),true);
    assert(await page.locator("#floatingStart").isVisible(),name+": compact pause visible while running");
    assert.equal(await page.locator("#floatingStart").getAttribute("aria-label"),"タイマーを一時停止");
    assert.equal(await page.locator("#floatingStart path").getAttribute("d"),"M4 2H7V14H4Z M9 2H12V14H9Z");
    await page.locator("#pause").click();
    assert(await page.locator("#floatingStart").isVisible(),name+": compact start restored on pause");
    assert.equal(await page.locator("#floatingStart").getAttribute("aria-label"),"タイマーを開始・再開");
    assert.equal(await page.locator("#floatingStart path").getAttribute("d"),"M4 1.5 L14 8 L4 14.5 Z");
    assert.equal(await page.evaluate(()=>window.scrollY),pinnedScroll, name+": pause unexpectedly scrolled page");
    await page.locator("#start").click();
    assert.equal(await page.evaluate(()=>window.scrollY),pinnedScroll, name+": resume unexpectedly scrolled page");
    await page.locator("#pause").click();
    await page.locator("#reset").click();assert.equal(await page.locator("#clock").innerText(),"05:00");
    assert.equal(await page.evaluate(()=>window.scrollY),pinnedScroll, name+": pause/reset unexpectedly scrolled page");
    assert.equal(await page.locator("#floatingClock").textContent(),"05:00");
    if(name==="iphone15pro-portrait"){
      // Emulate an iOS keyboard changing only the visual viewport, not the layout viewport.
      await page.locator("#memo-free").focus();
      const before=await page.evaluate(()=>window.scrollY);
      await page.evaluate(()=>{
        const vv=window.visualViewport;
        const top=Math.max(150,Math.ceil(document.getElementById("clock").getBoundingClientRect().bottom)+12);
        Object.defineProperties(vv,{offsetTop:{configurable:true,value:top},height:{configurable:true,value:250}});
        vv.dispatchEvent(new Event("resize"));
      });
      assert(await page.locator("#floatingTimer").isVisible(),name+": keyboard must not hide the timer");
      assert(await page.locator("#floatingTimer").evaluate(e=>{
        const r=e.getBoundingClientRect(),vv=window.visualViewport;
        return r.top>=vv.offsetTop&&r.bottom<=vv.offsetTop+vv.height;
      }),name+": compact timer must stay in the visible viewport");
      await page.evaluate(()=>{
        const vv=window.visualViewport;
        Object.defineProperty(vv,"offsetTop",{configurable:true,value:vv.offsetTop+20});
        vv.dispatchEvent(new Event("scroll"));
      });
      assert(await page.locator("#floatingTimer").evaluate(e=>e.getBoundingClientRect().top>=window.visualViewport.offsetTop),name+": timer must follow viewport panning");
      assert.equal(await page.evaluate(()=>window.scrollY),before,name+": viewport correction must not scroll the page");
      assert.equal(await page.locator("#floatingClock").textContent(),"05:00");
      assert(await page.locator("#floatingStart").isVisible(),name+": compact start available while typing");
      const memoBefore=await page.locator("#memo-free").inputValue();
      await page.locator("#floatingStart").click();
      assert.equal(await page.locator("#memo-free").evaluate(e=>document.activeElement===e),true,name+": tapping start must preserve input focus");
      assert.equal(await page.evaluate(()=>window.scrollY),before,name+": compact start must not scroll");
      assert(await page.locator("#floatingStart").isVisible());
      assert.equal(await page.locator("#floatingStart").getAttribute("aria-label"),"タイマーを一時停止");
      await page.waitForFunction(()=>document.getElementById("floatingClock").textContent!=="05:00");
      assert.equal(await page.locator("#memo-free").inputValue(),memoBefore);
      await page.locator("#floatingStart").click();
      assert.equal(await page.locator("#memo-free").evaluate(e=>document.activeElement===e),true,name+": tapping pause must preserve input focus");
      assert.equal(await page.evaluate(()=>window.scrollY),before,name+": compact pause must not scroll");
      assert(await page.locator("#floatingStart").isVisible(),name+": compact resume available");
      assert.equal(await page.locator("#floatingStart").getAttribute("aria-label"),"タイマーを開始・再開");
      assert.equal(await page.locator("#start").isEnabled(),true);
      assert.equal(await page.locator("#pause").isEnabled(),false);
      await page.locator("#floatingStart").click();
      assert.equal(await page.locator("#memo-free").evaluate(e=>document.activeElement===e),true);
      assert(await page.locator("#floatingStart").isVisible());
      assert.equal(await page.locator("#floatingStart").getAttribute("aria-label"),"タイマーを一時停止");
      await page.evaluate(()=>document.getElementById("reset").click());
      assert.equal(await page.locator("#floatingStart").getAttribute("aria-label"),"タイマーを開始・再開");
      assert.equal(await page.locator("#floatingClock").textContent(),"05:00");
      await page.evaluate(()=>{
        const vv=window.visualViewport;delete vv.offsetTop;delete vv.height;
        document.activeElement.blur();vv.dispatchEvent(new Event("resize"));
      });
      assert.equal(await page.locator("#floatingTimer").evaluate(e=>e.classList.contains("follow-viewport")),false);
    }
    await page.locator('input[name="timer"][value="off"]').check();
    assert.equal(await page.locator(".control-dock").evaluate(e => getComputedStyle(e).position), "sticky");
    assert.equal(await page.locator("#floatingTimer").isVisible(),false);
    assert.equal(await page.locator("#timerPanel").isVisible(),false);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.locator('input[name="timer"][value="on"]').check();
    await page.evaluate(()=>window.scrollTo(0,0));
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    await page.locator(".timer-guidance summary").click();
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),true);
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),true);
    await page.locator(".timer-guidance summary").click();
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    await page.reload();
    assert(await page.locator('input[name="timer"][value="on"]').isChecked());
    assert.equal(await page.locator("#timerPanel").isVisible(),true);
    assert.equal(await page.locator("#clock").textContent(),String(await page.locator("#minutes").inputValue()).padStart(2,"0")+":00");
    assert(await page.locator(".timer-guidance summary").isVisible());
    assert.equal(await page.locator(".timer-guidance").evaluate(e=>e.open),false);
    assert((await page.evaluate(()=>document.documentElement.scrollWidth))<=width+1);
    assert.equal(errors.length,0,errors.join("; "));
    console.log("Brain dojo "+name+": PASS");
  }finally{await context.close();}
}

async function checkOriginalQuestionOrder(browser) {
  const context=await browser.newContext({viewport:{width:390,height:844}});
  try {
    const page=await context.newPage();
    await page.goto(pathToFileURL(path.resolve(__dirname,"..","brain","index.html")).href);
    await page.locator('input[name="source"][value="original"]').check();
    const groups=await page.evaluate(()=>Object.entries(bank).flatMap(([k,qs])=>[...new Set(qs.map(q=>difficultyOf(k,q)))].map(d=>({k,d,pool:qs.filter(q=>difficultyOf(k,q)===d)}))));
    const select=async g=>{
      await page.locator("#kind").selectOption(g.k);
      if(g.k!=="personal")await page.locator("#difficulty").selectOption(g.d);
    };
    const draw=async()=>{
      await page.locator("#next").click();
      return (await page.locator("#question").innerText()).replace(/^（[^）]+）/,"");
    };
    for(const g of groups){await select(g);g.first=await draw();assert(g.pool.includes(g.first));}
    for(const g of groups){
      await select(g);
      const seen=[g.first];
      while(seen.length<g.pool.length)seen.push(await draw());
      assert.deepEqual([...seen].sort(),[...g.pool].sort(),g.k+":"+g.d);
      const firstNext=await draw();
      assert(g.pool.includes(firstNext));
      if(g.pool.length>1)assert.notEqual(firstNext,seen.at(-1));
    }
  }finally{await context.close();}
}


async function checkTranslationZeroScore(browser, name, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, route => route.abort());
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, "..", "trans", "index.html")).href, { waitUntil: "domcontentloaded" });
    const points = page.locator("#examPoints"), button = page.locator("#zeroScore");
    assert.equal(await page.locator('label[for="examPoints"]').count(), 0);
    assert.equal(await points.getAttribute("aria-label"), "配点");
    assert.equal(await page.getByText("自由に変更できます。０または空欄に設定した場合は、得点を付けずに添削します。", { exact: true }).count(), 0);
    assert.equal(await points.inputValue(), "20");
    assert.equal(await button.innerText(), "０点に設定する");
    assert.equal(await button.getAttribute("type"), "button");
    const hint = page.locator("#scoreHint");
    assert.equal(await hint.innerText(), "※ヒント：０点に設定すると得点なしで添削します");
    assert.equal(await points.getAttribute("aria-describedby"), "scoreHint");
    assert.equal(await hint.evaluate(e => getComputedStyle(e).color), "rgb(204, 0, 0)");
    assert.equal(await hint.evaluate(e => getComputedStyle(e).fontWeight), "700");
    const unit = page.locator(".score-row .score-unit");
    assert.equal(await unit.innerText(), "点満点");
    const p = await points.boundingBox(), u = await unit.boundingBox(), b = await button.boundingBox();
    assert(p && u && b && u.x >= p.x+p.width && b.x >= u.x+u.width && Math.abs((p.y+p.height/2)-(u.y+u.height/2)) <= 2 && Math.abs((p.y+p.height/2)-(b.y+b.height/2)) <= 2 && b.x+b.width <= width, name+" translation points, unit and zero-score shortcut must align on one row");
    await page.locator("#problem").fill("私は昨日図書館へ行った。");
    await page.locator("#answer").fill("I went to the library yesterday.");
    await button.click();
    assert.equal(await points.inputValue(), "0");
    assert.match(await page.evaluate(() => makePrompt()), /配点：0点。点数・減点数値は表示せず/);
    await points.fill("25");
    assert.match(await page.evaluate(() => makePrompt()), /配点：25点。これを満点として/);
    await points.fill("");
    assert.match(await page.evaluate(() => makePrompt()), /配点未入力。点数・減点数値は表示せず/);
    await button.click();
    assert.equal(await points.inputValue(), "0");
    assert.equal(await page.locator("#answer").inputValue(), "I went to the library yesterday.");
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function checkHistory(browser, name, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, route => route.abort());
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(historyTarget, { waitUntil: "domcontentloaded" });
    assert.equal(await page.title(), "更新履歴｜柴田答案ラボ");
    assert.equal(await page.locator("h1").innerText(), "更新履歴");
    assert.equal(await page.locator('meta[name="robots"]').getAttribute("content"), "noindex");
    assert.equal(await page.locator("footer .footer-home-link").getAttribute("href"), "../");
    const entries = await page.locator(".updates li").evaluateAll(nodes => nodes.map(li => {
      const time = li.querySelector("time");
      const description = li.querySelector("p");
      const range = document.createRange(); range.selectNodeContents(time);
      const dateTextBox = range.getBoundingClientRect();
      const timeBox = time?.getBoundingClientRect();
      const descriptionBox = description?.getBoundingClientRect();
      return {
        date: time?.getAttribute("datetime") || "",
        label: time?.textContent.trim() || "",
        description: description?.textContent.trim() || "",
        links: Array.from(li.querySelectorAll("a[href]"), a => a.getAttribute("href")),
        gap: descriptionBox.left - dateTextBox.right,
        overlaps: Boolean(timeBox && descriptionBox && descriptionBox.left < timeBox.right - 1)
      };
    }));
    assert(entries.length > 0, "History must have dated entries");
    assert(entries.some(entry => entry.date === "2026-12-09" && entry.description === "入力内容の自動保存・復元機能を追加"), "Missing autosave history entry");
    assert(entries.some(entry => entry.date === "2026-12-25" && entry.description === "出張所を公開（冬期講習向けコンテンツ）" && entry.links.includes("../outpost/")), "Missing outpost history entry");
    assert(entries.some(entry => entry.date === "2026-11-30" && entry.description === "ブレスト道場を更新（入力方法を刷新）" && entry.links.includes("../brain/")), "Missing 2026-11-30 brainstorm input update");
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/, "History machine date");
      assert.equal(entry.label, entry.date.replace(/-/g, "."));
      assert(entry.description.length > 0, "History entry description missing");
      assert.equal(entry.overlaps, false, name + ": date and description overlap");
      assert(entry.gap >= 12 && entry.gap <= 16, name + ": date-to-description gap " + entry.gap);
      if (i > 0) assert(entries[i - 1].date >= entry.date, "History is not newest first");
      for (const href of entry.links) {
        assert(href.startsWith("../"), "Unexpected history link: " + href);
        assert(fs.existsSync(path.resolve(__dirname, "..", "history", href, "index.html")), "Missing history link target: " + href);
      }
    }
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    assert(scrollWidth <= width + 1, name + ": history horizontal overflow: " + scrollWidth);
    assert.equal(errors.length, 0, name + ": history JS errors: " + errors.join("; "));
    await page.screenshot({ path: path.join(artifacts, "history-" + name + ".png"), fullPage: true });
    console.log("History " + name + ": PASS; entries=" + entries.length);
  } finally {
    await context.close();
  }
}

async function checkAuditHowto(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/, route => route.abort());
  const page = await context.newPage();
  try {
    await page.goto(target, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator(".masthead").evaluate(e => getComputedStyle(e).position), "sticky");
    await page.locator(".tool-howto summary").click();
    assert.equal(await page.locator(".tool-howto").evaluate(e => e.open), true);
    assert.equal(await page.locator(".masthead").evaluate(e => getComputedStyle(e).position), "static");
    await page.locator("#problem").click({ timeout: 4500, trial: true });
    await page.locator("#answer").click({ timeout: 4500, trial: true });
    await page.locator(".tool-howto summary").click();
    assert.equal(await page.locator(".masthead").evaluate(e => getComputedStyle(e).position), "sticky");
    console.log("Howto " + width + "x" + height + ": PASS; inputs clickable");
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    await checkPage(browser, "desktop", 1365, 900);
    await checkPage(browser, "mobile", 390, 844);
    await checkPage(browser, "small-mobile", 320, 700);
    await checkPage(browser, "landscape", 852, 393);
    await checkAuditHowto(browser, 561, 701);
    await checkAuditHowto(browser, 600, 800);
    await checkHome(browser, "desktop", 1365, 900);
    await checkHome(browser, "mobile", 390, 844);
    await checkHome(browser, "small-mobile", 320, 700);
    await require('./draft-browser.cjs').checkDraftPersistence(browser);
    await checkOriginalQuestionOrder(browser);
    await checkDojo(browser, "desktop", 1365, 900);
    await checkDojo(browser, "tablet", 820, 1180);
    await checkDojo(browser, "mobile", 390, 844);
    await checkDojo(browser, "iphone15pro-portrait", 393, 852);
    await checkDojo(browser, "small-mobile", 320, 700);
    await checkTranslationZeroScore(browser, "desktop", 1365, 900);
    await checkTranslationZeroScore(browser, "mobile", 390, 844);
    await checkTranslationZeroScore(browser, "small-mobile", 320, 700);
    await checkTranslationZeroScore(browser, "landscape", 852, 393);
    await checkHistory(browser, "desktop", 1365, 900);
    await checkHistory(browser, "mobile", 390, 844);
    await checkHistory(browser, "small-mobile", 320, 700);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error.stack || String(error));
  process.exitCode = 1;
});
