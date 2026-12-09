// Touch-only name entry. Single-syllable candidates from McBopomofo (MIT).
let dictionaryPromise;
function dictionary(){return dictionaryPromise ||= fetch('assets/ciso/zhuyin.json').then(r=>{if(!r.ok)throw Error('注音字庫載入失敗，請重試');return r.json();}).catch(e=>{dictionaryPromise=null;throw e;});}
window.createNameKeyboard=async function(host,initial,onChange){
 const dict=await dictionary();let value=initial||'',reading='',mode='zh',upper=true,page=0;
 const box=document.createElement('div');box.className='name-keyboard';const display=document.createElement('input');display.readOnly=true;display.inputMode='none';display.setAttribute('aria-label','姓名');display.placeholder='請使用下方鍵盤輸入姓名';
 const composition=document.createElement('p');composition.className='composition';composition.setAttribute('aria-live','polite');const candidates=document.createElement('div');candidates.className='name-candidates';const keys=document.createElement('div');keys.className='name-keys';const controls=document.createElement('div');controls.className='name-controls';
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;}
 function change(){display.value=value;onChange(value,!!reading);}
 function append(char){if(Array.from(value).length<40)value+=char;reading='';page=0;paint();}
 function press(char){if(mode==='en'){append(upper?char.toUpperCase():char);return;}if('ˊˇˋ˙'.includes(char)){reading=reading.replace(/[ˊˇˋ˙]/g,'')+char;}else if(char===' '){reading=reading.replace(/[ˊˇˋ˙]/g,'');}else if(reading.length<4){reading+=char;}page=0;paint();}
 function paint(){change();composition.textContent=reading?'注音：'+reading:(mode==='zh'?'':'請輸入英文姓名');composition.hidden=!composition.textContent;candidates.replaceChildren();const options=dict[reading]||[];for(const c of options.slice(page*8,page*8+8))candidates.append(button(c,()=>append(c)));if(reading&&!options.length)candidates.textContent='請完成注音與聲調，或按刪除修正';if(options.length>8){const prev=button('上一頁',()=>{page--;paint();});prev.disabled=page===0;const next=button('下一頁',()=>{page++;paint();});next.disabled=(page+1)*8>=options.length;candidates.append(prev,document.createTextNode(`${page+1}/${Math.ceil(options.length/8)}`),next);}

 keys.replaceChildren();keys.dataset.mode=mode;
 const layout=mode==='zh'?['ㄅㄉˇˋㄓˊ˙ㄚㄞㄢㄦ','ㄆㄊㄍㄐㄔㄗㄧㄛㄟㄣ','ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ','ㄈㄌㄏㄒㄖㄙㄩㄝㄡㄥ']:['qwertyuiop','asdfghjkl','zxcvbnm'];
 function removeLast(){if(reading)reading=Array.from(reading).slice(0,-1).join('');else value=Array.from(value).slice(0,-1).join('');page=0;paint();}
 layout.forEach((row,index)=>{const line=document.createElement('div');for(const c of row)line.append(button(mode==='en'&&upper?c.toUpperCase():c,()=>press(c)));if(index===0){const del=button('⌫ 刪除',removeLast);del.className='name-delete';del.title='刪除前一個字或注音';line.append(del);}keys.append(line);});
 controls.replaceChildren();controls.append(button(mode==='zh'?'切換英文':'切換注音',()=>{mode=mode==='zh'?'en':'zh';reading='';page=0;paint();}));
 const space=button('空白鍵',()=>{if(mode==='zh'&&reading)press(' ');else append(' ');});space.className='name-space';controls.append(space,button('清空',()=>{value='';reading='';page=0;paint();}));
 if(mode==='en')controls.append(button(upper?'小寫':'大寫',()=>{upper=!upper;paint();}),button('-',()=>append('-')),button("'",()=>append("'")));
 }

 box.append(display,composition,candidates,keys,controls);host.append(box);paint();return {get value(){return value;},get composing(){return !!reading;}};
};
