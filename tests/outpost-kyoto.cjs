const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'../outpost');
const core=require(path.join(base,'shared/feedback-core.js'));
const ui=fs.readFileSync(path.join(base,'shared/lesson-ui.js'),'utf8');
const storageCode=fs.readFileSync(path.join(base,'shared/draft-storage.js'),'utf8');
const entry=fs.readFileSync(path.join(base,'index.html'),'utf8');
const modes=['screen','word','pdf','both'];
const answer='My test answer is not a reference model.';
let total=0;
function pass(message){total++;console.log('PASS '+message);}
const lessons=[];
for(let i=1;i<=5;i++){
 const html=fs.readFileSync(path.join(base,'kyoto',String(i).padStart(2,'0'),'index.html'),'utf8');
 const d=JSON.parse(html.match(/<script id="lesson-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 lessons.push(d);
 assert.equal(d.id,'kyoto-'+i);
 assert.ok(!('model' in d));
 assert.ok(entry.includes('href="./kyoto/'+String(i).padStart(2,'0')+'/"'));
 const arr=d.kind==='task'?['Would you join us?','I have to work.','How long will it take?','']:answer;
 assert.throws(()=>core.buildPrompt(d,{answer:d.kind==='task'?['','','','']:''}),/答案を入力/);
 for(const mode of modes){
  for(const photo of [false,true]){
   const p=core.buildPrompt(d,{mode,photo,answer:arr});
   assert.ok(!('question' in d));assert.ok(p.includes('問題文の提示または確認を求める'));assert.ok(p.includes('問題文を推測・再現したり検索したりしない'));assert.ok(p.includes('公開解答例は検索せず'));
   assert.ok(p.includes('同じ会話で書き直した答案'));
   assert.ok(mode==='screen'?p.includes('Word・PDFファイルは作成しない'):p.includes('JIS B5（182×257mm）縦'));
   assert.equal(p.includes('【ファイル名・文字化け防止：共通規定】'),mode!=='screen');
   assert.equal(p.includes('_YYYYMMDD_HHMM'),mode!=='screen');
   if(mode==='pdf'||mode==='both')assert.ok(p.includes('PDF書式：Wordから変換'));
   if(photo){assert.ok(p.includes('添付されていなければ添削を保留'));assert.ok(!p.includes(d.kind==='task'?arr[0]:answer));}
   else {assert.ok(p.includes(d.kind==='task'?arr[0]:answer));}
   if(d.kind==='translation'){assert.ok(p.includes('満点：20点'));assert.equal(d.segments.length,[6,7,0,6,0][i-1]);}
   if(d.kind==='opinion'){assert.ok(p.includes('90〜110語は減点なし'));assert.ok(p.includes('89語以下または111語以上'));assert.ok(p.includes('理由を独立して二つ'));}
   if(d.kind==='task'){assert.ok(p.includes('語数指定なし，W=0'));assert.ok(p.includes('1か所の誤答だけで－20点を機械的に科さない'));if(!photo)assert.ok(p.includes('"4":""'));}
   pass('Kyoto '+i+' '+mode+' '+(photo?'photo':'text'));
  }
 }
}
const specialLessons=[];
for(let i=1;i<=5;i++){
 const html=fs.readFileSync(path.join(base,'special',String(i).padStart(2,'0'),'index.html'),'utf8');
 const d=JSON.parse(html.match(/<script id="lesson-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
 specialLessons.push(d);
 assert.equal(d.id,'special-'+i);
 assert.equal(d.segments.length,3);
 const scoring=d.manualScoring;
 const expected=[[[12,9,6,3,0],[6,4,3,2,0],[7,5,4,2,0]],[[6,4,3,1,0],[7,5,4,2,0],[7,5,4,2,0]],[[9,6,4,2,0],[8,6,4,2,0],[8,6,4,2,0]],[[4,3,2,1,0],[8,6,4,2,0],[8,6,4,2,0]],[[8,6,4,2,0],[6,4,3,1,0],[6,4,3,1,0]]][i-1];
 assert.equal(scoring.max,20);
 assert.equal(scoring.originalMax,i===1||i===3?25:20);
 assert.deepEqual(scoring.parts.map(p=>p.grades),expected);
 assert.deepEqual(scoring.parts.map(p=>p.label),i===1||i===5?['第１文','第２文（A）','第２文（B）']:['第１文','第２文','第３文']);
 assert.equal(scoring.excludeZeroMinor,i===1||i===3);
 assert.match(html,/参考配点：20点満点（出典教材の採点基準に準拠）/);
 assert.ok(!('question' in d)&&!('model' in d));
 assert.ok(entry.includes('href="./special/'+String(i).padStart(2,'0')+'/"'));
 assert.throws(()=>core.buildPrompt(d,{answer:''}),/答案を入力/);
 for(const mode of modes)for(const photo of [false,true]){
   const p=core.buildPrompt(d,{mode,photo,answer});
   assert.ok(p.includes('冬期講習／特別選抜英語 第'+i+'講 和文英訳（補充問題）'));
   assert.ok(p.includes('和文英訳補充問題プリント')&&p.includes('満点：20点'));
   assert.ok(p.includes('問題文を推測・再現したり検索したりしない'));
   assert.ok(p.includes('「避ける」は原則として減点なし'));
   assert.ok(p.includes('区分別段階評価（加点法）'));
   assert.ok(p.includes('0件＝0点，1〜2件＝1点，3〜5件＝2点，6件以上＝3点'));
   assert.ok(p.includes('マニュアルの［△］')&&p.includes('それ自体で評価を下げず'));
   assert.ok(p.includes(scoring.source));
   assert.ok(!p.includes('満点：20点（当ラボの和文英訳の既定配点）')&&!p.includes('満点から減点し'));
   for(const row of scoring.parts){
     assert.ok(p.includes(row.label+'：'+row.grades.join('／')+'点'));
     const normalized=row.grades.map(n=>Math.round(n*20/scoring.originalMax*10)/10);
     assert.ok(p.includes(row.label+'：'+normalized.join('／')+'点'));
   }
   assert.equal(p.includes('換算後一括減点は0／0.8／1.6／2.4点'),scoring.originalMax===25);
   assert.equal(p.includes('区分評価が0点の箇所の軽微なミスは集計・減点対象外'),scoring.excludeZeroMinor);
   assert.ok(p.includes('模範解答全文を再現・転載しない'));
   if(i===4)assert.ok(p.includes('because 等の接続表現を必須としない'));
   if(i===5)assert.ok(p.includes('seem の省略も認める'));
   assert.ok(p.includes('原文に忠実な合理的別解'));
   assert.equal(p.includes(answer),!photo);
   assert.equal(p.includes('_YYYYMMDD_HHMM'),mode!=='screen');
   for(const [label,criterion] of d.segments){assert.ok(p.includes(label)&&p.includes(criterion));}
   if(i===3)assert.ok(p.includes('your friends は最新版で『避ける』扱い'));
   pass('Special '+i+' '+mode+' '+(photo?'photo':'text'));
 }
}
assert.equal(core.countWords('  I  can\nwrite.  '),3);
for(const n of [89,90,100,110,111]){const a=Array(n).fill('word').join(' ');assert.equal(core.countWords(a),n);assert.ok(core.buildPrompt(lessons[2],{answer:a}).includes('入力時の機械計数：'+n+'語'));}
pass('word-count boundaries 89/90/100/110/111');
assert.throws(()=>core.buildPrompt(lessons[0],{answer,mode:'invalid'}));
pass('reject invalid output mode');
// DOM mock for the actual UI script; no browser or external transfer.
function mock(lesson,options={}){
 const elements={};
 const docEvents={};
 let copied='',opened='',mounted='';
 function node(id,extra={}){
  const events={};
  const n={id,value:'',checked:false,hidden:false,style:{},textContent:'',className:'',
   addEventListener(type,fn){(events[type]??=[]).push(fn);},
   async fire(type){for(const fn of events[type]||[])await fn({type,target:n});},
   focus(){},select(){},remove(){},...extra};
  elements[id]=n;return n;
 }
 for(const id of ['lesson-data','wordCount','answerFile','textAnswers','photoGuide','go','feedback','manualBox','manual'])node(id);
 elements['lesson-data'].textContent=JSON.stringify(lesson);
 if(lesson.kind==='task')for(let i=1;i<=4;i++)node('answer'+i);
 else node('answer');
 const document={getElementById:id=>elements[id]||null,querySelector:()=>({value:options.mode||'screen'}),createElement:()=>node('temp'),body:{appendChild(){}},execCommand:()=>false,addEventListener:(e,f)=>docEvents[e]=f};
 const window={isSecureContext:true,open:url=>{opened=url;return options.popupBlocked?null:{}}};
 const context={document,window,OutpostCore:core,LabDraft:{mount:o=>mounted=o.id},navigator:{clipboard:{writeText:async p=>{if(options.copyBlocked)throw Error('blocked');copied=p;}}}};
 vm.runInNewContext(ui,context);
 return {elements,get copied(){return copied;},get opened(){return opened;},get mounted(){return mounted;}};
}
(async()=>{
 for(const d of [...lessons,...specialLessons]){
  const m=mock(d);const el=m.elements;
  assert.equal(m.mounted,'outpost-2026-winter-'+d.id);
  await el.go.fire('click');assert.equal(m.opened,'');assert.match(el.feedback.textContent,/答案を入力/);
  if(d.kind==='task')el.answer1.value='Test answer.';else el.answer.value='Test answer.';
  await el.textAnswers.fire('input');
  if(d.kind==='opinion')assert.equal(el.wordCount.textContent,'2語');
  await el.go.fire('click');assert.equal(m.opened,'https://chatgpt.com/');assert.ok(m.copied.includes('Test answer.'));
  el.answerFile.checked=true;await el.answerFile.fire('change');
  assert.equal(el.textAnswers.hidden,true);assert.equal(el.photoGuide.hidden,false);
  await el.go.fire('click');assert.ok(!m.copied.includes('Test answer.'));assert.match(el.feedback.textContent,/添付/);
  el.answerFile.checked=false;await el.answerFile.fire('change');assert.equal(el.textAnswers.hidden,false);
  pass(d.id+' UI mock: empty validation, text, photo, retained draft, clipboard, popup');
 }
 const fail=mock(lessons[0],{copyBlocked:true,popupBlocked:true});fail.elements.answer.value=answer;await fail.elements.go.fire('click');
 assert.equal(fail.elements.manualBox.style.display,'block');
 assert.match(fail.elements.feedback.textContent,/自動コピーできません/);
 assert.match(fail.elements.feedback.textContent,/新しいタブが開かなかった/);
 assert.ok(fail.elements.manual.value.includes(answer));
 pass('clipboard and popup failure manual fallback');
 // Execute the unchanged current draft storage code against a minimal in-memory DOM/storage.
 const map=new Map([['shibata-lab:draft:v1:misc','EXISTING'],['shibata-lab:draft:v1:trans','EXISTING'],['shibata-lab:draft:v1:mita','EXISTING']]);
 function mountDraft(id){
  const events={},created=[],handlers={};
  function el(tag,attrs={}){
   const e={tagName:tag.toUpperCase(),type:'',id:'',value:'',checked:false,readOnly:false,style:{},hidden:false,classList:{contains:()=>false},children:[],...attrs,
    setAttribute(){},append(...children){this.children.push(...children);},closest(){return null;},insertAdjacentElement(){},addEventListener(t,f){(handlers[this.id+':'+t]??=[]).push(f);},dispatchEvent(){},remove(){}};
   created.push(e);return e;
  }
  const field=el('textarea',{id:'answer',type:'textarea'});
  const radio=el('input',{type:'radio',name:'outputFormat',value:'screen',checked:true});
  const anchor=el('button',{id:'go'});
  const document={querySelectorAll:()=>[field,radio],querySelector:s=>s==='#go'?anchor:null,createElement:t=>el(t),addEventListener:(t,f)=>events[t]=f};
  const localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  const window={localStorage,addEventListener(){},confirm:()=>true,scrollTo(){},location:{reload(){}}};
  vm.runInNewContext(storageCode,{document,window,Event:class{}});
  window.LabDraft.mount({id,anchor:'#go'});
  return {field,save:()=>events.input(),clear:()=>handlers['clearDraft:click'][0]()};
 }
 const a=mountDraft('outpost-2026-winter-kyoto-1');a.field.value='A';a.save();
 const b=mountDraft('outpost-2026-winter-kyoto-2');b.field.value='B';b.save();
 const a2=mountDraft('outpost-2026-winter-kyoto-1');assert.equal(a2.field.value,'A');a2.clear();
 assert.equal(map.get('shibata-lab:draft:v1:outpost-2026-winter-kyoto-1'),undefined);
 assert.ok(map.get('shibata-lab:draft:v1:outpost-2026-winter-kyoto-2').includes('B'));
 for(const id of ['misc','trans','mita'])assert.equal(map.get('shibata-lab:draft:v1:'+id),'EXISTING');
 pass('actual draft code: save, restore, clear, existing-content isolation');
 console.log('TOTAL '+total+' checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
