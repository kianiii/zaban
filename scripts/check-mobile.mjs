import { createRequire } from "node:module";
const load = createRequire(import.meta.url);
const { chromium } = load("playwright");
const assert = load("node:assert/strict");
(async () => {
  const browser = await chromium.launch({executablePath: "/usr/bin/chromium"});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
    page.on("console", msg=>{if(msg.type()==="error") console.error(msg.text().slice(0,120))});
    for (const id of process.argv.slice(2)) {
      assert.match(id,/^\d+$/);
      await page.goto("http://127.0.0.1:3000/lessons/"+id+"/");
      const select = page.locator("#visual-slide-"+id);
      await select.waitFor();
      const count = await select.locator("option").count();
      assert(count>0);
      for(let i=0;i<count;i++){
        await select.selectOption(String(i), {force:true});
        const img = page.locator('img.visual-study-image[alt^="تصویر '+(i+1)+':"]');
        await img.or(page.locator(".visual-study [role=alert]")).first().waitFor();
        if(await page.locator(".visual-study [role=alert]").count()){console.error(id,i+1,"render failed");process.exitCode=1;continue;}
        await img.evaluate(el=>el.decode(),undefined,{timeout:6000});
        assert(await img.evaluate(el=>el.naturalWidth===1080 && el.naturalHeight===1920 && document.documentElement.scrollWidth<=390));
        if(!i) await img.screenshot({path:'/tmp/lesson-'+id+'.png',scale:'css'});
      }
      await page.getByRole("button",{name:"پوستر افقی"}).click();
      const poster=page.getByAltText("پوستر افقی");
      await poster.evaluate(el=>el.decode());
      assert(await poster.evaluate(el=>el.naturalWidth===3072 && el.naturalHeight===2048));
      await poster.screenshot({path:"/tmp/overview-"+id+".png"});
      console.log(id,count,"pages OK");
    }
  } finally {await browser.close();}
})();
