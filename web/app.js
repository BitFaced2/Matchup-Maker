const $=id=>document.getElementById(id),T=MatchupTemplate;
const fields=['awayName','homeName','awayColor','homeColor','category','date','time','venue'];
const state={awayLogo:null,homeLogo:null,brand:null};let current=[];
// Alternate belongs to the loaded library image, so swaps retain it and uploads do not.
const lightLogoVariants=new WeakMap();
// Optical framing follows the library image through swaps, never a typed school name.
const logoPlacements=new WeakMap();
const logoIdentities=new WeakMap();
const layoutEditor=MatchupLayout.create({onChange:paintLayout});
const lightLogoTemplates=new Set(['baseline','courtline']);
let activeTemplate='classic';
try{let saved=localStorage.getItem('mm.template');if(saved==='after-hours')saved='hardwood';if(T.templates.some(t=>t.id===saved))activeTemplate=saved;}catch{}
for(const template of T.templates){
 const option=document.createElement('option');option.value=template.id;option.textContent=template.name;$('template-select').append(option);
}
$('template-select').value=activeTemplate;
$('template-select').onchange=()=>{activeTemplate=$('template-select').value;try{localStorage.setItem('mm.template',activeTemplate);}catch{}if(window.pywebview?.api)window.pywebview.api.set_template(activeTemplate).catch(console.error);render();};
async function desktopReady(){
 if(!window.pywebview?.api)return;
 document.querySelector('.phase').textContent=`Basketball / ${T.templates.length} templates`;
 try{layoutEditor.load(await window.pywebview.api.get_layout());const saved=await window.pywebview.api.get_template();if(T.templates.some(t=>t.id===saved)){activeTemplate=saved;$('template-select').value=saved;render();}}catch(e){console.error('Could not load preferences',e);}
}
window.addEventListener('pywebviewready',desktopReady);
if(window.pywebview?.api)desktopReady();
function render(){
 state.logoBackdrops=$('logo-backdrops').checked;
 for(const f of fields)state[f]=$(f).value;
 for(const side of ['away','home']){const select=$(side+'School');if(select){const school=(window.SCHOOL_CATALOG||[]).find(s=>s.name.toLowerCase()===state[side+'Name'].toLowerCase());select.value=school?school.id:'';}}
 const sceneState={...state};
 for(const side of ['away','home'])sceneState[side+'LogoPlacement']=logoPlacements.get(state[side+'Logo'])?.[activeTemplate];
 if(lightLogoTemplates.has(activeTemplate)){
  for(const side of ['away','home']){const logo=state[side+'Logo'];if(logo&&lightLogoVariants.has(logo))sceneState[side+'Logo']=lightLogoVariants.get(logo);}
 }
 const layers=T.scene(sceneState,activeTemplate);
 layoutEditor.setScene(layers,activeTemplate,{away:logoIdentities.get(state.awayLogo)||'none',home:logoIdentities.get(state.homeLogo)||'none'});
 $('template-name').textContent=T.templates.find(t=>t.id===activeTemplate).name.toUpperCase();
 paintLayout();
}
function paintLayout(){
 current=layoutEditor.apply();
 const image=T.draw(T.canvas(),current);$('template-thumbnail').getContext('2d').drawImage(image,0,0,320,180);
 T.draw($('preview'),current,{plate:$('backplate').checked,guides:$('guides').checked});
 layoutEditor.draw();
}
async function loadImage(url){const im=new Image();im.src=url;await im.decode();return im;}
async function loadSchoolLogo(school){
 const logo=school.logo?await loadImage(school.logo):null;
 if(logo)logoIdentities.set(logo,school.id);
 if(logo&&school.logo_placement)logoPlacements.set(logo,school.logo_placement);
 if(logo&&school.id==='jackson'&&school.logo_light){lightLogoVariants.set(logo,await loadImage(school.logo_light));}
 return logo;
}
for(const side of ['away','home']){
 const label=document.createElement('label');label.textContent='School library';const select=document.createElement('select');select.id=side+'School';label.append(select);
 const first=document.createElement('option');first.value='';first.textContent='Choose a school…';select.append(first);
 for(const school of (window.SCHOOL_CATALOG||[]).slice().sort((a,b)=>a.name.localeCompare(b.name))){const option=document.createElement('option');option.value=school.id;option.textContent=school.name+(school.logo?'':' — logo needed');select.append(option);}
 $(side+'Name').parentElement.before(label);
 select.onchange=async()=>{const school=(window.SCHOOL_CATALOG||[]).find(s=>s.id===select.value);if(!school)return;try{const logo=await loadSchoolLogo(school);state[side+'Logo']=logo;$(side+'Name').value=school.name;$(side+'Color').value=school.primary_color;render();$('status').textContent=school.logo?'School loaded. Edit the game details before exporting.':school.name+' has no saved logo. Upload one or use the initials preview.';}catch(e){$('status').textContent='Logo could not be loaded: '+e.message;}};
}
for(const f of fields)$(f).addEventListener('input',render);for(const f of ['guides','backplate','logo-backdrops'])$(f).addEventListener('change',render);
for(const side of ['away','home'])$(side+'Logo').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;const url=URL.createObjectURL(file);try{state[side+'Logo']=await loadImage(url);logoIdentities.set(state[side+'Logo'],'upload:'+file.name+':'+file.size+':'+file.lastModified);render();}catch{$('status').textContent='That image could not be read. Use PNG, JPG, or WebP.';}finally{URL.revokeObjectURL(url);}});
$('swap').onclick=()=>{[state.awayLogo,state.homeLogo]=[state.homeLogo,state.awayLogo];for(const suffix of ['Name','Color'])[$('away'+suffix).value,$('home'+suffix).value]=[$('home'+suffix).value,$('away'+suffix).value];render();};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'game';
function download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
async function exportGraphic(kind){const buttons=[...document.querySelectorAll('[data-export]')];buttons.forEach(b=>b.disabled=true);try{render();const out=T.draw(T.canvas(),current,{plate:$('backplate').checked});const base=$('backplate').checked?`${activeTemplate}-backplate`:`${activeTemplate}_${slug(state.date)}_${slug(state.category)}_${slug(state.awayName)}_vs_${slug(state.homeName)}`;
if(kind==='psd'){const layers=current,plate=$('backplate').checked;$('status').textContent='Building PSD...';await new Promise(resolve=>setTimeout(resolve,30));download(MatchupPsd.build(layers,{plate}),base+'.psd');$('status').textContent=plate?'PSD backplate exported.':'PSD exported with separate artwork and editable text layers.';}else if(kind==='gtzip'){if($('backplate').checked)throw Error('Turn off Backplate only to export an editable matchup title.');$('status').textContent='Building GTZIP…';const layers=current.map(l=>l.type==='image'?{type:'image',name:l.name,box:l.box,data:l.canvas.toDataURL('image/png')}:l);const response=await fetch('/api/gtzip',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({layers,thumbnail:out.toDataURL('image/png')})});if(!response.ok)throw Error(await response.text());download(await response.blob(),base+'.gtzip');$('status').textContent='GTZIP exported.';}else{const blob=await new Promise(resolve=>out.toBlob(resolve,kind==='jpg'?'image/jpeg':'image/png',.93));download(blob,base+'.'+kind);$('status').textContent='Exported at 1920 × 1080. Safe-area guides are excluded.';}}
catch(e){$('status').textContent='Export failed: '+e.message;}finally{buttons.forEach(b=>b.disabled=false);}}
document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>exportGraphic(b.dataset.export));
window.templateReady=(async()=>{if(window.LOCAL_BRAND)try{state.brand=await loadImage(window.LOCAL_BRAND);}catch{}for(const [side,id] of [['away','jackson'],['home','wellston']]){const school=(window.SCHOOL_CATALOG||[]).find(s=>s.id===id);if(school){$(side+'Name').value=school.name;$(side+'Color').value=school.primary_color;state[side+'Logo']=await loadSchoolLogo(school);}}render();})();
