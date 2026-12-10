const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,ready,filename}=require('./auto-download');
function fixture(){const data=new Map();return create({getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},'https://example.test');}
const order=(id,extra={})=>({id,status:'completed',chosenDesign:'A',hasResultImageA:true,processStatus:'製作中',customerName:'王小明',...extra});
test('default off, enable skips historical confirmed, later-confirmed/new orders download in sequence',()=>{
const c=fixture();assert.equal(c.read().enabled,false);assert.equal(c.next([order('1')],'initial'),undefined);
c.enable([order('1'),order('2',{chosenDesign:null})],'initial');assert.equal(c.next([order('1')],'initial'),undefined);assert.equal(c.next([order('3'),order('2')],'initial').id,'2');c.mark('2','initial');assert.equal(c.next([order('1'),order('2'),order('3')],'initial').id,'3');
});
test('refresh and shared browser tabs reuse persisted state; off/on does not backfill old orders',()=>{
const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};const a=create(storage,'api');a.enable([],'r1');a.mark('001','r1');const b=create(storage,'api');assert.equal(b.next([order('001')],'r1'),undefined);b.disable();assert.equal(a.read().enabled,false);a.enable([order('001'),order('002')],'r1');assert.equal(a.next([order('002')],'r1'),undefined);
});
test('reset revision can download reused numbers; stale completion cannot mark new order',()=>{
const c=fixture();c.enable([order('001')],'old');assert.equal(c.next([order('001')],'new').id,'001');c.mark('001','old');assert.equal(c.next([order('001')],'new').id,'001');c.mark('001','new');assert.equal(c.next([order('001')],'old'),undefined);assert.equal(c.next([order('001')],'new'),undefined);
});
test('unconfirmed/cancelled/superseded/missing image never auto-download; failures require manual retry',()=>{
for(const extra of [{status:'generating'},{chosenDesign:null},{hasResultImageA:false},{processStatus:'已取消'},{supersededBy:'new'}])assert.equal(!!ready(order('1',extra)),false);
const c=fixture();c.enable([],'r');c.mark('1','r',true);assert.equal(c.next([order('1')],'r'),undefined);assert.deepEqual(c.read().failed,['1']);c.mark('1','r');assert.equal(c.read().failed.length,0);
});
test('short filenames preserve names; filesystem-unsafe characters removed',()=>{
assert.equal(filename('1','王小明'),'001王小明.png');assert.equal(filename('429','巫'),'429巫.png');assert.equal(filename('012',null),'012.png');assert.equal(filename('2','A/B:*?<>|"'),'002A_B_______.png');
});
const fs=require('node:fs'),vm=require('node:vm');
test('admin runner serializes downloads across tabs, continues failures, avoids refresh duplicates',async()=>{
 const source=fs.readFileSync(__dirname+'/admin.js','utf8'),data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 const controller=create(storage,'api');controller.enable([],'initial');const calls=[];let locked=false,active=0,max=0;
 const locks={request:async(name,options,fn)=>{if(locked)return fn(null);locked=true;try{return await fn({});}finally{locked=false;}}};
 function tab(){const ctx={LaserAutoDownload:require('./auto-download'),localStorage:storage,API:'api',key:'auth',orderRevision:'initial',tasks:[order('003'),order('001'),order('002')],navigator:{locks},window:{addEventListener:()=>{}},$:()=>({textContent:''}),load:()=>{},download:async id=>{active++;max=Math.max(max,active);calls.push(id);await new Promise(r=>setTimeout(r,2));active--;return {status:id==='002'?'failed':'triggered'};}};vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('const autoDownload='),source.indexOf("$('width').value")),ctx);return ctx;}
 const a=tab(),b=tab();await Promise.all([a.runAutoDownloads(),b.runAutoDownloads()]);assert.deepEqual(calls,['001','002','003']);assert.equal(max,1);assert.deepEqual(controller.read().failed,['002']);await tab().runAutoDownloads();assert.equal(calls.length,3);
});
