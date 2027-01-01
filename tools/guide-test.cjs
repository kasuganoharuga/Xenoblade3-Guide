// All verification uses disposable Edge contexts and synthetic records.
const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'../src/web'),'index.html')).href;
async function run(fn){
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:1280,height:825},acceptDownloads:true,offline:true});
    const errors=[];
    ctx.setDefaultTimeout(6500);
    ctx.on('page',p=>{
      p.on('pageerror',e=>errors.push(e.stack));
      p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240)+' '+m.location().url.split('/').pop());});
      p.on('dialog',async d=>{errors.push(d.message());await d.dismiss();});
    });
    const p=await ctx.newPage();
    const boot=async(page=p,hash='#/')=>{
      await page.goto(url+hash);
      await page.waitForSelector('#boot.off',{state:'attached'});
    };
    await boot();
    const go=async(path)=>{
      await p.evaluate(path=>{
        history.replaceState(history.state,'','#/'+path);
        XB3.render();
      },path);
      assert.equal(await p.locator('#view .err').count(),0,'page error: '+path);
    };
    const seed=o=>p.evaluate(o=>{for(const [k,v] of Object.entries(o))XB3.store.set(k,v);XB3.updateStageBadge();},o);
    const read=k=>p.evaluate(k=>XB3.store.get(k,null),k);
    const click=async(sel,wait)=>{await p.locator(sel).first().click();if(wait)await p.waitForSelector(wait);};
    const widths=async(paths,sizes=[944,1080,1340])=>{
      for(const width of sizes){
        await p.setViewportSize({width,height:width<1000?586:800});
        for(const path of paths){
          await go(path);
          await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          const issues=await p.evaluate(()=>{
            const bad=[];
            const main=document.querySelector('#main');
            if(main.scrollWidth>main.clientWidth+1)bad.push('main');
            for(const e of document.querySelectorAll('.eg-tabs,.sb-strip,.tr-nav,.f-table-wrap,.tr-wrap,.eg-stat,.eg-panel,.eg-head,.at-main,.eg-run-card,.hunt-row,.ch-load')){
              if(e.scrollWidth>e.clientWidth+1)bad.push([e.className,e.scrollWidth,e.clientWidth]);
            }
            return bad;
          });
          assert.deepEqual(issues,[],path+' @ '+width+' '+JSON.stringify(issues));
        }
      }
    };
    await fn({ctx,p,go,boot,read,seed,click,widths,errors,url});
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
module.exports={run,assert};
