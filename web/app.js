const $=id=>document.getElementById(id),T=MatchupTemplate;
const fields=['awayName','homeName','awayColor','homeColor','category','date','time','venue'];
const state={awayLogo:null,homeLogo:null,brand:null};let current=[];
let activeTemplate='classic';
try{const saved=localStorage.getItem('mm.template');if(T.templates.some(t=>t.id===saved))activeTemplate=saved;}catch{}
const templateCards=[];
for(const template of T.templates){
 const button=document.createElement('button');button.className='template-card';button.dataset.template=template.id;
 button.setAttribute('aria-label',template.name);button.setAttribute('aria-pressed','false');
 const thumbnail=document.createElement('canvas');thumbnail.width=320;thumbnail.height=180;thumbnail.setAttribute('aria-hidden','true');
 const caption=document.createElement('span');caption.textContent=template.name;button.append(thumbnail,caption);
 button.onclick=()=>{activeTemplate=template.id;try{localStorage.setItem('mm.template',activeTemplate);}catch{}render();};
 $('template-picker').append(button);templateCards.push({template,button,thumbnail});
}
function render(){
 for(const f of fields)state[f]=$(f).value;
 for(const side of ['away','home']){const select=$(side+'School');if(select){const school=(window.SCHOOL_CATALOG||[]).find(s=>s.name.toLowerCase()===state[side+'Name'].toLowerCase());select.value=school?school.id:'';}}
 for(const {template,button,thumbnail} of templateCards){
  const layers=T.scene(state,template.id),selected=template.id===activeTemplate;
  button.setAttribute('aria-pressed',String(selected));
  const image=T.draw(T.canvas(),layers);thumbnail.getContext('2d').drawImage(image,0,0,320,180);
  if(selected){current=layers;$('template-name').textContent=template.name.toUpperCase();}
 }
 T.draw($('preview'),current,{plate:$('backplate').checked,guides:$('guides').checked});
}
async function loadImage(url){const im=new Image();im.src=url;await im.decode();return im;}
for(const side of ['away','home']){
 const label=document.createElement('label');label.textContent='School library';const select=document.createElement('select');select.id=side+'School';label.append(select);
 const first=document.createElement('option');first.value='';first.textContent='Choose a school…';select.append(first);
 for(const school of (window.SCHOOL_CATALOG||[]).slice().sort((a,b)=>a.name.localeCompare(b.name))){const option=document.createElement('option');option.value=school.id;option.textContent=school.name+(school.logo?'':' — logo needed');select.append(option);}
 $(side+'Name').parentElement.before(label);
 select.onchange=async()=>{const school=(window.SCHOOL_CATALOG||[]).find(s=>s.id===select.value);if(!school)return;try{const logo=school.logo?await loadImage(school.logo):null;state[side+'Logo']=logo;$(side+'Name').value=school.name;$(side+'Color').value=school.primary_color;render();$('status').textContent=school.logo?'School loaded. Edit the game details before exporting.':school.name+' has no saved logo. Upload one or use the initials preview.';}catch(e){$('status').textContent='Logo could not be loaded: '+e.message;}};
}
for(const f of fields)$(f).addEventListener('input',render);for(const f of ['guides','backplate'])$(f).addEventListener('change',render);
for(const side of ['away','home'])$(side+'Logo').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;const url=URL.createObjectURL(file);try{state[side+'Logo']=await loadImage(url);render();}catch{$('status').textContent='That image could not be read. Use PNG, JPG, or WebP.';}finally{URL.revokeObjectURL(url);}});
$('swap').onclick=()=>{[state.awayLogo,state.homeLogo]=[state.homeLogo,state.awayLogo];for(const suffix of ['Name','Color'])[$('away'+suffix).value,$('home'+suffix).value]=[$('home'+suffix).value,$('away'+suffix).value];render();};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'game';
function download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
async function exportGraphic(kind){const buttons=[...document.querySelectorAll('[data-export]')];buttons.forEach(b=>b.disabled=true);try{render();const out=T.draw(T.canvas(),current,{plate:$('backplate').checked});const base=$('backplate').checked?`${activeTemplate}-backplate`:`${activeTemplate}_${slug(state.date)}_${slug(state.category)}_${slug(state.awayName)}_vs_${slug(state.homeName)}`;
if(kind==='gtzip'){if($('backplate').checked)throw Error('Turn off Backplate only to export an editable matchup title.');$('status').textContent='Building GTZIP…';const layers=current.map(l=>l.type==='image'?{type:'image',name:l.name,box:l.box,data:l.canvas.toDataURL('image/png')}:l);const response=await fetch('/api/gtzip',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({layers,thumbnail:out.toDataURL('image/png')})});if(!response.ok)throw Error(await response.text());download(await response.blob(),base+'.gtzip');$('status').textContent='GTZIP exported.';}else{const blob=await new Promise(resolve=>out.toBlob(resolve,kind==='jpg'?'image/jpeg':'image/png',.93));download(blob,base+'.'+kind);$('status').textContent='Exported at 1920 × 1080. Safe-area guides are excluded.';}}
catch(e){$('status').textContent='Export failed: '+e.message;}finally{buttons.forEach(b=>b.disabled=false);}}
document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>exportGraphic(b.dataset.export));
window.templateReady=(async()=>{if(window.LOCAL_BRAND)try{state.brand=await loadImage(window.LOCAL_BRAND);}catch{}for(const [side,id] of [['away','jackson'],['home','wellston']]){const school=(window.SCHOOL_CATALOG||[]).find(s=>s.id===id);if(school){$(side+'Name').value=school.name;$(side+'Color').value=school.primary_color;state[side+'Logo']=school.logo?await loadImage(school.logo):null;}}render();})();
