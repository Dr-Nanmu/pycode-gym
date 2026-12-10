/* PyCode Gym safety net: same-origin automatic IndexedDB snapshot of localStorage progress.
 * Keeps original localStorage data untouched. This is NOT cloud sync.
 */
(function(){
'use strict';
const DB_NAME='pycode-gym-safety-net', STORE_NAME='snapshots', ENTRY='latest', KEY_PREFIXES=['pygym-v','v8draft:','t:'];
const matches=k=>KEY_PREFIXES.some(p=>k.startsWith(p));
const statusEl=()=>document.getElementById('saveHealth')||document.getElementById('basicsSaveHealth');
const message=(msg,bad=false)=>{const el=statusEl();if(el){el.textContent=msg;el.style.color=bad?'#b42318':'#166534';}};
const fmt=time=>new Date(time).toLocaleString('zh-CN',{hour12:false});
let dbPromise,ready=false,timer=null,lastSerialized='',oldBackup=null;
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise(resolve=>{
   if(!('indexedDB' in window)){resolve(null);return}
   try{
     const request=indexedDB.open(DB_NAME,1);
     request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME)};
     request.onsuccess=()=>resolve(request.result);
     request.onerror=()=>resolve(null);
     request.onblocked=()=>resolve(null);
   }catch{resolve(null)}
 });
 return dbPromise;
}
async function readBackup(){
 const db=await openDB();if(!db)return null;
 return new Promise(resolve=>{
   try{const req=db.transaction(STORE_NAME,'readonly').objectStore(STORE_NAME).get(ENTRY);
     req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>resolve(null);
   }catch{resolve(null)}
 });
}
async function putBackup(payload){
 const db=await openDB();if(!db)return false;
 return new Promise(resolve=>{
   try{const tx=db.transaction(STORE_NAME,'readwrite');tx.objectStore(STORE_NAME).put(payload,ENTRY);
     tx.oncomplete=()=>resolve(true);tx.onerror=()=>resolve(false);tx.onabort=()=>resolve(false);
   }catch{resolve(false)}
 });
}
function collect(){
 const records={};for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);if(matches(key))records[key]=localStorage.getItem(key);
 }
 return records;
}
function score(records){
 let n=0;
 for(const [key,value] of Object.entries(records)){
   if(key.startsWith('v8draft:')||key.startsWith('t:')){if(value?.trim())n++;continue}
   if(!key.startsWith('pygym-v'))continue;
   try{const o=JSON.parse(value);if(o&&typeof o==='object'){
     n+=Object.values(o.completed||{}).filter(Boolean).length*4;
     n+=Object.values(o.stages||{}).filter(v=>Number(v)>0).length;
     n+=Object.values(o.torch||{}).filter(Boolean).length;
     n+=Object.values(o.loss||{}).filter(Boolean).length;
   }}catch{}
 }
 return n;
}
async function saveNow(force=false){
 if(!ready)return false;
 let records;
 try{records=collect()}catch{message('浏览器禁止读取本地进度，请允许网站保存数据并导出备份。',true);return false}
 if(!Object.keys(records).length)return false;
 const serialization=JSON.stringify(records);
 if(!force&&serialization===lastSerialized)return true;
 const n=score(records);
 if(oldBackup&&score(oldBackup.records||{})>n&&!force){
   message('检测到更完整的历史自动备份：当前进度较少，请到「复习 / 进度」选择恢复。',true);
   return false;
 }
 const snap={format:'pycode-gym-auto-backup',version:1,at:Date.now(),records,score:n};
 const ok=await putBackup(snap);
 if(ok){lastSerialized=serialization;oldBackup=snap;message('进度已自动保存 · 双份本地备份 '+fmt(snap.at))}
 else message('本地进度已保存；额外自动备份不可用。建议导出 JSON 文件。',true);
 return ok;
}
function queueSave(){
 if(!ready)return;
 clearTimeout(timer);timer=setTimeout(()=>{saveNow().catch(()=>message('自动备份失败，请导出 JSON。',true))},400);
}
async function restore(){
 const snap=await readBackup();
 if(!snap?.records||!Object.keys(snap.records).length){message('没有可恢复的浏览器自动备份。',true);return}
 if(!confirm('找到 '+fmt(snap.at)+' 的自动备份。恢复将覆盖同名本地进度和草稿，建议先导出当前 JSON 备份。确认恢复吗？'))return;
 try{
   for(const [key,value] of Object.entries(snap.records))if(matches(key)&&typeof value==='string')localStorage.setItem(key,value);
   location.reload();
 }catch{message('自动恢复失败，可能是网站存储权限受限。',true)}
}
async function bootstrap(){
 let current={};try{current=collect()}catch{message('网站存储不可用；本次进度可能无法保存！',true);return}
 const snapshot=await readBackup();
 if(snapshot?.records&&Object.keys(current).length===0){
   try{for(const [key,value] of Object.entries(snapshot.records))if(matches(key)&&typeof value==='string')localStorage.setItem(key,value);
     location.reload();return;
   }catch{message('发现历史记录，但自动恢复失败，可尝试手动恢复。',true)}
 }
 oldBackup=snapshot;ready=true;
 if(snapshot&&score(snapshot.records||{})>score(current))message('检测到更完整的自动备份，可到「复习 / 进度」恢复。',true);
 else if(!await openDB())message('浏览器只支持单份本地保存，请定期导出 JSON。',true);
 else if(snapshot)message('本地数据已读取 · 历史自动备份 '+fmt(snapshot.at));
 else message('本地数据已读取 · 自动备份已开启');
 if(Object.keys(current).length)queueSave();
}
window.PyGymSafety={saveNow,restore,queueSave,readBackup,reportError:reason=>message('本地保存失败：'+reason+'。建议立即导出 JSON。',true)};
window.addEventListener('pygym:data-changed',queueSave);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow().catch(()=>{})});
window.addEventListener('pagehide',()=>{saveNow().catch(()=>{})});
setInterval(()=>{saveNow().catch(()=>{})},25000);
document.getElementById('restoreAutoBackup')?.addEventListener('click',()=>{restore().catch(()=>message('无法读取自动备份。',true))});
document.getElementById('saveBackupNow')?.addEventListener('click',()=>{saveNow(true).catch(()=>message('备份失败。',true))});
bootstrap().catch(()=>message('自动备份初始化失败，请导出 JSON。',true));
})();
