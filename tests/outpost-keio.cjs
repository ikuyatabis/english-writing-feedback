const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').resolve(__dirname,'../outpost/keio/02/index.html'),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
for(const [,attrs,body] of scripts) {
 if(attrs.includes('application/json')) JSON.parse(body);
 else new vm.Script(body);
}
console.log('PASS all embedded scripts and JSON parse');
const data=JSON.parse(scripts.find(m=>m[1].includes('kb-data'))[2]);
const core=JSON.parse(scripts.find(m=>m[1].includes('kb-core'))[2]);
const src=scripts.at(-1)[2];
const extract=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const context=vm.createContext({
 DATA:data,CORE_RULES:core,document:{querySelector:()=>({value:context.outputMode})},navigator:{clipboard:{writeText:async p=>context.copied=p}},
 window:{isSecureContext:true,open:(u)=>context.opened=u},showHandoffToast:()=>{},showHandoffBox:()=>{},console
});
const testCode=[
 extract('const CHATGPT_OUTPUT_OVERRIDE =','function showHandoffToast'),
 extract('function getExportInstruction()','// ---------- sample capability ----------'),
 extract('function getProblem(year','function escapeHtml'),
 extract('function countWords(text)','document.getElementById(\'essayInput\').addEventListener'),
 extract('function buildPhotoPrompt(problem)','function statusLabel(status)'),
 'globalThis.problem=getProblem("winter2026","A"); globalThis.promptBuilder=buildPrompt; globalThis.photoBuilder=buildPhotoPrompt; globalThis.handoff=handoffToChatGPT; globalThis.wordCount=countWords;'
].join('\n');
vm.runInContext(testCode,context);
assert.match(context.problem.question,/問題文非掲載/);
assert.equal(Object.keys(context.problem.passages).length,0);
assert.equal(context.problem.notes.length,0);
const essay='I support UTA because tests can identify problems. However, Sloan argues that tests reduce creative thinking.';
const wc=context.wordCount(essay);assert.equal(wc,16);
(async()=>{
 for(const mode of ['screen','word','pdf','both']){
  context.outputMode=mode;
  await context.handoff(context.promptBuilder(context.problem,essay,false,null,null));
  const p=context.copied;
  for(const t of ['討論本文・設問・注意事項の提示または確認を求める', '問題文を推測・再現したり検索したりしない', '教育の目的','決定する権限','直接引用時に引用符','点数化','８項目','## 八　書き直すときのポイント','語数: 16語',essay]) assert.ok(p.includes(t),'missing '+t);
  assert.ok(!p.includes('2018年度')&&!p.includes('本文Ⅳ未収録')&&!p.includes('Vapeint (2014)'));
  assert.ok(mode==='screen'?p.includes('画面表示のみ：速度優先'):p.includes('Word書式：共通仕様'));
  assert.equal(context.opened,'https://chatgpt.com/');
  console.log('PASS built prompt + handoff for '+mode);
 }
 await context.handoff(context.photoBuilder(context.problem),true);
 assert.ok(context.copied.includes('写真・PDF答案についての最優先指示'));
 assert.ok(context.copied.includes('答案の写真またはPDFを添付してください'));
 assert.ok(context.copied.includes('語数を数え直してください'));
 console.log('PASS handwritten prompt + handoff');
 const p=context.promptBuilder(context.problem,'revised',true,'original','prior feedback');
 assert.ok(p.includes('改善された点')&&p.includes('まだ残っている問題')&&p.includes('original')&&p.includes('prior feedback'));
 assert.ok(html.includes('id:"mita-winter-2026-lesson2"')&&!html.includes('id:"mita",anchor'));
 assert.ok(html.includes('sel.dispatchEvent(new Event("change"));'));
 assert.equal(Object.keys(data).length,1);
 console.log('PASS resubmission, fixed problem and isolated draft key');
})().catch(e=>{console.error(e);process.exit(1)})
