const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require('playwright');
const root=path.resolve(__dirname,'..'), prefix='/english-writing-feedback/';
const ids=['kyoto/01','kyoto/02','kyoto/03','kyoto/04','kyoto/05','keio/02','special/01','special/02','special/03','special/04','special/05'];
const answer='This example is a test answer, not an official solution.';
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.png':'image/png','.css':'text/css; charset=utf-8'};
const server=http.createServer((req,res)=>{
  try{
    let url=new URL(req.url,'http://localhost');
    if(!url.pathname.startsWith(prefix))throw Error('outside prefix');
    let file=path.resolve(root,decodeURIComponent(url.pathname.slice(prefix.length)));
    if(file!==root&&!file.startsWith(root+path.sep))throw Error('outside root');
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');
    res.end(fs.readFileSync(file));
  }catch{res.writeHead(404);res.end('Not found');}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port+prefix;
  let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
    const context=await browser.newContext({viewport:{width:393,height:852}});
    await context.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
    await context.addInitScript(()=>{
      window.__copied='';window.__opened='';
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copied=text;}}});
      window.open=url=>{window.__opened=url;return {opener:null};};
    });
    let page=await context.newPage();
    await page.goto(base);
    assert.equal(await page.locator('.card.outpost').evaluate(n=>getComputedStyle(n).borderTopColor),'rgb(212, 119, 50)');
    assert.match(await page.locator('.card.outpost p').innerText(),/特別選抜英語/);
    await page.locator('.card.outpost').click();
    assert.equal(page.url(),base+'outpost/');
    for(const viewport of [{width:393,height:852},{width:852,height:393},{width:1280,height:800}]){
      await page.setViewportSize(viewport);
      const colors=await page.locator('.grid .card').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).borderTopColor));
      assert.deepEqual(colors,['rgb(146, 118, 69)','rgb(146, 118, 69)','rgb(52, 111, 67)','rgb(146, 118, 69)','rgb(52, 111, 67)','rgb(27, 42, 82)',...Array(5).fill('rgb(146, 118, 69)')],'Lesson cards must retain their current category accents');
      const alignments=await page.locator('.grid .card h2, .grid .card p').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).textAlign));
      assert.deepEqual(alignments,Array(ids.length*2).fill('center'),'Lesson cards must remain centered');
    }
    await page.setViewportSize({width:393,height:852});
    for(const id of ids){
      await page.goto(base+'outpost/');
      await page.locator('a[href="./'+id+'/"]').click();
      assert.equal(page.url(),base+'outpost/'+id+'/');
      const errors=[]; const onError=error=>errors.push(error.message);page.on('pageerror',onError);
      const keio=id.startsWith('keio');
      const go=page.locator('#go');
      await go.waitFor({state:'visible',timeout:10000});
      assert(await go.isVisible(),id+' editor missing');
      const dataId=keio?'#kb-data':'#lesson-data';
      assert.equal(await page.locator(dataId).count(),1);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflowing portrait');
      await page.setViewportSize({width:852,height:393});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflowing landscape');
      await page.setViewportSize({width:393,height:852});
      if(id==='kyoto/05'){
        for(let i=1;i<=4;i++)await page.locator('#answer'+i).fill(answer+' '+i);
      }else await page.locator('#answer').fill(answer);
      await page.locator('input[name="outputFormat"][value="both"]').check();
      await go.click();
      await page.waitForFunction(()=>window.__copied.includes('This example')&&window.__opened==='https://chatgpt.com/');
      const prompt=await page.evaluate(()=>window.__copied);
      assert.match(prompt,/Word/);assert.match(prompt,/PDF/);assert.match(prompt,/問題文を推測・再現したり検索したりしない/);
      if(id.startsWith('special/')){assert(prompt.includes('冬期講習／特別選抜英語 第'+Number(id.slice(-2))+'講'));assert(prompt.includes('和文英訳補充問題プリント'));assert(prompt.includes('満点：20点'));assert(prompt.includes('区分の配点を超えた減点を他の区分に持ち越さない'));assert(prompt.includes('軽微なミスは１か所につき－1点'));}
      if(id==='kyoto/05')for(let i=1;i<=4;i++)assert(prompt.includes(answer+' '+i));
      await page.reload();
      assert.equal(await page.locator(id==='kyoto/05'?'#answer1':'#answer').inputValue(),id==='kyoto/05'?answer+' 1':answer);
      assert(await page.locator('input[name="outputFormat"][value="both"]').isChecked());
      await page.locator('#answerFile').check();
      await go.click();
      await page.waitForFunction(()=>window.__copied.includes('添付')&&window.__opened==='https://chatgpt.com/');
      const photo=await page.evaluate(()=>window.__copied);
      assert(!photo.includes(answer));assert.match(photo,/写真|PDF/);
      assert.deepEqual(errors,[],id+' runtime errors');
      page.off('pageerror',onError);
      console.log('PASS GitHub Pages path, layout, text/photo handoff, draft: '+id);
    }
    await context.close();
  }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
