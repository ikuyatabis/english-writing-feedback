const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');

const base = path.resolve(__dirname, '..');
const HOST = 'https://test.invalid';
const PASSWORD = 'local-test-password-not-a-real-secret';
const lessons = ['kyoto/01','kyoto/02','kyoto/03','kyoto/04','kyoto/05','keio/02'];
const load = import(pathToFileURL(path.join(base, 'functions/_middleware.js')).href);
const sample = key => '<!doctype html><html lang="ja"><body>QA fixture: ' + key + '</body></html>';

function setup(options = {}) {
  const reads = [], served = [];
  const env = { LAB_ACCESS_PASSWORD: PASSWORD,
    OUTPOST_LESSONS: { async get(key, type) { reads.push([key,type]); return sample(key); } },
    ...options
  };
  const call = async (url, init = {}) => {
    const {onRequest} = await load;
    return onRequest({ request: new Request(HOST + url, init), env,
      async next() { served.push(url); return new Response('static asset', {headers:{'content-type':'text/plain'}}); }
    });
  };
  return {call, reads, served};
}
async function login(call, next='/outpost/') {
  const result = await call('/__lab/login', { method:'POST',
    headers: {'content-type':'application/x-www-form-urlencoded','origin':HOST},
    body:new URLSearchParams({password:PASSWORD,next})
  });
  assert.equal(result.status,303);
  assert.equal(result.headers.get('Location'),next);
  const cookie=result.headers.get('Set-Cookie');
  assert.match(cookie,/^__Host-swlab_session=v1\./);
  assert.match(cookie,/; Secure; HttpOnly; SameSite=Lax/);
  return {Cookie:cookie.split(';')[0]};
}
function protectedHeaders(r) {
  assert.equal(r.headers.get('cache-control'),'private, no-store');
  assert.equal(r.headers.get('x-robots-tag'),'noindex, nofollow');
}
test('all six menu links exist and public HTML contains no material', () => {
  const root=fs.readFileSync(path.join(base,'index.html'),'utf8');
  assert.deepEqual([...root.matchAll(/class="card [^"]+" href="\.\/([^/]+)\//g)].map(m=>m[1]),
    ['brain','misc','ito','trans','sum','eiken','buncan','mita','outpost']);
  const menu=fs.readFileSync(path.join(base,'outpost/index.html'),'utf8');
  for (const id of lessons) {
    assert(menu.includes('./'+id+'/index.html'));
    const html=fs.readFileSync(path.join(base,'outpost',id,'index.html'),'utf8');
    const destination='https://english-writing-feedback.pages.dev/outpost/'+id+'/';
    assert(html.includes('href="'+destination+'">添削ページを開く'));
    const script=html.match(/<script>([^<]+)<\/script>/)[1];
    const destinations=[];
    vm.runInNewContext(script,{location:{origin:'https://ikuyatabis.github.io',replace:url=>destinations.push(url)}});
    assert.deepEqual(destinations,[destination]);
    for(const origin of ['https://english-writing-feedback.pages.dev','http://127.0.0.1']) {
      vm.runInNewContext(script,{location:{origin,replace:()=>assert.fail('redirected non-GitHub origin')}});
    }
    assert(!html.includes('id="lesson-data"')&&!html.includes('id="kb-data"'));
  }
  assert(menu.includes('href="../index.html"'));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(base,'_routes.json'),'utf8')).include,['/*']);
});
test('anonymous navigation, individual lesson URLs, and shared JS require existing login', async () => {
  const {call,reads,served}=setup();
  for(const url of ['/', '/outpost/', '/outpost/shared/feedback-core.js',...lessons.flatMap(id=>['/outpost/'+id+'/', '/outpost/'+id+'/index.html','/outpost/'+id])]){
    const r=await call(url);
    assert.equal(r.status,303);
    assert.equal(r.headers.get('Location'),'/__lab/login?next='+encodeURIComponent(url));
    protectedHeaders(r);
  }
  assert.deepEqual(reads,[]);
  assert.deepEqual(served,[]);
});
test('bad password, absent password configuration, and forged sessions never access textbook data', async () => {
  const {call,reads,served}=setup();
  const bad=await call('/__lab/login',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','origin':HOST},body:new URLSearchParams({password:'incorrect',next:'/outpost/kyoto/01/'})});
  assert.equal(bad.status,401);
  const forged=await call('/outpost/kyoto/01/',{headers:{Cookie:'__Host-swlab_session=v1.9999999999.'+'0'.repeat(64)}});
  assert.equal(forged.status,303);
  const unconfigured=setup({LAB_ACCESS_PASSWORD:undefined});
  assert.equal((await unconfigured.call('/outpost/kyoto/01/')).status,503);
  assert.deepEqual(reads,[]);assert.deepEqual(served,[]);
  assert.deepEqual(unconfigured.reads,[]);
});
test('one valid existing login opens all six exact lessons without another auth prompt', async () => {
  const {call,reads,served}=setup();
  const headers=await login(call,'/outpost/kyoto/01/');
  for(const id of lessons){
    const r=await call('/outpost/'+id+'/',{headers});
    assert.equal(r.status,200);
    assert.equal(r.headers.get('content-type'),'text/html; charset=utf-8');
    assert.equal(await r.text(),sample('winter-2026:'+id));
    protectedHeaders(r);
    assert.equal(r.headers.get('Vary'),'Cookie');
  }
  assert.deepEqual(reads,lessons.map(id=>['winter-2026:'+id,'text']));
  assert.deepEqual(served,[]);
});
test('canonical lesson redirects, HEAD and method restrictions', async () => {
  const {call,reads}=setup();const headers=await login(call);
  for(const id of lessons) {
    for(const suffix of ['', '/index.html']) {
      const r=await call('/outpost/'+id+suffix,{headers});
      assert.equal(r.status,308);assert.equal(r.headers.get('Location'),'/outpost/'+id+'/');protectedHeaders(r);
    }
    const h=await call('/outpost/'+id+'/',{method:'HEAD',headers});
    assert.equal(h.status,200);assert.equal(await h.text(),'');protectedHeaders(h);
  }
  const method=await call('/outpost/kyoto/01/',{method:'POST',headers});
  assert.equal(method.status,405);assert.equal(method.headers.get('Allow'),'GET, HEAD');
  assert.equal(reads.length,lessons.length);
});
test('unrecognized course URLs cannot access arbitrary KV keys or static fallback', async () => {
  const {call,reads,served}=setup();const headers=await login(call);
  for(const url of ['/outpost/kyoto/00/','/outpost/kyoto/06/','/outpost/keio/01/','/outpost/kyoto/01/data.json','/outpost/kyoto/','/outpost/kyoto/01/other','/outpost/KEIO/02/']){
    const r=await call(url,{headers});
    assert.equal(r.status,404,url);protectedHeaders(r);
  }
  assert.deepEqual(reads,[]);assert.deepEqual(served,[]);
});
test('missing binding, absent key or storage error all fail closed (never static fallback)', async () => {
  for(const OUTPOST_LESSONS of [undefined,{get:async()=>null},{get:async()=>{throw Error('internal fixture');}}]){
    const {call,served}=setup({OUTPOST_LESSONS});const headers=await login(call);
    const r=await call('/outpost/kyoto/01/',{headers});
    assert.equal(r.status,503);protectedHeaders(r);
    assert(!((await r.text()).includes('internal fixture')));
    assert.deepEqual(served,[]);
  }
});
test('original pages, shared assets, and logout use unchanged authentication path', async () => {
  const {call,reads,served}=setup({OUTPOST_LESSONS:undefined});const headers=await login(call);
  const urls=['/','/brain/','/misc/','/ito/','/trans/','/sum/','/eiken/','/buncan/','/mita/','/outpost/','/outpost/shared/feedback-core.js','/assets/shibata-seal.png'];
  for(const url of urls){
    const r=await call(url,{headers});assert.equal(r.status,200);assert.equal(await r.text(),'static asset');protectedHeaders(r);
  }
  assert.deepEqual(served,urls);assert.deepEqual(reads,[]);
  const r=await call('/__lab/logout',{method:'POST',headers:{...headers,Origin:HOST}});
  assert.equal(r.status,303);assert.match(r.headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await call('/outpost/kyoto/01/')).status,303);
});
