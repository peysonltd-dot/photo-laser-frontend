(function(root){
 const prefix='laser-auto-composite-v2:';
 const ready=t=>t.status==='completed'&&['A','B'].includes(t.chosenDesign)&&t['hasResultImage'+t.chosenDesign]&&!t.supersededBy&&t.processStatus!=='已取消';
 const clean=s=>String(s||'').normalize('NFC').replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g,'_').replace(/[. ]+$/g,'').trim();
 const filename=(id,name)=>clean(String(id).padStart(3,'0'))+clean(name).slice(0,80)+'.png';
 function create(storage,api){
  const key=prefix+api;
  function read(){const raw=storage.getItem(key);if(!raw)return {enabled:false,revision:'initial',handled:[],failed:[],retired:[]};const s=JSON.parse(raw);if(!Array.isArray(s.handled)||!Array.isArray(s.failed))throw Error('自動下載紀錄無法讀取，請到設定重新開啟');return s;}
  const write=s=>{storage.setItem(key,JSON.stringify(s));return s;};
  function enable(tasks,revision){let old;try{old=read();}catch{old={revision:'initial',retired:[]};}const retired=[...new Set([...(old.retired||[]),...(old.revision!==revision?[old.revision]:[])])];return write({enabled:true,revision,handled:tasks.filter(ready).map(t=>String(t.id)),failed:[],retired});}
  function disable(){const s=read();s.enabled=false;return write(s);}
  function syncRevision(revision){const s=read();if(s.enabled&&s.revision!==revision){if((s.retired||[]).includes(revision))return s;s.retired=[...(s.retired||[]),s.revision];s.revision=revision;s.handled=[];s.failed=[];write(s);}return s;}
  function mark(id,revision,failed=false){const s=read();if(!s.enabled||s.revision!==revision)return;id=String(id);if(!s.handled.includes(id))s.handled.push(id);s.failed=s.failed.filter(x=>x!==id);if(failed)s.failed.push(id);write(s);}
  function next(tasks,revision){const s=syncRevision(revision);return s.enabled&&s.revision===revision?tasks.filter(ready).filter(t=>!s.handled.includes(String(t.id))).sort((a,b)=>Number(a.id)-Number(b.id))[0]:undefined;}
  return {key,read,enable,disable,syncRevision,mark,next};
 }
 const api={create,ready,filename};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LaserAutoDownload=api;
})(typeof window!=='undefined'?window:globalThis);
