const bundledMessages = [];
let messages = [];
let days = [];
let activeDate = null;
let searchTerm = '';
const $ = id => document.getElementById(id);
const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parseDate(raw) {
  let d = new Date(raw);
  return isNaN(d) ? null : d;
}
function parseWhatsApp(text) {
  const lines = text.replace(/^\uFEFF/,'').split(/\r?\n/);
  const out=[]; let cur=null;
  // Common WhatsApp exports: [8/18/26, 9:43 PM] Sender: message
  const re=/^\[?(\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM|am|pm))\]?\s(.*)$/;
  for(const line of lines){
    const m=line.match(re);
    if(m){
      if(cur) out.push(cur);
      const datePart=m[1].replace(/[.-]/g,'/'), timePart=m[2].toUpperCase().replace(/\s+/g,' ').trim();
      let dt=null;
      const parts=datePart.split('/').map(Number);
      if(parts[0]>31) dt=new Date(parts[0],parts[1]-1,parts[2]);
      else if(parts[2]>31) dt=new Date(parts[2],parts[0]-1,parts[1]);
      else { let y=parts[2]; if(y<100)y+=2000; dt=new Date(y,parts[0]-1,parts[1]); }
      const iso=!isNaN(dt)?`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`:datePart;
      let rest=m[3], sender='System', body=rest;
      // WhatsApp system messages don't have a sender colon; keep them as system entries.
      const colon=rest.indexOf(': ');
      if(colon>0){sender=rest.slice(0,colon);body=rest.slice(colon+2);}
      let time=timePart.replace(/:\d{2}\s/,' '); // remove seconds when present
      cur={date:iso,time,sender,text:body};
    } else if(cur) cur.text += '\n'+line;
  }
  if(cur)out.push(cur);
  return out;
}
function prettyDate(iso, options={weekday:'long',month:'long',day:'numeric',year:'numeric'}) {
 const [y,m,d]=iso.split('-').map(Number);
 return new Date(y,m-1,d).toLocaleDateString(undefined,options);
}
function groupDays() {
 const map=new Map();
 for(const m of messages){if(!map.has(m.date))map.set(m.date,[]);map.get(m.date).push(m);}
 days=[...map.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([date,items])=>({date,items}));
}
function toast(s){const el=$('toast');el.textContent=s;el.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>el.style.display='none',2600);}
function key(date){return 'little-archive-note:'+date;}
function isBookmarked(m,i){try{return localStorage.getItem('little-archive-bookmark:'+m.date+':'+m.time+':'+m.sender+':'+m.text.slice(0,45))==='1'}catch{return false}}
function bookmarkKey(m){return 'little-archive-bookmark:'+m.date+':'+m.time+':'+m.sender+':'+m.text.slice(0,45)}
function renderChapters(){
 $('dayCount').textContent=`· ${days.length}`;
 const filtered=days.filter(d=>!searchTerm||d.items.some(m=>(m.text+' '+m.sender).toLowerCase().includes(searchTerm)));
 $('chapters').innerHTML=filtered.map(d=>{
 const dt=new Date(...d.date.split('-').map((n,i)=>i===1?Number(n)-1:Number(n)));
 return `<button class="chapter ${d.date===activeDate?'active':''}" data-date="${d.date}"><span class="cal"><b>${dt.getDate()}</b>${dt.toLocaleDateString(undefined,{month:'short'})}</span><span class="cinfo"><strong>${escapeHTML(prettyDate(d.date,{weekday:'short',month:'short',day:'numeric'}))}</strong><small>${d.items.length} messages</small></span>${d.date===activeDate?'<span class="dot"></span>':''}</button>`;
 }).join('');
 $('chapters').querySelectorAll('[data-date]').forEach(b=>b.addEventListener('click',()=>{activeDate=b.dataset.date;render();}));
}
function render(){
 renderChapters();
 const day=days.find(d=>d.date===activeDate);
 if(!day){const emptyTitle=messages.length?'No matching messages':'Your story starts here';const emptyText=messages.length?'Try a different search term or clear your search.':'Import your own WhatsApp chat ZIP or chat TXT using the button on the left. Your messages will appear here as daily chapters.';$('content').innerHTML=`<div class="empty"><h3>${emptyTitle}</h3><p>${emptyText}</p><p style="margin-top:18px;font-size:11px">Choose <strong>Import another chat</strong> to get started.</p></div>`;return;}
 const index=days.findIndex(d=>d.date===activeDate);
 const shown=day.items.map((m,i)=>({...m,originalIndex:i})).filter(m=>!searchTerm||(m.text+' '+m.sender).toLowerCase().includes(searchTerm));
 const n=day.items.length;
 let body=`<header class="chapter-head"><div class="eyebrow">Chapter ${String(index+1).padStart(2,'0')} · ${prettyDate(activeDate,{month:'long',year:'numeric'})}</div><h2>${escapeHTML(prettyDate(activeDate))}</h2><div class="subtitle">${n} messages <span></span>${new Set(day.items.map(m=>m.sender).filter(s=>s!=='System')).size} participants <span></span>${searchTerm?`${shown.length} matches`: 'In the order they happened'}</div><div class="chapter-nav"><button class="navbtn" id="prev" ${index===0?'disabled':''}>← Previous day</button><button class="navbtn" id="next" ${index===days.length-1?'disabled':''}>Next day →</button></div></header>`;
 if(!shown.length) body+='<div class="empty"><p>No messages on this day match your search.</p></div>';
 else {
 body+='<div class="messages">';
 for(const m of shown){
   if(m.sender==='System'){
     body+=`<div class="system">${escapeHTML(m.text)}</div>`;continue;
   }
   const mine=/^(You|Me)$/i.test(m.sender);
   const saved=isBookmarked(m,m.originalIndex);
   body+=`<article class="msg ${mine?'mine':''}"><div class="sender">${escapeHTML(m.sender)}</div><div class="bubble">${escapeHTML(m.text)}</div><div class="msgfoot"><button class="bookmark ${saved?'saved':''}" title="${saved?'Remove bookmark':'Bookmark message'}" data-bookmark="${m.originalIndex}">${saved?'★':'☆'}</button><span>${escapeHTML(m.time)}</span></div></article>`;
 }
 body+='</div>';
 }
 body+=`<section class="notes"><label for="dayNote">A note to yourself</label><p>Private reflections for this day, saved only in this browser.</p><textarea id="dayNote" placeholder="What do you want to remember about this day?"></textarea><div class="note-status" id="noteStatus">Saved locally on this device</div></section>`;
 $('content').innerHTML=body;
 $('prev')?.addEventListener('click',()=>{activeDate=days[index-1].date;render();window.scrollTo(0,0)});
 $('next')?.addEventListener('click',()=>{activeDate=days[index+1].date;render();window.scrollTo(0,0)});
 $('content').querySelectorAll('[data-bookmark]').forEach(b=>b.addEventListener('click',()=>{
   const m=day.items[Number(b.dataset.bookmark)],k=bookmarkKey(m);
   try{if(localStorage.getItem(k)==='1'){localStorage.removeItem(k);toast('Bookmark removed');}else{localStorage.setItem(k,'1');toast('Message bookmarked');}render();}
   catch{toast('Browser storage is unavailable');}
 }));
 const note=$('dayNote');
 try{note.value=localStorage.getItem(key(activeDate))||'';}catch{}
 note.addEventListener('input',()=>{try{localStorage.setItem(key(activeDate),note.value);$('noteStatus').textContent='Saved just now';}catch{$('noteStatus').textContent='Could not save note in this browser';}});
}
function loadMessages(newMessages,name){
 if(!newMessages.length){toast('No messages found in that file. Try the WhatsApp chat.txt export.');return;}
 messages=newMessages;groupDays();activeDate=days[0]?.date;searchTerm='';$('search').value='';render();toast(`Imported ${messages.length.toLocaleString()} messages from ${name}`);
}
$('search').addEventListener('input',e=>{searchTerm=e.target.value.trim().toLowerCase();renderChapters();const d=days.find(d=>d.date===activeDate);if(searchTerm&&d&&!d.items.some(m=>(m.text+' '+m.sender).toLowerCase().includes(searchTerm))){const first=days.find(d=>d.items.some(m=>(m.text+' '+m.sender).toLowerCase().includes(searchTerm)));if(first)activeDate=first.date;}render();});
$('clearSearch').addEventListener('click',()=>{$('search').value='';searchTerm='';render();});
$('fileInput').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.name.toLowerCase().endsWith('.txt')){loadMessages(parseWhatsApp(await file.text()),file.name);}
  else if(file.name.toLowerCase().endsWith('.zip')){
   if(!window.JSZip){toast('ZIP support needs an internet connection to load its helper. Try extracting chat.txt and importing it.');return;}
   const zip=await JSZip.loadAsync(file);
   const entries=Object.values(zip.files).filter(f=>!f.dir&&/\.(txt|md)$/i.test(f.name));
   if(!entries.length){toast('Could not find a .txt or .md chat export inside this ZIP.');return;}
   const preferred=entries.find(f=>/chat\.txt$/i.test(f.name))||entries.find(f=>/chat\.md$/i.test(f.name))||entries[0];
   let text=await preferred.async('string');
   if(preferred.name.toLowerCase().endsWith('.md')) {
    // Markdown export: parse date headings and sender/time lines, preserving body text.
    const lines=text.split(/\r?\n/),out=[];let date='',cur=null;
    const heading=/^##\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/;
    const row=/^\[(\d{1,2}:\d{2}\s?[APMapm]{2})\]\s+(?:\*\*(.+?):\*\*\s*)?(.*)$/;
    for(const line of lines){const h=line.match(heading);if(h){if(cur)out.push(cur);cur=null;date=new Date(h[1]).toISOString().slice(0,10);continue;}
     const r=line.match(row);if(r){if(cur)out.push(cur);cur={date,time:r[1],sender:r[2]||'System',text:r[3]||''};}
     else if(cur&&line.trim()&&!/^---+$/.test(line)&&!/^>\s/.test(line))cur.text+=(cur.text?'\n':'')+line.replace(/^\s*/,'').replace(/\*\*/g,'').replace(/^>\s?/,'').replace(/^_\s*|\s*_$/g,'');
    }if(cur)out.push(cur);loadMessages(out,preferred.name);
   } else loadMessages(parseWhatsApp(text),preferred.name);
  }else toast('Please choose a WhatsApp ZIP or TXT export.');
 }catch(err){console.error(err);toast('Could not read that file. Check that it is a WhatsApp export ZIP.');}
 e.target.value='';
});
groupDays();activeDate=days[0]?.date;render();
