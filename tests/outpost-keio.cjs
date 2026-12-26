const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const base=path.resolve(__dirname,'../outpost');
const html=fs.readFileSync(path.join(base,'keio/02/index.html'),'utf8');
const scripts=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
for(const [,attrs,body] of scripts) {
 if(attrs.includes('application/json')) JSON.parse(body);
 else new vm.Script(body);
}
console.log('PASS all embedded scripts and JSON parse');
const data=JSON.parse(scripts.find(m=>m[1].includes('kb-data'))[2]);
assert.equal(Object.keys(data).length,1);
assert.match(data.winter2026.qA,/問題文非掲載/);
assert.equal(data.winter2026.notes.length,0);
const lesson=JSON.parse(scripts.find(m=>m[1].includes('lesson-data'))[2]);
const promptScript=scripts.find(m=>m[2].includes('window.OutpostKeioPrompt'));
assert.ok(promptScript,'current Keio prompt builder missing');
const ui=fs.readFileSync(path.join(base,'shared/lesson-ui.js'),'utf8');
const core=require(path.join(base,'shared/feedback-core.js'));
const nodes={};
function node(id,extra={}){
 const events={};
 return nodes[id]={id,value:'',checked:false,hidden:false,style:{},textContent:'',className:'',
  addEventListener(type,fn){(events[type]??=[]).push(fn);},
  async fire(type){for(const fn of events[type]||[])await fn({type,target:this});},...extra};
}
for(const id of ['lesson-data','kb-data','kb-core','wordCount','answerFile','textAnswers','photoGuide','go','feedback','manualBox','manual','answer'])node(id);
for(const id of ['lesson-data','kb-data','kb-core'])nodes[id].textContent=scripts.find(m=>m[1].includes('id="'+id+'"'))[2];
let mode='screen',copied='',opened='',mounted='';
const document={getElementById:id=>nodes[id]||null,querySelector:()=>({value:mode})};
const window={isSecureContext:true,open:url=>{opened=url;return {};}};
const ctx=vm.createContext({document,window,OutpostCore:core,LabDraft:{mount:o=>mounted=o.id},navigator:{clipboard:{writeText:async p=>{copied=p;}}}});
vm.runInContext(promptScript[2],ctx);
vm.runInContext(ui,ctx);
assert.equal(lesson.id,'keio-2');
assert.equal(mounted,'outpost-2026-winter-keio-2');
const essay='I support UTA because tests can identify problems. However, Sloan argues that tests reduce creative thinking.';
(async()=>{
 await nodes.go.fire('click');
 assert.equal(opened,'');
 assert.match(nodes.feedback.textContent,/答案を入力/);
 nodes.answer.value=essay;
 await nodes.textAnswers.fire('input');
 assert.equal(nodes.wordCount.textContent,'16語');
 for(const selected of ['screen','word','pdf','both']){
  mode=selected;
  for(const photo of [false,true]){
   nodes.answerFile.checked=photo;
   await nodes.answerFile.fire('change');
   await nodes.go.fire('click');
   const p=copied;
   for(const t of ['討論本文・設問・注意事項の提示または確認を求める','問題文を推測・再現したり検索したりしない','教育の目的','決定する権限','直接引用時に引用符','点数化','８項目','## 八　書き直すときのポイント','改善された点','まだ残っている問題'])assert.ok(p.includes(t),'missing '+t);
   assert.ok(!p.includes('2018年度')&&!p.includes('本文Ⅳ未収録')&&!p.includes('Vapeint (2014)'));
   assert.ok(mode==='screen'?p.includes('画面表示のみ：速度優先'):p.includes('Word書式：共通仕様'));
   for(const t of ['【ファイル名・文字化け防止：共通規定】','_YYYYMMDD_HHMM','日本時間（JST）','日本語・全角文字・空白・%をファイル名に含めない','拡張子のみを変える'])assert.equal(p.includes(t),mode!=='screen',t);
   assert.equal(opened,'https://chatgpt.com/');
   if(photo){
    assert.ok(p.includes('写真・PDF答案についての最優先指示'));
    assert.ok(p.includes('答案の写真またはPDFを添付してください'));
    assert.ok(p.includes('語数を数え直してください'));
    assert.ok(!p.includes(essay));
   }else{assert.ok(p.includes(essay));assert.ok(p.includes('語数: 16語'));}
   console.log('PASS built prompt + handoff for '+mode+' '+(photo?'photo':'text'));
  }
 }
 console.log('PASS fixed problem, resubmission guidance and isolated draft key');
})().catch(e=>{console.error(e);process.exit(1)});
