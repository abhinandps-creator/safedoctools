const $=s=>document.querySelector(s);
const state={file:null,files:[],image:null,output:null,outputBlob:null,outputUrl:null,originalUrl:null,history:[]};
let activeToolCategory="all";
const toolGrid=$("#toolGrid"),toolSearch=$("#toolSearch"),emptyResults=$("#noToolsMessage");
$("#previewPanel")?.setAttribute("hidden","");
$("#beforeImage")?.removeAttribute("src");$("#afterImage")?.removeAttribute("src");
function filterToolCards(){
 if(!toolGrid||!toolSearch||!emptyResults)return;
 const query=toolSearch.value.trim().toLowerCase();let visibleCount=0;
 toolGrid.querySelectorAll(".tool-card").forEach(card=>{
  const text=((card.dataset.keywords||"")+" "+card.textContent).toLowerCase();
  const visible=(activeToolCategory==="all"||card.dataset.category===activeToolCategory)&&(!query||text.includes(query));
  card.hidden=!visible;if(visible)visibleCount++;
 });
 $("#resultsCount").textContent="Showing "+visibleCount+" of 14 tools";
 emptyResults.hidden=visibleCount!==0;
}
function activateToolCard(button){
 const mode=button.dataset.toolMode,select=$("#toolSelect");
 if(select&&mode&&[...select.options].some(o=>o.value===mode))select.value=mode;
 const preset=button.dataset.preset;
 if(preset){const p=presets[preset];if(p){$("#outWidth").value=p[0];$("#outHeight").value=p[1];$("#targetKB").value=p[2];}
  if(preset==="signature")select.value="signature";
  if(preset==="dpi300")$("#dpi").value="300";
  if(preset==="stamp"){select.value="stamp";stampToggle.checked=true;syncStampFields();}
 }
 setStatus("Workspace tool selected — add your file to continue.");
 $("#workspace").scrollIntoView({behavior:"smooth",block:"start"});
}
toolSearch?.addEventListener("input",filterToolCards);
document.querySelectorAll(".category-tab").forEach(button=>button.addEventListener("click",()=>{
 activeToolCategory=button.dataset.category||"all";
 document.querySelectorAll(".category-tab").forEach(tab=>{const on=tab===button;tab.classList.toggle("active",on);tab.setAttribute("aria-pressed",String(on));});
 filterToolCards();
}));
toolGrid?.addEventListener("click",event=>{const button=event.target.closest(".tool-use-button");if(button)activateToolCard(button)});
function initializeToolDirectory(){
 activeToolCategory="all";if(toolSearch)toolSearch.value="";
 document.querySelectorAll(".category-tab").forEach(button=>{const on=button.dataset.category==="all";button.classList.toggle("active",on);button.setAttribute("aria-pressed",String(on));});
 filterToolCards();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initializeToolDirectory,{once:true});else initializeToolDirectory();
