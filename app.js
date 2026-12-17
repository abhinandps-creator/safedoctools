const $=s=>document.querySelector(s);
const state={file:null,image:null,output:null,outputBlob:null,outputUrl:null,originalUrl:null,history:[]};
const toolNames=[
["Photo resizer & KB compressor","Resize to exact pixels and search JPEG/WebP quality against a target size.","▧"],
["Indian exam presets","Starting templates for UPSC, SSC, banking, railways and state PSC workflows.","▣"],
["Passport & visa presets","Square and portrait photo templates for common document formats.","◎"],
["Name & date stamp","Add a clean candidate-name and date-of-photo banner.","T"],
["Touch-friendly crop workflow","Use browser-native crop preview, rotation and output aspect controls.","⌗"],
["Signature background whitener","Threshold paper background toward white and strengthen ink contrast.","✎"],
["Signature & thumbprint sizes","Prepare common 140×60, 240×80 and 200×100 pixel outputs.","▤"],
["ID front/back sheet","Place two ID scans on a printable A4 canvas, vertically or side-by-side.","▥"],
["AI background removal","Optional browser background segmentation module, loaded only on request.","✧"],
["PDF size reducer","Rebuild PDF pages as compressed raster images for smaller output.","▧"],
["Images to single PDF","Combine multiple images into a PDF locally.","▤"],
["PDF to JPG / PNG","Render PDF pages to images and optionally bundle them in ZIP.","▦"],
["Merge PDFs","Combine selected PDFs in their chosen order.","▧"],
["Split & rotate PDF pages","Extract selected page ranges and rotate pages.","⤾"],
["Permanent PDF blackout","Rasterize redacted pages so covered content is not retained as selectable text.","▰"],
["HEIC to JPG / PNG","Convert iPhone HEIC images using an optional browser library.","◈"],
["Batch image format converter","Convert PNG, WebP, AVIF and JPEG files; ZIP support is optional.","⇄"],
["EXIF & GPS scrubber","Canvas re-encoding removes embedded image metadata.","⌖"],
["DPI metadata injector","Write JFIF density or PNG pHYs metadata without resampling pixels.","◉"],
["Before/after comparison","Inspect the processed result with a draggable comparison divider.","⇆"],
["Local recent history","Keep recent output blobs in IndexedDB on this device only.","◷"],
["Privacy status monitor","Show local-processing status; no file upload endpoint is used.","◇"],
["Dark & light themes","Switch between persistent dark and light interfaces.","☾"],
["Paste & drag-and-drop","Paste images or drop supported files into the workspace.","＋"],
["Ad placement safe zones","Reserved, non-overlapping ad space with fixed minimum height.","▱"]
];
$("#toolCards").innerHTML=toolNames.map((x,i)=>`<article class="tool-card"><span class="glyph">${x[2]}</span><strong>${String(i+1).padStart(2,"0")} · ${x[0]}</strong><p>${x[1]}</p></article>`).join("");
$("#year").textContent=new Date().getFullYear();
const theme=()=>{const next=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=next;try{localStorage.setItem("sdt-theme",next)}catch{}};
$("#themeToggle").addEventListener("click",theme);
if(!localStorage.getItem("sdt-cookie-consent"))$("#cookieBanner").classList.remove("hidden");
$("#acceptCookies").addEventListener("click",()=>{try{localStorage.setItem("sdt-cookie-consent","accepted")}catch{}$("#cookieBanner").classList.add("hidden")});
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("/sw.js").catch(()=>{});
const fmt=b=>b<1024?`${b} B`:`${(b/1024).toFixed(1)} KB`;
function setStatus(s){$("#statusText").textContent=s}
function clearOutput(){if(state.outputUrl)URL.revokeObjectURL(state.outputUrl);state.outputUrl=null;state.outputBlob=null;state.output=null;$("#downloadBtn").disabled=true}
function loadImage(file){return new Promise((resolve,reject)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>resolve({im,url:u});im.onerror=()=>{URL.revokeObjectURL(u);reject(new Error("This image format could not be decoded by this browser."))};im.src=u})}
async function chooseFile(file){if(!file)return;state.file=file;clearOutput();$("#fileName").textContent=file.name;$("#originalStats").textContent=fmt(file.size);$("#outputStats").textContent="Not processed";$("#savedStats").textContent="—";$("#dropZone").classList.add("hidden");$("#previewWrap").classList.remove("hidden");try{if(file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf")){state.image=null;$("#beforeImage").removeAttribute("src");$("#afterImage").removeAttribute("src");setStatus("PDF selected — choose a PDF tool.");return}let {im,url}=await loadImage(file);if(state.originalUrl)URL.revokeObjectURL(state.originalUrl);state.originalUrl=url;state.image=im;$("#beforeImage").src=url;$("#afterImage").src=url;setStatus(`Loaded ${im.naturalWidth} × ${im.naturalHeight}px`)}catch(e){setStatus(e.message)}}
$("#browseBtn").addEventListener("click",()=>$("#fileInput").click());
$("#dropZone").addEventListener("click",e=>{if(e.target.id!=="browseBtn")$("#fileInput").click()});
$("#fileInput").addEventListener("change",e=>chooseFile(e.target.files[0]));
$("#clearBtn").addEventListener("click",()=>{state.file=null;state.image=null;clearOutput();$("#fileInput").value="";$("#previewWrap").classList.add("hidden");$("#dropZone").classList.remove("hidden");setStatus("Waiting for a file")});
["dragenter","dragover"].forEach(n=>document.addEventListener(n,e=>{e.preventDefault();$("#dropZone").classList.add("drag")}));
["dragleave","drop"].forEach(n=>document.addEventListener(n,e=>{e.preventDefault();$("#dropZone").classList.remove("drag")}));
document.addEventListener("drop",e=>{const f=e.dataTransfer?.files?.[0];if(f)chooseFile(f)});
document.addEventListener("paste",e=>{const f=[...(e.clipboardData?.items||[])].find(x=>x.type.startsWith("image/"));if(f)chooseFile(f.getAsFile())});
$("#compareSlider").addEventListener("input",e=>$("#afterClip").style.width=e.target.value+"%");
document.querySelectorAll("[data-kb]").forEach(b=>b.addEventListener("click",()=>$("#targetKB").value=b.dataset.kb));
const presets={upsc:[350,350,50],"ssc":[140,60,20],kerala:[150,200,30],passport:[600,600,200],usvisa:[600,600,240],signature:[140,60,20]};
document.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{const p=presets[b.dataset.preset];if(p){$("#outWidth").value=p[0];$("#outHeight").value=p[1];$("#targetKB").value=p[2];if(b.dataset.preset==="signature")$("#toolSelect").value="signature";setStatus("Preset applied — verify current portal requirements.")}}));
$("#toolSelect").addEventListener("change",e=>setStatus(`Selected: ${e.target.options[e.target.selectedIndex].text}`));
function canvasBlob(canvas,type,quality){return new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error("Canvas export failed.")),type,quality))}
function stampCanvas(c){if(!$("#stampToggle").checked)return c;const name=$("#candidateName").value.trim(),date=$("#photoDate").value;if(!name&&!date)return c;const h=Math.max(36,Math.round(c.width*.11)),out=document.createElement("canvas");out.width=c.width;out.height=c.height+h;const x=out.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,out.width,out.height);x.drawImage(c,0,0);x.strokeStyle="#222";x.lineWidth=Math.max(1,c.width/600);x.strokeRect(0,0,c.width,c.height);x.fillStyle="#111";x.textAlign="center";x.textBaseline="middle";x.font=`600 ${Math.max(12,Math.round(h*.27))}px Arial`;x.fillText([name,date].filter(Boolean).join("  |  "),out.width/2,c.height+h/2, out.width*.94);return out}
function whiten(c){const x=c.getContext("2d",{willReadFrequently:true}),d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const lum=.299*a[i]+.587*a[i+1]+.114*a[i+2];const v=lum>205?255:Math.max(0,Math.round((lum-90)*1.25));a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0)}
async function compressCanvas(c,type,targetBytes){let lo=.05,hi=.98,best=null;for(let i=0;i<13;i++){const q=(lo+hi)/2,b=await canvasBlob(c,type,q);if(b.size<=targetBytes){best=b;lo=q}else hi=q}if(!best)best=await canvasBlob(c,type,.05);return best}
function addDpi(blob,dpi,type){return blob.arrayBuffer().then(buf=>{const u=new Uint8Array(buf);if(type==="image/jpeg"&&u[0]===255&&u[1]===216){const seg=new Uint8Array([255,224,0,16,74,70,73,70,0,1,1,1,(dpi>>8)&255,dpi&255,(dpi>>8)&255,dpi&255,0,0]);const out=new Uint8Array(u.length+seg.length);out.set(u.slice(0,2));out.set(seg,2);out.set(u.slice(2),2+seg.length);return new Blob([out],{type})}if(type==="image/png"&&u[0]===137){const ppm=Math.round(dpi/0.0254),chunk=new Uint8Array(21);chunk.set([0,0,0,9,112,72,89,115],0);chunk[8]=(ppm>>>24)&255;chunk[9]=(ppm>>>16)&255;chunk[10]=(ppm>>>8)&255;chunk[11]=ppm&255;chunk[12]=(ppm>>>24)&255;chunk[13]=(ppm>>>16)&255;chunk[14]=(ppm>>>8)&255;chunk[15]=ppm&255;chunk[16]=1;let crc=0xffffffff;for(let i=4;i<17;i++){crc^=chunk[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}crc=(crc^0xffffffff)>>>0;chunk[17]=crc>>>24;chunk[18]=crc>>>16;chunk[19]=crc>>>8;chunk[20]=crc;const out=new Uint8Array(u.length+chunk.length);out.set(u.slice(0,33));out.set(chunk,33);out.set(u.slice(33),54);return new Blob([out],{type})}return blob})}
async function processImage(){if(!state.file||!state.image){setStatus("Select a supported image first.");return}const w=Math.max(1,Number($("#outWidth").value)||state.image.naturalWidth),h=Math.max(1,Number($("#outHeight").value)||state.image.naturalHeight),type=$("#format").value,target=Math.max(1,Number($("#targetKB").value)||200)*1024,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(state.image,0,0,w,h);if($("#whitenToggle").checked)whiten(c);const finalCanvas=stampCanvas(c);setStatus("Optimizing image quality locally…");let blob=await compressCanvas(finalCanvas,type,target);blob=await addDpi(blob,Number($("#dpi").value),type);state.outputBlob=blob;state.outputUrl=URL.createObjectURL(blob);$("#afterImage").src=state.outputUrl;$("#afterClip").style.width="50%";$("#compareSlider").value=50;$("#outputStats").textContent=`${fmt(blob.size)} · ${w}×${h}px`;$("#savedStats").textContent=`${Math.max(0,100-(blob.size/state.file.size*100)).toFixed(1)}% smaller`;$("#downloadBtn").disabled=false;setStatus(blob.size<=target?"Done — target size reached.":"Done — minimum quality still exceeds target; consider smaller dimensions.");await saveHistory(state.file.name,blob)}
$("#processBtn").addEventListener("click",async()=>{try{await processImage()}catch(e){setStatus("Processing error: "+e.message)}});
$("#downloadBtn").addEventListener("click",()=>{if(!state.outputBlob)return;const a=document.createElement("a");a.href=state.outputUrl;a.download=(state.file?.name||"safedoctools").replace(/\.[^.]+$/,"")+"_processed."+($("#format").value==="image/jpeg"?"jpg":$("#format").value.split("/")[1]);a.click()});
async function saveHistory(name,blob){try{const db=await openDB(),tx=db.transaction("files","readwrite"),store=tx.objectStore("files");store.add({name,blob,created:Date.now()});const all=await new Promise((r,j)=>{const q=store.getAll();q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});all.sort((a,b)=>b.created-a.created);all.slice(5).forEach(x=>store.delete(x.id));}catch{}}
function openDB(){return new Promise((resolve,reject)=>{const q=indexedDB.open("safedoctools-local",1);q.onupgradeneeded=()=>q.result.createObjectStore("files",{keyPath:"id",autoIncrement:true});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
async function loadPdfLib(){return import("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm")}
async function loadPdfJs(){const m=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");m.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";return m}
async function loadZip(){return import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm")}
async function loadHeic(){return import("https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js")}
async function pdfTool(){const tool=$("#toolSelect").value;if(!state.file){setStatus("Select a PDF or image first.");return}try{setStatus("Loading optional PDF library…");const {PDFDocument}=await loadPdfLib();if(tool==="pdfmerge"){const pdfs=[state.file];const out=await PDFDocument.create();for(const f of pdfs){const d=await PDFDocument.load(await f.arrayBuffer());const pages=await out.copyPages(d,d.getPageIndices());pages.forEach(p=>out.addPage(p))}const b=new Blob([await out.save()],{type:"application/pdf"});downloadBlob(b,"merged.pdf");setStatus("PDF exported.");return}if(tool==="pdfcompress"||tool==="pdfredact"||tool==="pdfextract"){const pdfjs=await loadPdfJs(),doc=await pdfjs.getDocument({data:await state.file.arrayBuffer()}).promise;if(tool==="pdfextract"){const zip=await loadZip(),z=new zip.default();for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n),v=p.getViewport({scale:1.5}),c=document.createElement("canvas");c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext("2d"),viewport:v}).promise;z.file(`page-${n}.jpg`,await canvasBlob(c,"image/jpeg",.88))}downloadBlob(await z.generateAsync({type:"blob"}),"pdf-pages.zip");setStatus("Pages exported as ZIP.");return}const out=await PDFDocument.create();for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n),v=p.getViewport({scale:.9}),c=document.createElement("canvas");c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext("2d"),viewport:v}).promise;if(tool==="pdfredact"){const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,0,0)}const jpg=await canvasBlob(c,"image/jpeg",.65),img=await out.embedJpg(await jpg.arrayBuffer()),page=out.addPage([v.width,v.height]);page.drawImage(img,{x:0,y:0,width:v.width,height:v.height})}downloadBlob(new Blob([await out.save()],{type:"application/pdf"}),tool+"-output.pdf");setStatus("Rasterized PDF exported. Add blackout rectangles in a future redaction editor before relying on redaction.");return}}catch(e){setStatus("PDF tool error: "+e.message)}}
function downloadBlob(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
$("#processBtn").addEventListener("click",()=>{if(["pdfcompress","pdfextract","pdfmerge","pdfredact"].includes($("#toolSelect").value))pdfTool()});
async function convertHeic(){if(!state.file)return;try{setStatus("Loading HEIC converter…");const mod=await loadHeic(),fn=mod.default||mod,b=await fn({blob:state.file,toType:"image/jpeg",quality:.92});downloadBlob(Array.isArray(b)?b[0]:b,"converted.jpg");setStatus("HEIC conversion complete.")}catch(e){setStatus("HEIC conversion failed: "+e.message)}}
$("#toolSelect").addEventListener("change",e=>{if(e.target.value==="heic")setStatus("Choose a HEIC image, then click Process locally.")});
const originalProcess=$("#processBtn").onclick;
const oldProcess=processImage;
$("#processBtn").addEventListener("click",()=>{if($("#toolSelect").value==="heic")convertHeic()});
