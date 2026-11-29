/** Read-only official-site candidate discovery. Review candidates; do not auto-publish. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
export function candidateScore(candidate,name='') {
  const text=`${candidate.label??''} ${candidate.src??''}`.toLowerCase();
  if(/favicon|apple-touch|google.play|app.store|partner.logo|powered.by|onetrust|facebook|instagram|twitter|linkedin/.test(text))return -100;
  return (candidate.header?50:0)+(/logo|wordmark|brandmark/.test(text)?30:0)+(candidate.kind==='inline-svg'||/\.svg(?:\?|$)/.test(text)?15:0)+(name.split(/\s+/).some(word=>word.length>3&&text.includes(word.toLowerCase()))?10:0)+(candidate.visible?5:0);
}
export async function discoverOfficialLogo(browser,brand,output) {
  const dir=path.join(output,brand.id);await fs.mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  const result={id:brand.id,name:brand.name,official_page:brand.website,attempts:[],candidates:[]};
  try{
    const response=await page.goto(brand.website,{waitUntil:'domcontentloaded',timeout:25000});await page.waitForTimeout(1000);
    result.official_page=page.url();result.attempts.push({url:brand.website,status:response?.status()});
    result.candidates=await page.evaluate(()=>{
      const candidates=[];
      for(const image of document.images){
        const label=[image.alt,image.className,image.id,image.parentElement?.className,image.closest('a')?.getAttribute('aria-label')].join(' '),header=Boolean(image.closest('header,nav,[role=banner],[class*=header],[class*=Header]'));
        if(/logo|brand|wordmark/i.test(label)||header)candidates.push({kind:'image',src:image.currentSrc||image.src,label,header,visible:image.getBoundingClientRect().width>0,width:image.naturalWidth,height:image.naturalHeight});
      }
      for(const svg of document.querySelectorAll('svg')){
        const label=[svg.getAttribute('aria-label'),svg.getAttribute('class'),svg.id,svg.closest('a')?.getAttribute('aria-label')].join(' '),header=Boolean(svg.closest('header,nav,[role=banner],[class*=header],[class*=Header]'));
        if(!/logo|brand|wordmark/i.test(label)&&!(header&&svg.querySelectorAll('path').length>5))continue;
        const clone=svg.cloneNode(true),originals=[svg,...svg.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
        // Resolve inherited presentation, preserving original paths and official colors.
        originals.forEach((node,i)=>{const style=getComputedStyle(node);for(const key of ['fill','stroke','color','fill-opacity','stroke-opacity','stroke-width','opacity','font-family','font-size','font-weight']){const value=style.getPropertyValue(key);if(value)copies[i].setAttribute(key,value);}});
        clone.setAttribute('xmlns','http://www.w3.org/2000/svg');
        const rect=svg.getBoundingClientRect();if(!clone.hasAttribute('viewBox')&&!clone.hasAttribute('width')){clone.setAttribute('width',String(rect.width));clone.setAttribute('height',String(rect.height));}
        candidates.push({kind:'inline-svg',src:location.href,label,header,visible:rect.width>0&&rect.height>0,markup:clone.outerHTML,source_markup:svg.outerHTML});
      }
      for(const node of document.querySelectorAll('[class*=logo],[class*=Logo],[id*=logo]')){const background=getComputedStyle(node).backgroundImage;if(background&&background!=='none')candidates.push({kind:'background',src:background.match(/url\(["']?(.*?)["']?\)/)?.[1],label:String(node.className),header:Boolean(node.closest('header,nav')),visible:node.getBoundingClientRect().width>0});}
      return candidates;
    });
    result.candidates=[...new Map(result.candidates.map(candidate=>[candidate.kind==='inline-svg'?candidate.markup:candidate.src,candidate])).values()].sort((a,b)=>candidateScore(b,brand.name)-candidateScore(a,brand.name));
    for(const [index,candidate]of result.candidates.entries()){
      if(candidateScore(candidate,brand.name)<0||index>20)continue;
      try{
        let bytes,type;
        if(candidate.kind==='inline-svg'){bytes=Buffer.from(candidate.markup);type='svg';await fs.writeFile(path.join(dir,`candidate-${index}-raw.svg`),candidate.source_markup);delete candidate.markup;delete candidate.source_markup;}
        else if(candidate.src?.startsWith('data:')){const split=candidate.src.indexOf(','),header=candidate.src.slice(0,split),body=candidate.src.slice(split+1);bytes=header.includes(';base64')?Buffer.from(body,'base64'):Buffer.from(decodeURIComponent(body));type=header.includes('svg')?'svg':header.includes('png')?'png':header.includes('webp')?'webp':'bin';}
        else {const response=await page.request.get(candidate.src,{timeout:15000});if(!response.ok())throw new Error(`HTTP ${response.status()}`);bytes=await response.body();const mime=response.headers()['content-type']??'';type=mime.includes('svg')?'svg':mime.includes('png')?'png':mime.includes('webp')?'webp':'bin';}
        if(bytes.length>3_000_000)throw new Error('Candidate exceeds 3 MB; inspect a smaller official variant');
        candidate.file=path.join(dir,`candidate-${index}.${type}`);await fs.writeFile(candidate.file,bytes);
      }catch(error){candidate.error=error.message;}
    }
    await page.screenshot({path:path.join(dir,'official-page.png')});
  }catch(error){result.error=error.message;}
  finally{await page.close();}
  await fs.writeFile(path.join(dir,'discovery.json'),JSON.stringify(result,null,2)+'\n');return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [manifest,output]=process.argv.slice(2);if(!manifest||!output)throw new Error('Usage: node scripts/branding/discover.mjs official-sites.json output-directory');
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE??'playwright');const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  try{for(const brand of JSON.parse(await fs.readFile(manifest,'utf8'))){const result=await discoverOfficialLogo(browser,brand,output);console.log(`${brand.id}: ${result.candidates.filter(c=>c.file).length} saved candidates${result.error?` — ${result.error}`:''}`);}}finally{await browser.close();}
}