$("#year").textContent=new Date().getFullYear();
const theme=()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;try{localStorage.setItem("sdt-theme",next)}catch{}};
$("#themeToggle").addEventListener("click",theme);
let cookieAccepted=false;try{cookieAccepted=localStorage.getItem("sdt-cookie-consent")==="accepted"}catch{}
if(!cookieAccepted)$("#cookieBanner")?.classList.remove("hidden");
$("#acceptCookies")?.addEventListener("click",()=>{try{localStorage.setItem("sdt-cookie-consent","accepted")}catch{}$("#cookieBanner")?.classList.add("hidden")});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("/sw.js").catch(()=>{});
const fmt=b=>b<1024?`${b} B`:`${(b/1024).toFixed(1)} KB`;
function setStatus(s){$("#statusText").textContent=s}
function clearOutput(){if(state.outputUrl)URL.revokeObjectURL(state.outputUrl);state.outputUrl=null;state.outputBlob=null;state.output=null;$("#downloadBtn").disabled=true;delete $("#downloadBtn").dataset.outputName}
function loadImage(file){return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>resolve({im,url:u});im.onerror=()=>{URL.revokeObjectURL(u);reject(new Error("This image format could not be decoded by this browser."))};im.src=u})}
async function chooseFile(fileList){
 const files=Array.from(fileList instanceof FileList||Array.isArray(fileList)?fileList:[fileList]).filter(Boolean);
 if(!files.length)return;
 const tool=$("#toolSelect").value;
 const isPdf=f=>f.type==="application/pdf"||f.name.toLowerCase().endsWith(".pdf");
 const isHeic=f=>/\.(heic|heif)$/i.test(f.name)||/image\/(heic|heif)/i.test(f.type);
 const isImage=f=>String(f.type||"").startsWith("image/");
 const needsImages=tool==="imgtopdf"||tool==="idmerge",needsPdfs=tool==="pdfmerge";
 const singlePdf=tool==="pdfcompress"||tool==="pdfextract",needsHeic=tool==="heic";
 if(needsImages&&files.some(f=>!isImage(f)&&!isHeic(f))){setStatus("Choose image files for this tool.");return}
 if(tool==="idmerge"&&files.some(f=>!isImage(f)||isHeic(f))){setStatus("Choose two standard JPG, PNG or WebP images for ID merging; HEIC files need conversion first.");return}
 if(heic&&tool!=="heic"&&tool!=="imgtopdf"&&tool!=="idmerge"){setStatus("Choose HEIC to JPG from the tool list to process this file.");return}
 if((needsPdfs||singlePdf)&&files.some(f=>!isPdf(f))){setStatus(needsPdfs?"Choose PDF files for merging.":"Choose a PDF file for this tool.");return}
 if(needsHeic&&files.some(f=>!isHeic(f))){setStatus("Choose a .heic or .heif image for conversion.");return}
 if(!needsImages&&!needsPdfs&&files.length>1){setStatus("This tool accepts one file at a time.");return}
 const first=files[0],pdf=isPdf(first),heic=isHeic(first),image=isImage(first);
 if(!needsImages&&!needsPdfs&&!singlePdf&&!needsHeic&&!image){setStatus("Choose an image file for this tool.");return}
 clearOutput();state.files=files;state.file=first;state.image=null;
 $("#fileName").textContent=files.length>1?files.length+" files selected":first.name;
 $("#originalStats").textContent=files.length>1?files.length+" files · "+fmt(files.reduce((n,f)=>n+f.size,0)):fmt(first.size);
 $("#outputStats").textContent="Not processed";$("#savedStats").textContent="—";
 if(needsImages||needsPdfs){$("#comparison").hidden=true;$("#beforeImage").removeAttribute("src");$("#afterImage").removeAttribute("src");$("#previewPanel").hidden=false;$("#previewPanel").classList.remove("hidden");$("#dropZone").classList.add("hidden");setStatus(files.length+" files ready — click Process locally.");return}
 if(pdf||heic){if(state.originalUrl){URL.revokeObjectURL(state.originalUrl);state.originalUrl=null}$("#comparison").hidden=true;$("#beforeImage").removeAttribute("src");$("#afterImage").removeAttribute("src");$("#previewPanel").hidden=false;$("#previewPanel").classList.remove("hidden");$("#dropZone").classList.add("hidden");setStatus(pdf?"PDF selected — choose a PDF tool.":"HEIC selected — choose HEIC to JPG and process locally.");return}
 try{const {im,url}=await loadImage(first);if(state.originalUrl)URL.revokeObjectURL(state.originalUrl);state.originalUrl=url;state.image=im;$("#previewPanel").hidden=false;$("#previewPanel").classList.remove("hidden");$("#dropZone").classList.add("hidden");$("#comparison").hidden=false;$("#beforeImage").src=url;$("#afterImage").src=url;setStatus("Loaded "+im.naturalWidth+" × "+im.naturalHeight+"px")}
 catch(e){state.file=null;state.files=[];$("#previewPanel").hidden=true;$("#previewPanel").classList.add("hidden");$("#dropZone").classList.remove("hidden");setStatus(e.message)}
}
$("#browseBtn").addEventListener("click",()=>$("#fileInput").click());
$("#dropZone").addEventListener("click",e=>{if(e.target.id!=="browseBtn")$("#fileInput").click()});
$("#fileInput").addEventListener("change",e=>chooseFile(e.target.files));
$("#clearBtn").addEventListener("click",()=>{state.file=null;state.files=[];state.image=null;clearOutput();if(state.originalUrl){URL.revokeObjectURL(state.originalUrl);state.originalUrl=null}$("#fileInput").value="";$("#previewPanel").hidden=true;$("#previewPanel").classList.add("hidden");$("#dropZone").classList.remove("hidden");$("#comparison").hidden=true;$("#beforeImage").removeAttribute("src");$("#afterImage").removeAttribute("src");$("#fileName").textContent="Preview";$("#originalStats").textContent="—";$("#outputStats").textContent="Not processed";$("#savedStats").textContent="—";setStatus("Waiting for a file")});
["dragenter","dragover"].forEach(n=>document.addEventListener(n,e=>{e.preventDefault();$("#dropZone").classList.add("drag")}));
["dragleave","drop"].forEach(n=>document.addEventListener(n,e=>{e.preventDefault();$("#dropZone").classList.remove("drag")}));
document.addEventListener("drop",e=>{const files=e.dataTransfer?.files;if(files?.length)chooseFile(files)});
document.addEventListener("paste",e=>{const f=[...(e.clipboardData?.items||[])].find(x=>x.type.startsWith("image/"));if(f)chooseFile(f.getAsFile())});
$("#compareSlider").addEventListener("input",e=>$("#afterClip").style.width=e.target.value+"%");
document.querySelectorAll("[data-kb]").forEach(b=>b.addEventListener("click",()=>$("#targetKB").value=b.dataset.kb));
const presets={upsc:[350,350,50],"ssc":[200,230,50],kerala:[150,200,30],passport:[600,600,200],usvisa:[600,600,240],signature:[140,60,20],ibps:[200,230,50],neet:[200,230,50],rrb:[200,230,50],schengen:[413,531,240],"20kb":[600,600,20],"50kb":[600,600,50]};
document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{const p=presets[b.dataset.preset];if(p){$("#outWidth").value=p[0];$("#outHeight").value=p[1];$("#targetKB").value=p[2];if(b.dataset.preset==="signature")$("#toolSelect").value="signature";setStatus("Preset applied — verify current portal requirements.")}}));
function setToolMode(mode){const select=$("#toolSelect");if(select&&[...select.options].some(o=>o.value===mode)){select.value=mode;setStatus(`Selected: ${select.options[select.selectedIndex].text}`)}}
$("#toolSelect").addEventListener("change",e=>setStatus(`Selected: ${e.target.options[e.target.selectedIndex].text}`));
try{const requested=sessionStorage.getItem("sdt-tool");if(requested){setToolMode(requested);sessionStorage.removeItem("sdt-tool")}}catch{}
document.addEventListener("click",e=>{const link=e.target.closest("[data-open-mode]");if(link){e.preventDefault();setToolMode(link.dataset.openMode);$("#workspace").scrollIntoView({behavior:"smooth",block:"start"})}});
function canvasBlob(canvas,type,quality){return new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error("Canvas export failed.")),type,quality))}
function stampCanvas(c){if(!$("#stampToggle").checked)return c;let name=$("#candidateName").value.trim();if($("#uppercaseName")?.checked)name=name.toLocaleUpperCase();const rawDate=$("#photoDate").value;const date=rawDate?rawDate.split("-").reverse().join("-"):"";if(!name&&!date)return c;const h=Math.max(42,Math.round(c.width*.12)),out=document.createElement("canvas");out.width=c.width;out.height=c.height+h;const x=out.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,out.width,out.height);x.drawImage(c,0,0);x.strokeStyle="#222";x.lineWidth=Math.max(1,c.width/600);x.strokeRect(0,0,c.width,c.height);x.fillStyle="#111";x.textAlign="center";x.textBaseline="middle";x.font=`700 ${Math.max(12,Math.round(h*.25))}px Arial`;x.fillText([name,date].filter(Boolean).join("   "),out.width/2,c.height+h/2,out.width*.94);return out}
function whiten(c){const x=c.getContext("2d",{willReadFrequently:true}),d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const lum=.299*a[i]+.587*a[i+1]+.114*a[i+2];const v=lum>205?255:Math.max(0,Math.round((lum-90)*1.25));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0)}
async function compressCanvas(c,type,targetBytes){if(type==="image/png")return canvasBlob(c,type);let lo=.05,hi=.98,best=null;for(let i=0;i<15;i++){const q=(lo+hi)/2,b=await canvasBlob(c,type,q);if(b.size<=targetBytes){best=b;lo=q}else hi=q}return best||canvasBlob(c,type,.05)}
function addDpi(blob,dpi,type){return blob.arrayBuffer().then(buf=>{const u=new Uint8Array(buf);if(type==="image/jpeg"&&u[0]===255&&u[1]===216){const seg=new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,(dpi>>8)&255,dpi&255,(dpi>>8)&255,dpi&255,0,0]);const out=new Uint8Array(u.length+seg.length);out.set(u.slice(0,2));out.set(seg,2);out.set(u.slice(2),2+seg.length);return new Blob([out],{type})}if(type==="image/png"&&u[0]===137){const ppm=Math.round(dpi/0.0254),chunk=new Uint8Array(21);chunk.set([0,0,0,9,112,72,89,115],0);chunk[8]=(ppm>>>24)&255;chunk[9]=(ppm>>>16)&255;chunk[10]=(ppm>>>8)&255;chunk[11]=ppm&255;chunk[12]=(ppm>>>24)&255;chunk[13]=(ppm>>>16)&255;chunk[14]=(ppm>>>8)&255;chunk[15]=ppm&255;chunk[16]=1;let crc=0xffffffff;for(let i=4;i<17;i++){crc^=chunk[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0;chunk[17]=crc>>>24;chunk[18]=crc>>>16;chunk[19]=crc>>>8;chunk[20]=crc;const out=new Uint8Array(u.length+chunk.length);out.set(u.slice(0,33));out.set(chunk,33);out.set(u.slice(33),54);return new Blob([out],{type})}return blob})}
async function processImage(){if(!state.file||!state.image){setStatus("Select a supported image first.");return}const w=Math.max(1,Number($("#outWidth").value)||state.image.naturalWidth),h=Math.max(1,Number($("#outHeight").value)||state.image.naturalHeight),type=$("#format").value,target=Math.max(1,Number($("#targetKB").value)||200)*1024,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(state.image,0,0,w,h);if($("#whitenToggle").checked)whiten(c);const finalCanvas=stampCanvas(c);setStatus("Optimizing image quality locally…");let blob=await compressCanvas(finalCanvas,type,target);blob=await addDpi(blob,Number($("#dpi").value),type);if(state.outputUrl)URL.revokeObjectURL(state.outputUrl);state.outputBlob=blob;state.outputUrl=URL.createObjectURL(blob);$("#afterImage").src=state.outputUrl;$("#comparison").hidden=false;$("#afterClip").style.width="50%";$("#compareSlider").value=50;$("#outputStats").textContent=`${fmt(blob.size)} · ${w}×${h}px`;$("#savedStats").textContent=`${Math.max(0,100-(blob.size/state.file.size*100)).toFixed(1)}% smaller`;$("#downloadBtn").disabled=false;setStatus(blob.size<=target?"Done — target size reached.":type==="image/png"?"PNG is lossless and may exceed the target; choose JPEG or WebP for stronger compression.":"Done — minimum quality still exceeds target; reduce dimensions or choose another format.");await saveHistory(state.file.name,blob)}
$("#downloadBtn").addEventListener("click",()=>{
 if(!state.outputBlob||!state.outputUrl)return;
 const a=document.createElement("a");a.href=state.outputUrl;
 a.download=$("#downloadBtn").dataset.outputName||(state.file?.name||"safedoctools").replace(/\.[^.]+$/,"")+"_processed."+($("#format").value==="image/jpeg"?"jpg":$("#format").value.split("/")[1]);
 document.body.appendChild(a);a.click();a.remove();
 
});
async function runSelectedTool(){
 const tool=$("#toolSelect").value;
 try{
  if(tool==="pdfredact"){setStatus("Secure PDF redaction is not available. This tool is disabled to prevent unsafe use.");return;}
  if(tool==="heic"){await convertHeic();return;}
  if(tool==="imgtopdf"){await imagesToPdf();return;}
  if(tool==="idmerge"){await mergeIdImages();return;}
  if(["pdfcompress","pdfextract","pdfmerge"].includes(tool)){await pdfTool();return;}
  if(["image","signature","stamp","convert"].includes(tool)){await processImage();return;}
  setStatus("This tool is not available yet. Choose another workspace tool.");
 }catch(e){setStatus("Processing error: "+e.message);}
}
$("#processBtn").addEventListener("click",runSelectedTool);
async function saveHistory(name,blob){try{const db=await openDB(),tx=db.transaction("files","readwrite"),store=tx.objectStore("files");store.add({name,blob,created:Date.now()});const all=await new Promise((r,j)=>{const q=store.getAll();q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});all.sort((a,b)=>b.created-a.created);all.slice(5).forEach(x=>store.delete(x.id));}catch{}}
function openDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open("safedoctools-local",1);q.onupgradeneeded=()=>q.result.createObjectStore("files",{keyPath:"id",autoIncrement:true});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
async function loadPdfLib(){return import("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm")}
async function loadPdfJs(){const m=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");m.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";return m}
async function loadZip(){return import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm")}
async function loadHeic(){return import("https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js")}
async function imagesToPdf(){
 const files=state.files.length?state.files:[state.file];if(!files.length)throw new Error("Select one or more images first.");
 const {PDFDocument}=await loadPdfLib(),pdf=await PDFDocument.create();
 for(const f of files){let bytes=await f.arrayBuffer(),kind=f.type;
  if(/heic|heif/i.test(f.name+" "+kind)){const mod=await loadHeic(),fn=mod.default||mod,converted=await fn({blob:f,toType:"image/jpeg",quality:.92});bytes=await (Array.isArray(converted)?converted[0]:converted).arrayBuffer();kind="image/jpeg";}
  let embedded;if(kind==="image/png")embedded=await pdf.embedPng(bytes);else if(kind==="image/jpeg"||kind==="image/jpg")embedded=await pdf.embedJpg(bytes);else{const {im,url}=await loadImage(f);const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);URL.revokeObjectURL(url);embedded=await pdf.embedJpg(await (await canvasBlob(c,"image/jpeg",.92)).arrayBuffer());}
  const page=pdf.addPage([embedded.width,embedded.height]);page.drawImage(embedded,{x:0,y:0,width:embedded.width,height:embedded.height});
 }
 const blob=new Blob([await pdf.save()],{type:"application/pdf"});$("#outputStats").textContent=fmt(blob.size);downloadBlob(blob,"images-to-pdf.pdf");setStatus("Created PDF from "+files.length+" image(s).");
}
async function mergeIdImages(){
 const files=state.files.length?state.files:[state.file];if(files.length!==2)throw new Error("Select exactly two images together: front first, back second.");
 const loaded=await Promise.all(files.map(async f=>{const {im,url}=await loadImage(f);URL.revokeObjectURL(url);return im;}));
 const maxWidth=Math.max(...loaded.map(im=>im.naturalWidth)),scale=Math.min(1,1200/maxWidth),width=Math.max(1,Math.round(maxWidth*scale)),gap=24;
 const sizes=loaded.map(im=>({w:Math.max(1,Math.round(im.naturalWidth*scale)),h:Math.max(1,Math.round(im.naturalHeight*scale))}));
 const height=sizes.reduce((sum,s)=>sum+s.h,0)+gap,canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Could not create the ID merger canvas.");ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);
 let y=0;loaded.forEach((im,i)=>{const s=sizes[i],x=Math.round((width-s.w)/2);ctx.drawImage(im,x,y,s.w,s.h);y+=s.h+gap;});
 const blob=await canvasBlob(canvas,"image/jpeg",.94);if(state.outputUrl)URL.revokeObjectURL(state.outputUrl);state.outputBlob=blob;state.outputUrl=URL.createObjectURL(blob);$("#beforeImage").src=state.outputUrl;$("#afterImage").src=state.outputUrl;$("#comparison").hidden=false;$("#afterClip").style.width="100%";$("#outputStats").textContent=fmt(blob.size)+" · "+width+"px wide";$("#savedStats").textContent="—";$("#downloadBtn").disabled=false;$("#downloadBtn").dataset.outputName="id-card-front-back.jpg";setStatus("ID front and back combined without stretching. Review and download."); 
}
async function buildRasterPdf(doc,scale,quality){const {PDFDocument}=await loadPdfLib(),out=await PDFDocument.create();for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n),base=p.getViewport({scale:1}),v=p.getViewport({scale}),c=document.createElement("canvas");c.width=Math.max(1,Math.ceil(v.width));c.height=Math.max(1,Math.ceil(v.height));const ctx=c.getContext("2d");if(!ctx)throw new Error("Could not create a PDF page canvas.");await p.render({canvasContext:ctx,viewport:v}).promise;const jpg=await canvasBlob(c,"image/jpeg",quality),img=await out.embedJpg(await jpg.arrayBuffer()),page=out.addPage([base.width,base.height]);page.drawImage(img,{x:0,y:0,width:base.width,height:base.height});c.width=1;c.height=1;}return new Blob([await out.save()],{type:"application/pdf"})}
async function pdfTool(){const tool=$("#toolSelect").value;if(!state.file){setStatus("Select a PDF file first.");return}try{setStatus("Loading local PDF engine in browser…");const {PDFDocument}=await loadPdfLib();if(tool==="pdfmerge"){const pdfs=state.files.length?state.files:[state.file];if(pdfs.length<2)throw new Error("Select at least two PDF files. Choose the files together using the file picker.");const out=await PDFDocument.create();for(const f of pdfs){const d=await PDFDocument.load(await f.arrayBuffer());const pages=await out.copyPages(d,d.getPageIndices());pages.forEach(p=>out.addPage(p))}const b=new Blob([await out.save()],{type:"application/pdf"});$("#outputStats").textContent=fmt(b.size);downloadBlob(b,"merged.pdf");setStatus("Merged "+pdfs.length+" PDFs and downloaded the result.");return}const pdfjs=await loadPdfJs(),doc=await pdfjs.getDocument({data:await state.file.arrayBuffer()}).promise;if(tool==="pdfextract"){const zip=await loadZip(),z=new zip.default();for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n),v=p.getViewport({scale:1.5}),c=document.createElement("canvas");c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);const ctx=c.getContext("2d");if(!ctx)throw new Error("Could not create a PDF page canvas.");await p.render({canvasContext:ctx,viewport:v}).promise;z.file("page-"+String(n).padStart(3,"0")+".jpg",await canvasBlob(c,"image/jpeg",.88));c.width=1;c.height=1;}const zipBlob=await z.generateAsync({type:"blob"});$("#outputStats").textContent=fmt(zipBlob.size);downloadBlob(zipBlob,"pdf-pages.zip");setStatus("Exported "+doc.numPages+" PDF pages as JPG files in a ZIP.");return}if(tool==="pdfcompress"){const target=Math.max(1,Number($("#targetKB").value)||200)*1024,candidates=[[1.2,.78],[1.2,.62],[.95,.72],[.95,.56],[.72,.68],[.72,.5]];let best=null;for(const [scale,quality] of candidates){setStatus("Compressing PDF pages locally ("+Math.round(scale*100)+"% scale)…");const candidate=await buildRasterPdf(doc,scale,quality);if(!best||candidate.size<best.size)best=candidate;if(candidate.size<=target)break;}if(!best)throw new Error("Could not create a compressed PDF.");$("#outputStats").textContent=fmt(best.size);downloadBlob(best,"compressed.pdf");setStatus(best.size<=target?"PDF compressed — target size reached.":"PDF compressed, but it remains above the target. Try fewer pages or a lower target only if the destination allows it.");return}throw new Error("This PDF operation is not available.");}catch(e){setStatus("PDF tool error: "+e.message)}}
function downloadBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}

