const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const cp = require('child_process');
const sharp = require('sharp');

const root = path.resolve('out');
const mime = { '.js':'application/javascript', '.css':'text/css', '.html':'text/html; charset=utf-8', '.txt':'text/plain', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.woff2':'font/woff2' };
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const server = http.createServer((request, response) => {
  try {
    let file = path.resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\/zaban/, ''));
    if (!file.startsWith(root + path.sep) && file !== root) return response.writeHead(403).end();
    if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  } catch { response.writeHead(404).end(); }
});

async function main() {
  const ids = process.argv.slice(2).map(Number);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'eteach-poster-'));
  const browser = cp.spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--disable-gpu','--no-first-run','--disable-extensions','--remote-debugging-port=31891',`--user-data-dir=${profile}`,'about:blank'], {windowsHide:true,stdio:'ignore'});
  try {
    await new Promise(resolve => server.listen(31890,'127.0.0.1', resolve));
    let targets;
    for (let index=0; index<60; index++) {
      try { targets = await (await fetch('http://127.0.0.1:31891/json/list')).json(); break; } catch { await delay(250); }
    }
    const target = targets?.find(item=>item.type==='page');
    if (!target) throw new Error('Chrome debug interface unavailable');
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject) => { socket.onopen=resolve; socket.onerror=reject; });
    let seq=0;
    const pending = new Map();
    socket.onmessage=({data})=>{ const message=JSON.parse(data); if(message.id && pending.has(message.id)) { const {resolve,reject}=pending.get(message.id); pending.delete(message.id); message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message.result); } };
    const command=(method,params={})=>new Promise((resolve,reject)=>{ const id=++seq; pending.set(id,{resolve,reject}); socket.send(JSON.stringify({id,method,params})); });
    const evaluate=async expression=>{ const result=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); if(result.exceptionDetails)throw new Error(JSON.stringify(result.exceptionDetails)); return result.result.value; };
    await command('Page.enable');
    await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    for (const id of ids) {
      const base = process.env.POSTER_TEST_URL || 'http://127.0.0.1:31890/zaban';
      await command('Page.navigate',{url:`${base}/lessons/${id}/?test=${Date.now()}`});
      let found=false;
      for (let attempt=0;attempt<80;attempt++) {
        found=await evaluate(`!!document.querySelector('[data-study-poster="${id}"]')`);
        if(found)break;
        await delay(250);
      }
      if(!found)throw new Error('Missing poster '+id);
      await evaluate(`document.querySelector('[data-study-poster="${id}"]').scrollIntoView(); true`);
      let size;
      for(let attempt=0;attempt<100;attempt++){
        size=await evaluate(`(()=>{const img=document.querySelector('[data-study-poster="${id}"] img');return img?.complete&&img.naturalWidth ? {width: img.naturalWidth,height:img.naturalHeight}:null})()`);
        if(size)break;
        await delay(250);
      }
      if(!size)throw new Error('Poster PNG not rendered '+id+' / '+await evaluate('document.body.innerText.slice(-400)'));
      console.log('Voice',id, size);
      if(id===1 || id===44 || id===82 || id===138) {
        const base64=await evaluate(`(async()=>{const blob=await fetch(document.querySelector('[data-study-poster="${id}"] img').src).then(r=>r.blob());return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})})()`);
        await sharp(Buffer.from(base64,'base64')).extract({left:0,top:0,width:size.width,height:Math.min(size.height,1750)}).resize(630).png().toFile(path.resolve(`.poster-preview-${id}.png`));
      }
    }
    socket.close();
  } finally {
    server.close(); browser.kill();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
