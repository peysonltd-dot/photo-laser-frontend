// CISO artwork: original Illustrator artboard is 60 x 60 mm.
const side=1200;
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
async function imageOf(blob){const u=URL.createObjectURL(blob);try{const i=new Image();i.src=u;await i.decode();return i;}finally{URL.revokeObjectURL(u);}}
let framePromise;
async function frameMarkup(){
 if(!framePromise)framePromise=fetch(new URL('./assets/ciso/frame.svg',import.meta.url)).then(r=>{if(!r.ok)throw Error('無法載入活動邊框');return r.text();}).catch(e=>{framePromise=null;throw e;});
 return framePromise;
}
export async function compose(source,format='png'){
 const img=await imageOf(source),c=canvas(img.naturalWidth,img.naturalHeight),ctx=c.getContext('2d');ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height);let x0=c.width,y0=c.height,x1=-1,y1=-1;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=(y*c.width+x)*4,ink=pixels.data[i+3]>127&&pixels.data[i]<128;
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=0;pixels.data[i+3]=ink?255:0;
  if(ink){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
 }
 if(x1<x0)throw Error('線稿沒有可合成的圖案');ctx.putImageData(pixels,0,0);
 const w=x1-x0+1,h=y1-y0+1,trimmed=canvas(w,h);trimmed.getContext('2d').drawImage(c,x0,y0,w,h,0,0,w,h);
 // Match approved CISO layout: portrait centered above the baseline, no rotation or mirroring.
 const scale=Math.min(350/w,455/h),iw=w*scale,ih=h*scale;
 const frame=(await frameMarkup()).replace(/<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="60mm" height="60mm" viewBox="0 0 710 710"><image x="'+(420-iw/2)+'" y="'+(507-ih)+'" width="'+iw+'" height="'+ih+'" xlink:href="'+trimmed.toDataURL('image/png')+'"/><g transform="scale('+(710/170.079)+')">'+frame+'</g></svg>';
 const vector=new Blob([svg],{type:'image/svg+xml'});if(format==='svg')return vector;
 const output=canvas(side,side),out=output.getContext('2d'),ratio=side/710;
 out.fillStyle='white';out.fillRect(0,0,side,side);
 out.drawImage(trimmed,(420-iw/2)*ratio,(507-ih)*ratio,iw*ratio,ih*ratio);
 const overlay=new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 170.079 170.079">'+frame+'</svg>'],{type:'image/svg+xml'});
 out.drawImage(await imageOf(overlay),0,0,side,side);
 const ink=out.getImageData(0,0,side,side);
 for(let i=0;i<ink.data.length;i+=4){const alpha=255-ink.data[i];ink.data[i]=ink.data[i+1]=ink.data[i+2]=0;ink.data[i+3]=alpha;}
 out.putImageData(ink,0,0);
 const png=await new Promise((resolve,reject)=>output.toBlob(b=>b?resolve(b):reject(Error('PNG 輸出失敗')),'image/png'));
 return withDensity(new Uint8Array(await png.arrayBuffer()));
}
// Canvas defaults to 96 dpi. Mark the raster as 20 pixels/mm (508 dpi).
function withDensity(bytes){
 const chunk=new Uint8Array(21),d=new DataView(chunk.buffer);
 d.setUint32(0,9);chunk.set([112,72,89,115],4);d.setUint32(8,20000);d.setUint32(12,20000);chunk[16]=1;
 let crc=0xffffffff;for(const b of chunk.subarray(4,17)){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}d.setUint32(17,~crc);
 const parts=[bytes.subarray(0,8)],v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 for(let p=8;p<bytes.length;){const end=p+12+v.getUint32(p),tag=String.fromCharCode(...bytes.subarray(p+4,p+8));if(tag!=='pHYs')parts.push(bytes.subarray(p,end));if(tag==='IHDR')parts.push(chunk);p=end;}
 return new Blob(parts,{type:'image/png'});
}