async function convertHeic(){if(!state.file){setStatus("Choose a HEIC or HEIF image first.");return}try{setStatus("Loading local HEIC engine in browser…");const mod=await loadHeic(),fn=mod.default||mod,b=await fn({blob:state.file,toType:"image/jpeg",quality:.92}),blob=Array.isArray(b)?b[0]:b;if(!(blob instanceof Blob)||!blob.size)throw new Error("The converter returned an empty file.");$("#outputStats").textContent=fmt(blob.size);downloadBlob(blob,(state.file.name||"converted").replace(/\.(heic|heif)$/i,"")+".jpg");setStatus("HEIC conversion complete — JPG downloaded.")}catch(e){setStatus("HEIC conversion failed: "+e.message)}}
$("#toolSelect").addEventListener("change",e=>{if(e.target.value==="heic")setStatus("Choose a HEIC image, then click Process locally.");else if(["pdfcompress","pdfextract","pdfmerge","pdfredact"].includes(e.target.value))setStatus("PDF workflow selected — engine loads when processing starts.")});
const stampToggle=$("#stampToggle"),stampFields=$("#nameDateFields");
function syncStampFields(){if(stampFields)stampFields.hidden=!stampToggle?.checked;}
stampToggle?.addEventListener("change",syncStampFields);syncStampFields();
$("#candidateName")?.addEventListener("input",e=>{if($("#uppercaseName")?.checked){const p=e.target.selectionStart;e.target.value=e.target.value.toLocaleUpperCase();e.target.setSelectionRange(p,p)}});
$("#uppercaseName")?.addEventListener("change",e=>{if(e.target.checked&&$("#candidateName"))$("#candidateName").value=$("#candidateName").value.toLocaleUpperCase()});
try{const requestedPreset=sessionStorage.getItem("sdt-preset");if(requestedPreset){const p=presets[requestedPreset];if(p){$("#outWidth").value=p[0];$("#outHeight").value=p[1];$("#targetKB").value=p[2];}if(requestedPreset==="signature")$("#toolSelect").value="signature";if(requestedPreset==="stamp"){$("#toolSelect").value="stamp";stampToggle.checked=true;syncStampFields()}if(requestedPreset==="dpi300")$("#dpi").value="300";sessionStorage.removeItem("sdt-preset");setStatus("Page preset loaded — verify the receiving portal requirements.")}}catch{}
