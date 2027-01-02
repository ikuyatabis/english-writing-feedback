const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const base = path.resolve(__dirname, '..');
const HOST = 'https://test.invalid';
const PASSWORD = 'local-test-password-not-a-real-secret';
const lessons = ['kyoto/01','kyoto/02','kyoto/03','kyoto/04','kyoto/05','keio/02','special/01','special/02','special/03','special/04','special/05'];
const files = lessons.map(id=>'/outpost/'+id+'/index.html');
const readLesson = file=>fs.readFileSync(path.join(base,file.slice(1)),'utf8');
const load = import(pathToFileURL(path.join(base, 'functions/_middleware.js')).href);

test('GitHub Pages is the source: every menu links to a complete local lesson', () => {
  const root=fs.readFileSync(path.join(base,'index.html'),'utf8');
  assert.deepEqual([...root.matchAll(/class="card [^"]+" href="\.\/([^/]+)\//g)].map(m=>m[1]),
    ['brain','misc','ito','trans','sum','eiken','buncan','mita','outpost']);
  const menu=fs.readFileSync(path.join(base,'outpost/index.html'),'utf8');
  for (const id of lessons) {
    assert(menu.includes('href="./'+id+'/"'));
    const html=readLesson('/outpost/'+id+'/index.html');
    assert.match(html, /<meta[^>]+name="robots"[^>]+noindex/);
    assert.match(html, /href="\.\.\/\.\.\/index\.html"/);
    assert.doesNotMatch(html, /english-writing-feedback\.pages\.dev|ikuyatabis\.github\.io|__lab\/login|OUTPOST_LESSONS|LAB_ACCESS_PASSWORD|アクセス制限のある柴田答案ラボ/);
    const match=html.match(id.startsWith("keio/")?/<script id="kb-data" type="application\/json">([\s\S]*?)<\/script>/:/<script id="lesson-data" type="application\/json">([\s\S]*?)<\/script>/);
    assert.ok(match, id+' must contain lesson-specific criteria');
    const data=JSON.parse(match[1]);
    if(id.startsWith('kyoto/')){
      assert.equal(data.id,'kyoto-'+Number(id.slice(-2)));
      assert.equal(Object.hasOwn(data,"question"),false);
      assert.match(html, /<h2>問題<\/h2>/);
      const excerpt=html.match(/<p class="question-text">([^<]+)<\/p>/);
      assert.ok(excerpt&&excerpt[1].endsWith("…")&&excerpt[1].length<=40,id+" must expose only a short opening extract");
      assert.ok(data.segments?.length||data.conditions?.length);
      assert.equal(data.kind,id==='kyoto/03'?'opinion':id==='kyoto/05'?'task':'translation');
    } else if(id.startsWith('special/')){
      assert.equal(data.id,'special-'+Number(id.slice(-2)));
      assert.equal(data.course,'特別選抜英語');
      assert.equal(data.kind,'translation');
      assert.equal(data.segments.length,3);
      assert.equal(data.manualScoring.max,20);
      assert.equal(data.manualScoring.parts.length,3);
      assert.ok(data.manualScoring.parts.every(p=>Number.isInteger(p.max)&&p.max>=1&&!('grades' in p)));
      assert.equal(data.manualScoring.parts.reduce((sum,p)=>sum+p.max,0),20);
      assert.ok(!Object.hasOwn(data,'model'));
      assert.equal(Object.hasOwn(data,"question"),false);
      assert.match(html, /<h2>問題<\/h2>/);
      const excerpt=html.match(/<p class="question-text">([^<]+)<\/p>/);
      assert.ok(excerpt&&excerpt[1].endsWith("…")&&excerpt[1].length<=40);
      assert.match(html,/和文英訳補充問題プリントで確認し/);
    } else {
      assert.deepEqual(Object.keys(data),['winter2026']);
      assert.deepEqual(data.winter2026.passages,{});
      assert.deepEqual(data.winter2026.notes,[]);
      assert.match(data.winter2026.qA,/問題文非掲載/);
      assert.match(html, /<h2>問題<\/h2>[\s\S]*?<p class="question-text">⑸ [^<]{1,40}…<\/p>/);
      assert.match(html,/id="answer"/);
    }
    assert.match(html,/ChatGPTを開く/);
    assert.match(html,/(?:講習テキスト|和文英訳補充問題プリント)で確認し/);
  }
  assert(menu.includes('href="../index.html"'));
});
function setup() {
  const served=[];
  const call=async (url,init={})=>{
    const {onRequest}=await load;
    return onRequest({request:new Request(HOST+url,init),env:{LAB_ACCESS_PASSWORD:PASSWORD},
      async next(){served.push(url);return new Response(files.includes(url)?readLesson(url):'static asset',
        {headers:{'content-type':'text/html; charset=utf-8'}});}});
  };
  return {call,served};
}
async function login(call){
  const r=await call('/__lab/login',{method:'POST',
    headers:{'content-type':'application/x-www-form-urlencoded','origin':HOST},
    body:new URLSearchParams({password:PASSWORD,next:'/outpost/'})});
  assert.equal(r.status,303);
  assert.equal(r.headers.get('location'),'/outpost/');
  return {Cookie:r.headers.get('set-cookie').split(';')[0]};
}
test('clone keeps its pre-existing login; it serves the same static HTML without a dedicated binding',async()=>{
  const {call,served}=setup();
  const urls=['/','/brain/','/misc/','/ito/','/trans/','/sum/','/eiken/','/buncan/','/mita/','/outpost/',...files,'/outpost/shared/feedback-core.js'];
  for(const url of urls){
    const r=await call(url);
    assert.equal(r.status,303);
    assert.equal(r.headers.get('location'),'/__lab/login?next='+encodeURIComponent(url));
  }
  assert.deepEqual(served,[]);
  const headers=await login(call);
  for(const url of urls){
    const r=await call(url,{headers});
    assert.equal(r.status,200);
    assert.equal(await r.text(),files.includes(url)?readLesson(url):'static asset');
    assert.equal(r.headers.get('cache-control'),'private, no-store');
  }
  assert.deepEqual(served,urls);
  const logout=await call('/__lab/logout',{method:'POST',headers:{...headers,Origin:HOST}});
  assert.equal(logout.status,303);
  assert.match(logout.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await call(files[0])).status,303);
});
