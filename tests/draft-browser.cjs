"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const http=require("node:http");
const root=path.resolve(__dirname,"..");
async function checkDraftPersistence(browser, viewport={width:820,height:1180}){
  const server=http.createServer((req,res)=>{
    try{
      const url=new URL(req.url,"http://localhost");
      let p=path.resolve(root,"."+decodeURIComponent(url.pathname));
      if(!p.startsWith(root+path.sep)){res.writeHead(403).end();return;}
      if(fs.statSync(p).isDirectory())p=path.join(p,"index.html");
      const type=({".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".png":"image/png",".css":"text/css; charset=utf-8"})[path.extname(p)]||"application/octet-stream";
      res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store"});res.end(fs.readFileSync(p));
    }catch(_){res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  const context=await browser.newContext({viewport});
  await context.route(/fonts\.googleapis\.com|fonts\.gstatic\.com/,r=>r.abort());
  let page=await context.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(String(e)));
  const check=async(name,value)=>page.locator('input[name="'+name+'"][value="'+value+'"]').check();
  const selected=async(name,value)=>assert(await page.locator('input[name="'+name+'"][value="'+value+'"]').isChecked(),name+"="+value);
  const fill=async(id,value)=>page.locator("#"+id).fill(value);
  const val=async(id,value)=>assert.equal(await page.locator("#"+id).inputValue(),value,id);
  const change=async(id,value)=>page.locator("#"+id).selectOption(value);
  const clear=async(accept,top=false)=>{page.once("dialog",d=>accept?d.accept():d.dismiss());await page.locator(top?"#clearDraftTop":"#clearDraft").click();};
  const reload=async()=>{await page.reload();await page.locator("#clearDraft").waitFor();};
  const open=async(name)=>{
    await page.goto(base+"/"+name+"/");await page.locator("#clearDraftTop").waitFor();await page.locator("#clearDraft").waitFor();
    const layout=await page.evaluate(()=>{
      const top=document.querySelector(".lab-draft-top-card"),button=document.getElementById("clearDraftTop");
      const parent=top.parentElement;
      const cards=[...parent.children].filter(e=>e.matches(".controls,.panel"));
      return {first:cards[0]===top,label:button.textContent,weight:getComputedStyle(button).fontWeight,
        count:document.querySelectorAll("#clearDraftTop").length,hints:top.querySelectorAll(".lab-draft-hint").length,align:getComputedStyle(button.parentElement).justifyContent};
    });
    assert.deepEqual(layout,{first:true,label:"入力内容をクリアする",weight:"400",count:1,hints:0,align:"center"},name+" top clear card");
  };
  const checkDraftLayout=async(compact)=>{
    const layout=await page.evaluate(()=>{
      const button=document.getElementById("clearDraft"),hint=button.closest(".lab-draft-actions").querySelector(".lab-draft-hint");
      const style=e=>{const s=getComputedStyle(e);return [s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight]};
      const message=document.getElementById("feedback")||document.getElementById("actionMessage");
      return {button:style(button),hint:style(hint),padding:getComputedStyle(button).paddingBottom,
        disclaimerMargin:document.querySelector('.disclaimer')?getComputedStyle(document.querySelector('.disclaimer')).marginTop:null,
        panelPadding:button.closest('.panel')?getComputedStyle(button.closest('.panel')).paddingBottom:null,
        margin:message&&message.textContent===""?[getComputedStyle(message).marginTop,getComputedStyle(message).marginBottom]:null};
    });
    assert.deepEqual(layout.button.filter((_,i)=>i!==2),layout.hint.filter((_,i)=>i!==2),"Clear button and save hint typography except weight");
    assert.equal(layout.button[2],"700","Bold clear button");
    assert.equal(layout.padding,compact?"4px":"8px","Clear button padding");
    if(!compact)assert.equal(layout.disclaimerMargin,"24px","Reduced space below clear row");
    if(compact)assert.equal(layout.panelPadding,"14px","Compact panel bottom padding");
    if(compact&&layout.margin)assert.deepEqual(layout.margin,["0px","0px"],"No blank feedback margin");
  };
  try{
    const cases=[
      {id:"misc",values:{problem:"設問 A",answer:"My answer A."},prepare:async()=>{await check("wordmode","range");await fill("minWords","71");await fill("maxWords","99");},verify:async()=>{await selected("wordmode","range");await val("minWords","71");await val("maxWords","99");}},
      {id:"trans",values:{problem:"和文 B",answer:"My answer B."},prepare:async()=>{await page.locator("#zeroScore").click();},verify:async()=>val("examPoints","0")},
      {id:"sum",values:{problem:"原文 C",answer:"My summary C."},prepare:async()=>{await check("kind","en");await page.locator("#paraphrase").check();await check("wordmode","within");await fill("withinWords","57");},verify:async()=>{await selected("kind","en");assert(await page.locator("#paraphrase").isChecked());await selected("wordmode","within");await val("withinWords","57");}},
      {id:"eiken",values:{source:"Original passage D",instructions:"60 words",answer:"My summary D."},prepare:async()=>{await check("grade","g2");await check("kind","summary");},verify:async()=>{await selected("grade","g2");await selected("kind","summary");}},
      {id:"ito",values:{answer:"My answer E."},prepare:async()=>{await change("year","2026");await change("qno","4");},verify:async()=>{await val("year","2026");await val("qno","4");}},
      {id:"buncan",values:{answerInput:"made new desires possible"},prepare:async()=>{await change("yearSelect","2017");await change("facultySelect","文化構想");},verify:async()=>{await val("yearSelect","2017");await val("facultySelect","文化構想");}},
      {id:"mita",values:{essayInput:"My answer G."},prepare:async()=>change("problemSelect","2026-A"),verify:async()=>val("problemSelect","2026-A")}
    ];
    for(const c of cases){
      await open(c.id);await c.prepare();await checkDraftLayout(!["ito","buncan","mita"].includes(c.id));await check("outputFormat","both");
      for(const [id,v] of Object.entries(c.values))await fill(id,v);
      await reload();await c.verify();await selected("outputFormat","both");
      for(const [id,v] of Object.entries(c.values))await val(id,v);
      await clear(false,true);for(const [id,v] of Object.entries(c.values))await val(id,v);
      await clear(true,true);await reload();await c.verify();await selected("outputFormat","both");
      for(const id of Object.keys(c.values))await val(id,"");
      for(const [id,v] of Object.entries(c.values))await fill(id,v);
      await clear(true);await reload();await c.verify();await selected("outputFormat","both");
      for(const id of Object.keys(c.values))await val(id,"");
      console.log("Draft "+c.id+": PASS (reload, cancel clear, clear, settings)");
    }
    await open("brain");await checkDraftLayout(true);await check("problemMode","text");await check("memoMode","text");
    await fill("ownText","Original question H");await fill("memo-free","Free memo H");
    await check("guide","yes");await fill("memo-stance","Yes H");await fill("memo-r1","Reason H");
    await page.locator("#add").click();await fill("memo-r2","Second H");
    await page.locator("#addConclusion").click();await fill("memo-conclusion","Conclusion H");
    await check("output","both");await check("timer","on");await fill("minutes","3");
    await page.locator("#minutes").blur();await page.locator("#start").click();
    await reload();await val("ownText","Original question H");await val("memo-stance","Yes H");await val("memo-r1","Reason H");await val("memo-r2","Second H");await val("memo-conclusion","Conclusion H");await selected("timer","on");await val("minutes","3");assert.equal(await page.locator("#clock").textContent(),"03:00");await selected("output","both");
    await check("guide","no");await val("memo-free","Free memo H");
    await check("source","original");await page.locator("#next").click();
    const question=await page.locator("#question").textContent();assert(question);
    await fill("memo-free","Original memo H");
    await reload();assert.equal(await page.locator("#question").textContent(),question);await val("memo-free","Original memo H");
    // Same-origin tab close/reopen, not merely reload.
    await page.close();page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));
    await open("brain");assert.equal(await page.locator("#question").textContent(),question);await val("memo-free","Original memo H");
    await clear(false,true);await val("memo-free","Original memo H");
    await clear(true,true);await reload();await val("memo-free","");
    await check("source","own");await val("ownText","");await val("memo-free","");
    await check("guide","yes");await val("memo-r1","");await val("memo-r2","");await val("memo-conclusion","");
    await selected("output","both");await selected("timer","on");await val("minutes","3");
    console.log("Draft brain: PASS (guided/free drafts, original question, timer settings, reopen, clear)");
    // A legacy Waseda draft is migrated rather than silently lost.
    await page.evaluate(()=>{localStorage.removeItem("shibata-lab:draft:v1:buncan");localStorage.setItem("waseda-summary-dojo-draft",JSON.stringify({id:"2017_文化構想",answer:"legacy answer"}));});
    await open("buncan");await val("answerInput","legacy answer");await val("yearSelect","2017");assert.equal(await page.evaluate(()=>localStorage.getItem("waseda-summary-dojo-draft")),null);
    await clear(true);await reload();await val("answerInput","");
    // Stale tabs must not bring back cleared or changed data.
    await open("trans");await fill("answer","old draft");
    const other=await context.newPage();await other.goto(base+"/trans/");
    await other.locator("#answer").fill("new draft");
    await other.locator("#clearDraft").waitFor();
    await fill("answer","stale edit");
    assert.equal(await other.evaluate(()=>JSON.parse(localStorage.getItem("shibata-lab:draft:v1:trans")).fields.values.answer),"new draft");
    other.once("dialog",d=>d.accept());await other.locator("#clearDraft").click();
    await page.close();page=await context.newPage();page.on("pageerror",e=>errors.push(String(e)));await open("trans");await val("answer","");
    await other.close();
    assert.deepEqual(errors,[]);
    console.log("Draft legacy migration and cross-tab protection: PASS");
  }finally{await context.close();await new Promise(resolve=>server.close(resolve));}
}
module.exports={checkDraftPersistence};
