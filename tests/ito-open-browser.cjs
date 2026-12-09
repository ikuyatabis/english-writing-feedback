"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const target=pathToFileURL(path.resolve(__dirname,"..","ito","index.html")).href;
const artifacts=path.resolve(__dirname,"..","test-artifacts");
fs.mkdirSync(artifacts,{recursive:true});

async function check(browser,name,width,height){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  await context.route(/cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/,route=>route.abort());
  await context.addInitScript(()=>{
    window.__itoEvents=[];
    window.open=()=>{window.__itoEvents.push("open");return null;};
    Object.defineProperty(navigator,"clipboard",{
      configurable:true,
      value:{writeText:async text=>{window.__itoEvents.push("clipboard-start");window.__lastCopied=text;}}
    });
  });
  const page=await context.newPage(),errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const clearDraft=async()=>{page.once("dialog",d=>d.accept());await page.locator("#clearDraft").click();assert.equal(await page.locator("#answer").inputValue(),"");};
  try{
    await page.goto(target,{waitUntil:"domcontentloaded"});
    assert.deepEqual(await page.locator("#qno option").allTextContents(),["選択してください","〔４〕","〔５〕"]);
    const opts=await page.locator("#year option").evaluateAll(nodes=>nodes.map(x=>x.value).filter(Boolean));
    assert.deepEqual(opts,["2026","2025","2024","2023","2022","open2027","open2026","open2025","open2024","open2023"]);
    assert.equal(await page.locator('#year optgroup[label="河合塾 九大入試オープン"]').count(),1);
    const openLabels=await page.locator('#year option[value^="open"]').allTextContents();
    assert.deepEqual(openLabels,[
      "2027年度（26年秋実施）",
      "2026年度（25年秋実施）",
      "2025年度（24年秋実施）",
      "2024年度（23年秋実施）",
      "2023年度（22年秋実施）"
    ]);
    assert.equal(await page.locator("#wc").innerText(),"０ 語");
    const records=await page.evaluate(()=>{
      const keys=Object.keys(OPEN_CASES).sort();
      return keys.map(k=>({key:k,label:label(k),display:displayLabel(k),full:RANGE[k].full,modelCount:DATA.model[k].variants.length,wordsMin:RANGE[k].min}));
    });
    assert.equal(records.length,10);
    for(const r of records){
      assert.match(r.label,/年度入試対策 九大入試オープン 〔[４５]〕（20\d{2}年11月実施）/);
      const year=Number(r.key.slice(4,8)),q=r.key.slice(-1);
      assert.equal(r.display,`${year}年度（${(year-1)%100}年秋実施） 〔${q==="4"?"４":"５"}〕`);
    }
    await page.selectOption("#year","open2025");
    await page.selectOption("#qno","4");
    assert.equal(await page.locator("#step2").isVisible(),true);
    assert.equal(await page.locator("#problemTag").innerText(),"2025年度（24年秋実施） 〔４〕（40点）");
    assert.match(await page.locator("#problem").innerText(),/In the 2022 academic year/);
    assert.match(await page.locator("#problem").innerText(),/〔４〕/);
    assert.match(await page.locator("#problem").innerText(),/問題文（英文原文）/);
    assert.equal(await page.locator("details.passage-box").getAttribute("open"),"");
    assert.doesNotMatch(await page.locator("#problem").innerText(),/語数|文数|減点/);
    assert.equal(await page.locator("#wcHint").count(),0);
    await page.locator("#answer").fill("Students can have different learning opportunities. Some can study online and some can build new relationships in their communities.");
    assert.equal(await page.locator("#wc").innerText(),"19 語");
    assert.equal(await page.locator("#wc").getAttribute("class"),"wc none");
    await page.locator("#gradeBtn").click();
    assert.deepEqual((await page.evaluate(()=>window.__itoEvents)).slice(0,2),["clipboard-start","open"]);
    const copiedPrompt=await page.evaluate(()=>window.__lastCopied);
    assert.match(copiedPrompt,/【採点・添削の品質管理：年度別採点基準を変更しない補助指示】/);
    assert.match(copiedPrompt,/上限適用後の減点合計とC・E・W/);
    assert.match(copiedPrompt,/満点答案でも差し替え用の１文や部分修正だけにせず/);
    assert.equal(await page.locator("#showAnswerBtn").isEnabled(),true);
    await page.locator("#showAnswerBtn").click();
    const headings=await page.locator("#modelAnswers h3").allInnerTexts();
    assert.deepEqual(headings,["解答例①（100 words）","解答例②（100 words）","解答例③（101 words）"]);
    await page.selectOption("#year","open2026");
    assert.match(await page.locator("#changeText").innerText(),/2026年度（25年秋実施） 〔４〕/);
    await page.locator("#changeNo").click();
    const prompt=await page.evaluate(()=>buildPrompt("open2025-4","English sample.",2,"text"));
    assert.match(prompt,/2025年度入試対策 九大入試オープン 〔４〕（2024年11月実施）/);
    assert.match(prompt,/［解答例③］\(101 words\)/);
    assert.match(prompt,/299,048/);
    assert.match(prompt,/Describe in about 100 English words two positive future changes/);
    assert(!prompt.includes("2025年度 前期 〔４〕"));
    await page.screenshot({path:path.join(artifacts,"ito-open-"+name+".png"),fullPage:true});
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#year").inputValue(),"open2025");
    assert.equal(await page.locator("#qno").inputValue(),"4");
    assert.equal(await page.locator("#wc").innerText(),"19 語");
    await clearDraft();
    await page.selectOption("#year","open2024");
    await page.selectOption("#qno","5");
    assert.equal(await page.locator("#problemTag").innerText(),"2024年度（23年秋実施） 〔５〕（30点）");
    assert.match(await page.locator("#problem").innerText(),/The bar graphs below show the monthly precipitation/);
    assert.equal(await page.locator("#problem svg").count(),1);
    assert.match(await page.locator("#problem svg").getAttribute("aria-label"),/all twelve months/);
    assert.doesNotMatch(await page.locator("#problem").innerText(),/語数|文数|減点/);
    await page.locator("#answer").fill(Array.from({length:130},()=> "word").join(" "));
    assert.equal(await page.locator("#wc").getAttribute("class"),"wc none");
    assert.equal(await page.locator("#wc").innerText(),"130 語");
    assert.equal(await page.locator("#wcHint").count(),0);
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#wc").innerText(),"130 語");
    await clearDraft();
    await page.selectOption("#year","2026");
    await page.selectOption("#qno","4");
    assert.match(await page.locator("#problemTag").innerText(),/2026年度 〔４〕（40点）/);
    assert.match(await page.locator("#problem").innerText(),/What are three essential abilities of good teachers/);
    assert.match(await page.locator("#problem").innerText(),/出典：九州大学/);
    assert.doesNotMatch(await page.locator("#problem").innerText(),/語数|文数|減点/);
    await page.locator("#answer").fill(Array.from({length:130},()=> "word").join(" "));
    assert.equal(await page.locator("#wc").getAttribute("class"),"wc none");
    assert.equal(await page.locator("#wc").innerText(),"130 語");
    const original=await page.evaluate(()=>buildPrompt("2026-4","Teachers should listen carefully.",4,"text"));
    assert.match(original,/2026年度 〔４〕/);
    assert.match(original,/What are three essential abilities of good teachers/);
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#wc").innerText(),"130 語");
    await clearDraft();
    await page.selectOption("#year","2026");
    await page.selectOption("#qno","5");
    assert.equal(await page.locator("#problem svg").count(),1);
    assert.match(await page.locator("#problem").innerText(),/Springfield University/);
    assert.doesNotMatch(await page.locator("#problem").innerText(),/語数の減点なし/);

    // Clinic-to-Ito migration: all 20 case prompts keep their own rubrics and new common QA.
    const allPromptChecks=await page.evaluate(()=>{
      return Object.keys(RANGE).sort().map(id=>{
        const output=buildPrompt(id,"A sample answer.",3,"text");
        const photo=buildPhotoPrompt(id);
        return {
          id,full:RANGE[id].full,range:[RANGE[id].min,RANGE[id].max],
          promptHasRubric:output.includes(DATA.rubric[id]),
          promptHasModel:output.includes(DATA.model[id].text),
          hasQuality:output.includes("【採点・添削の品質管理：年度別採点基準を変更しない補助指示】"),
          hasFormula:output.includes("max(0, M－C－E－W)"),
          hasCorrectionSeparation:output.includes("減点対象外の改善提案"),
          hasYearRule:output.includes("問題ごとの採点基準（正本）"),
          hasParagraphGuide:output.includes("【段落の書き方：減点なしの学習上の注意】"),
          oldStatement:output.includes("「設問条件の要約」は")||output.includes("生徒が画面上で確認・修正できるようにしている"),
          unsolicitedSearch:output.includes("公開解答例の検索・紹介が明示的に希望されている場合に限り"),
          photoCorrect:photo.includes("【写真・PDF答案についての最優先指示】")&&photo.includes("【手書き答案の判読不能箇所の確認】"),
          noExternal:output.includes("公開解答例の追加検索は行わず")
        };
      });
    });
    assert.equal(allPromptChecks.length,20);
    for(const entry of allPromptChecks){
      for(const key of ["promptHasRubric","promptHasModel","hasQuality","hasFormula","hasCorrectionSeparation","hasYearRule","hasParagraphGuide","photoCorrect","noExternal"])assert.equal(entry[key],true,entry.id+" "+key);
      assert.equal(entry.oldStatement,false,entry.id+" old statement");
      assert.equal(entry.unsolicitedSearch,false,entry.id+" unwanted public examples");
    }
    for(const [id,min,max] of [["2023-5",null,null],["2022-5",55,85],["2026-5",60,100],["open2024-5",null,null]]){
      const row=allPromptChecks.find(x=>x.id===id);
      assert.deepEqual(row.range,[min,max],id+" grading range must not change");
    }
    for(const fmt of ["screen","word","pdf","both"]){
      await page.locator('input[name="outputFormat"][value="'+fmt+'"]').check();
      const data=await page.evaluate(()=>getExportInstruction());
      if(fmt==="screen")assert.equal(data,"【画面表示のみ：速度優先】進捗表示や作業経過の報告は自主的に行わず，必要な確認を除き，結果を直接画面に示す。Word・PDFファイルは作成しない。");
      else {
        assert.match(data,/【添削結果の出力形式：最優先】/);
        assert.match(data,/JIS B5/);
        assert.doesNotMatch(data,/公開解答例の検索・紹介/);
        assert.match(data,/どの指定形式も生成できなかった場合に限り/);
        if(fmt==="both")assert.match(data,/指定した２形式の一方だけ生成できた場合/);
      }
    }
    await page.locator('input[name="outputFormat"][value="screen"]').check();

    const clipboardRecovery=await page.evaluate(async()=>{
      const original=navigator.clipboard.writeText, originalExec=document.execCommand;
      let attempts=0;
      navigator.clipboard.writeText=async()=>{attempts++;throw Error("copy rejected")};
      document.execCommand=name=>name==="copy";
      try{return {ok:await copyItoPrompt("fallback test"),attempts};}
      finally{navigator.clipboard.writeText=original;document.execCommand=originalExec;}
    });
    assert.deepEqual(clipboardRecovery,{ok:true,attempts:1});
    const shared=await page.evaluate(()=>DATA.common_rubric);
    assert.match(shared,/図表由来の大文字化の誤り：共通原則の限定的な例外/);
    assert.match(shared,/箇所数・語の種類を問わず，まとめて一律−１点/);
    assert.match(shared,/図表に由来しない不適切な大文字化や，その他の大文字・小文字の誤りは，従来の共通原則どおり１箇所につき−１点/);
    assert.match(shared,/前者を合計−１点，後者を箇所ごとに別途減点/);
    assert.match(shared,/図表との関係が確認できない誤りを，図表由来と推測して一律減点に含めない/);
    for(const id of ["2026-5","open2027-5","2022-5","2023-5","2023-4"]){
      const result=await page.evaluate(id=>buildPrompt(id,"student answer.",2,"text"),id);
      assert.match(result,/図表由来の大文字化の誤り：共通原則の限定的な例外/,id);
      assert.match(result,/１箇所につき−１点/,id);
      assert.equal((result.match(/【図表由来の大文字化の誤り：共通原則の限定的な例外】/g)||[]).length,1,id);
    }
    assert.doesNotMatch(await page.evaluate(()=>DATA.rubric["2026-5"]),/図表項目名に由来する大文字・小文字の誤り/);
    assert.doesNotMatch(await page.evaluate(()=>DATA.rubric["open2027-5"]),/【2027年〔５〕固有の補足】/);
    const capAudit=await page.evaluate(()=>buildPrompt("open2027-5","Test.",1,"text"));
    assert.match(capAudit,/上限適用前/);
    assert.match(capAudit,/上限超過で追加減点しない誤りも修正一覧から削除せず/);
    assert.match(capAudit,/問題表現／減点（０点を含む）／理由／修正例/);
    assert.match(capAudit,/辞書の用例が存在するだけで今回の文脈での誤用を自動的に免除しない/);

    for(const [id,full,topic] of [
      ["2022-4",50,"multicultural society"],
      ["2022-5",30,"global UFO sightings"],
      ["2023-4",50,"Virtual reality"],
      ["2023-5",30,"Japanese citizens in millions"]
    ]){
      const [,yr,q]=/^(20\d{2})-([45])$/.exec(id);
      await page.selectOption("#year",yr);
      await page.selectOption("#qno",q);
      assert.equal(await page.locator("#step2").isVisible(),true,id);
      assert.equal(await page.locator("#problemTag").innerText(),yr+"年度 〔"+(q==="4"?"４":"５")+"〕（"+full+"点）",id);
      assert.match(await page.locator("#problem").innerText(),new RegExp(topic,"i"),id);
      assert.equal(await page.locator("#problem svg").count(),q==="5"?1:0,id);
      const info=await page.evaluate(id=>({
        full:RANGE[id].full,wordsMin:RANGE[id].min,wordsMax:RANGE[id].max,
        rubric:DATA.rubric[id],prompt:DATA.problem[id],model:DATA.model[id],grade:buildPrompt(id,"student answer",2,"text")
      }),id);
      assert.equal(info.full,full,id);
      assert.equal(info.model.text.length>200,true,id);
      assert.match(info.grade,/すべての年度〔４〕〔５〕共通/,id);
      assert.match(info.grade,new RegExp(topic,"i"),id);
      assert(info.grade.includes(yr+"年度前期"),id+": year-specific instructions");
      if(id==="2022-5"){
        assert.equal(info.wordsMin,55);
        assert.equal(info.wordsMax,85);
        assert.match(info.rubric,/54語以下−15点/);
        assert.match(info.prompt,/8,736/);
      }
      if(id==="2023-5"){
        assert.equal(info.wordsMin,null);
        assert.equal(info.wordsMax,null);
        assert.match(info.rubric,/３〜４英文/);
        assert.match(info.rubric,/２〜３英文/);
      }
      if(q==="4")assert.equal(info.wordsMin,80);
    }
    await page.selectOption("#year","2023");
    await page.selectOption("#qno","5");
    await page.locator("#answer").fill("A short model answer for test.");
    await page.locator("#gradeBtn").click();
    await page.locator("#showAnswerBtn").click();
    assert.match(await page.locator("#modelAnswers").innerText(),/A\/Bラベル除外/);
    const labelPrompt=await page.evaluate(()=>buildPrompt("2023-5","Answer.",1,"text"));
    assert.match(labelPrompt,/登録解答例の語数は，\(A\)\(B\)のラベルを除いた英文部分のみ/);
    await page.reload({waitUntil:"domcontentloaded"});
    assert.equal(await page.locator("#answer").inputValue(),"A short model answer for test.");
    await clearDraft();
    // Every mock has its original English prompt; data questions have a chart/table.
    for(const id of Object.keys((await page.evaluate(()=>OPEN_QUESTIONS)))){
      const [,yr,q]=/^open(20\d{2})-([45])$/.exec(id);
      await page.selectOption("#year","open"+yr);
      await page.selectOption("#qno",q);
      const excerpt=await page.evaluate(id=>OPEN_QUESTIONS[id].text.split(/\n\n/)[1].slice(0,38),id);
      assert((await page.locator("#problem").textContent()).includes(excerpt),id+": missing original English");
      assert.match(await page.locator("#problem").innerText(),new RegExp("〔"+(q==="4"?"４":"５")+"〕"),id+": question numeral not fullwidth");
      assert(!/当ラボが学習用に再構成|次の設問は/.test(await page.locator("#problem").innerText()),id);
      if(["open2023-5","open2024-5","open2027-5"].includes(id))assert.equal(await page.locator("#problem svg").count(),1,id);
      if(id==="open2026-4")assert.equal(await page.locator("#problem table").count(),1,id);
    }
    await page.locator("#answer").fill("one");
    assert.equal(await page.locator("#wc").innerText(),"１ 語");
    await page.locator("#answer").fill("one two three four five six seven eight nine ten");
    assert.equal(await page.locator("#wc").innerText(),"10 語");
    const scroll=await page.evaluate(()=>document.documentElement.scrollWidth);
    if(scroll>width+1){
      const overflowNodes=await page.evaluate(()=>[...document.querySelectorAll("body *")].map(el=>{
        const r=el.getBoundingClientRect();
        return {tag:el.tagName,cls:String(el.className).slice(0,80),id:el.id,right:Math.round(r.right),width:Math.round(r.width),scroll:el.scrollWidth};
      }).filter(x=>x.right>innerWidth+1).slice(0,15));
      console.error("ITO_OVERFLOW "+name+": "+JSON.stringify(overflowNodes));
    }
    assert(scroll<=width+1,name+": horizontal overflow: "+scroll);
    assert.deepEqual(errors,[],name+": JS errors");
    console.log("Ito Open "+name+": PASS; mocks="+records.length+", models="+records.reduce((n,r)=>n+r.modelCount,0));
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  try{
    await check(browser,"desktop",1365,900);
    await check(browser,"mobile",390,844);
    await check(browser,"small-mobile",320,700);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack||String(e));process.exitCode=1;});
