import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";

const root = new URL("./dist/", import.meta.url);
const assets = (await readdir(new URL("assets/", root))).sort().map(name => `assets/${name}`);
const icon = assets.find(name => name.startsWith("assets/disc-") && name.endsWith(".svg"));
if (!icon) throw new Error("Missing built application icon");
const manifest = { name:"REMORA", short_name:"REMORA", start_url:"./", scope:"./", display:"standalone", background_color:"#080808", theme_color:"#080808", icons:[{src:icon,sizes:"any",type:"image/svg+xml",purpose:"any"}] };
await writeFile(new URL("manifest.webmanifest", root), JSON.stringify(manifest,null,2));
await writeFile(new URL("THIRD_PARTY_NOTICES.md",root), await readFile(new URL("../../THIRD_PARTY_NOTICES.md",import.meta.url)));
await writeFile(new URL("LICENSE",root),await readFile(new URL("../../LICENSE",import.meta.url)));
const files = ["index.html","manifest.webmanifest","THIRD_PARTY_NOTICES.md","LICENSE", ...assets];
const hash = createHash("sha256");
for(const file of files) hash.update(await readFile(new URL(file,root)));
const version=hash.digest("hex").slice(0,20);
const code = `const prefix = "remora-shell:" + self.registration.scope + ":";
const cacheName = prefix + "${version}";
const files = ${JSON.stringify(files)};
const urls = new Set(files.map(file=>new URL(file,self.registration.scope).href));
const index = new URL("index.html",self.registration.scope).href;
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll([...urls])));
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
 for(const key of await caches.keys()) if(key.startsWith(prefix)&&key!==cacheName) await caches.delete(key);
 await self.clients.claim();
 })());
});
self.addEventListener("fetch",event=>{
 if(event.request.method!=="GET")return;
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin)return;
 if(event.request.mode==="navigate"&&(url.pathname===new URL(self.registration.scope).pathname||url.pathname===new URL(index).pathname)){
 event.respondWith(fetch(event.request).catch(()=>caches.match(index,{cacheName})));
 }else if(urls.has(url.href)){
 event.respondWith(caches.match(url.href,{cacheName,ignoreVary:true}).then(response=>response||fetch(event.request)));
 }
});
`;
await writeFile(new URL("sw.js",root),code);
console.log(`Offline shell ${version}: ${files.length} static assets`);
