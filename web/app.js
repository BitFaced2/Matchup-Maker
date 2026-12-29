const $=id=>document.getElementById(id),T=MatchupTemplate;
const fields=['awayName','homeName','awayColor','homeColor','sport','category','date','time','venue'];
const state={awayLogo:null,homeLogo:null,brand:null};let current=[];let assetLoads=0;
// Alternate belongs to the loaded library image, so swaps retain it and uploads do not.
const lightLogoVariants=new WeakMap();
// Optical framing follows the library image through swaps, never a typed school name.
const logoPlacements=new WeakMap();
const logoPlacement=(placements,template)=>placements?.[template==='audio-only'?'hardwood':template];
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
const sports={
 BASKETBALL:{time:'Tip-off',divisions:['Girls','Boys','High school','Varsity','JV']},
 FOOTBALL:{time:'Kickoff',divisions:['Varsity','JV','Freshman','High school']},
 BASEBALL:{time:'First pitch',divisions:['Varsity','JV','Freshman','High school']},
 VOLLEYBALL:{time:'First serve',divisions:['Girls','Boys','Varsity','JV','High school']},
 SOCCER:{time:'Kickoff',divisions:['Girls','Boys','Varsity','JV','High school']},
 WRESTLING:{time:'Match',divisions:['Varsity','JV','Girls','Boys','High school']}
};
const titleCase=s=>s[0]+s.slice(1).toLowerCase();
const timeDefault=sport=>sports[sport].time.toUpperCase()+' TIME';
const venueDefault=sport=>sport==='BASKETBALL'?'HIGH SCHOOL HOOPS':'HIGH SCHOOL '+sport;
function configureSport(sport){
 const old=state.sport||'BASKETBALL';
 const division=$('category').value.replace(' '+old,'');
 $('sport').value=sport;
 const categories=sports[sport].divisions.map(d=>d.toUpperCase()+' '+sport);
 $('category').replaceChildren(...categories.map(c=>new Option(c,c)));
 if(categories.includes(division+' '+sport))$('category').value=division+' '+sport;
 $('time-label').textContent=sports[sport].time+' label';
 if($('time').value===timeDefault(old))$('time').value=timeDefault(sport);
 if($('venue').value===venueDefault(old))$('venue').value=venueDefault(sport);
 document.querySelector('.phase').textContent=titleCase(sport)+' / '+T.templates.length+' templates';
}
for(const sport of Object.keys(sports))$('sport').add(new Option(titleCase(sport),sport));
configureSport('BASKETBALL');
$('sport').oninput=()=>configureSport($('sport').value);
let resolveDesktop;window.desktopPreferencesReady=new Promise(resolve=>{resolveDesktop=resolve;});
let desktopStarted=false;
async function desktopReady(){
 if(!window.pywebview?.api||desktopStarted)return;desktopStarted=true;
 try{layoutEditor.load(await window.pywebview.api.get_layout());const saved=await window.pywebview.api.get_template();if(T.templates.some(t=>t.id===saved)){activeTemplate=saved;$('template-select').value=saved;render();}}catch(e){console.error('Could not load preferences',e);}finally{resolveDesktop();}
}
window.addEventListener('pywebviewready',desktopReady);
if(window.pywebview?.api)desktopReady();
function render(){
 state.logoBackdrops=$('logo-backdrops').checked;
 for(const f of fields)state[f]=$(f).value;
 for(const side of ['away','home']){const select=$(side+'School');if(select){const school=(window.SCHOOL_CATALOG||[]).find(s=>s.name.toLowerCase()===state[side+'Name'].toLowerCase());select.value=school?school.id:'';}}
 const sceneState={...state};
 $('venue').closest('label').hidden=activeTemplate==='audio-only';
 for(const side of ['away','home'])sceneState[side+'LogoPlacement']=logoPlacement(logoPlacements.get(state[side+'Logo']),activeTemplate);
 if(lightLogoTemplates.has(activeTemplate)){
  for(const side of ['away','home']){const logo=state[side+'Logo'];if(logo&&lightLogoVariants.has(logo))sceneState[side+'Logo']=lightLogoVariants.get(logo);}
 }
 const layers=T.scene(sceneState,activeTemplate);
 layoutEditor.setScene(layers,activeTemplate,{away:logoIdentities.get(state.awayLogo)||'none',home:logoIdentities.get(state.homeLogo)||'none'});
 $('template-name').textContent=T.templates.find(t=>t.id===activeTemplate).name.toUpperCase();
 paintLayout();
}
const previewBuffer=T.canvas();
function paintLayout(){
 window.MatchupBatch?.changed();
 current=layoutEditor.apply();
 const image=T.draw(previewBuffer,current);$('template-thumbnail').getContext('2d').drawImage(image,0,0,320,180);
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
 select.onchange=async()=>{const school=(window.SCHOOL_CATALOG||[]).find(s=>s.id===select.value);if(!school)return;assetLoads++;try{const logo=await loadSchoolLogo(school);state[side+'Logo']=logo;$(side+'Name').value=school.name;$(side+'Color').value=school.primary_color;render();$('status').textContent=school.logo?'School loaded. Edit the game details before exporting.':school.name+' has no saved logo. Upload one or use the initials preview.';}catch(e){$('status').textContent='Logo could not be loaded: '+e.message;}finally{assetLoads--;}};
}
for(const f of fields)$(f).addEventListener('input',render);for(const f of ['guides','backplate','logo-backdrops'])$(f).addEventListener('change',render);
for(const side of ['away','home'])$(side+'Logo').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;const url=URL.createObjectURL(file);assetLoads++;try{state[side+'Logo']=await loadImage(url);logoIdentities.set(state[side+'Logo'],'upload:'+file.name+':'+file.size+':'+file.lastModified);render();}catch{$('status').textContent='That image could not be read. Use PNG, JPG, or WebP.';}finally{URL.revokeObjectURL(url);assetLoads--;}});
$('swap').onclick=()=>{[state.awayLogo,state.homeLogo]=[state.homeLogo,state.awayLogo];for(const suffix of ['Name','Color'])[$('away'+suffix).value,$('home'+suffix).value]=[$('home'+suffix).value,$('away'+suffix).value];render();};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'game';
function download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
async function graphicBlob(kind,layers,{plate=false}={}){
 if(kind==='psd')return MatchupPsd.build(layers,{plate});
 const out=T.draw(T.canvas(),layers,{plate});
 if(kind==='gtzip'){
  if(plate)throw Error('Turn off Backplate only to export an editable matchup title.');
  const packed=layers.map(l=>l.type==='image'?{type:'image',name:l.name,box:l.box,data:l.canvas.toDataURL('image/png')}:l);
  const response=await fetch('/api/gtzip',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({layers:packed,thumbnail:out.toDataURL('image/png')})});
  if(!response.ok)throw Error(await response.text());return response.blob();
 }
 return new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('Could not create image')),kind==='jpg'?'image/jpeg':'image/png',.93));
}
async function exportGraphic(kind){
 const buttons=[...document.querySelectorAll('[data-export]')];buttons.forEach(b=>b.disabled=true);
 try{
  if(assetLoads)throw Error('Wait for the team logo to finish loading.');
  render();const plate=$('backplate').checked,layers=current;
  const base=plate?`${activeTemplate}-${slug(state.sport)}-backplate`:`${activeTemplate}_${slug(state.date)}_${slug(state.category)}_${slug(state.awayName)}_vs_${slug(state.homeName)}`;
  $('status').textContent='Building '+kind.toUpperCase()+'...';
  await new Promise(resolve=>setTimeout(resolve,30));
  download(await graphicBlob(kind,layers,{plate}),base+'.'+kind);
  $('status').textContent=kind.toUpperCase()+' exported. Adjustment guides are excluded.';
 }catch(e){$('status').textContent='Export failed: '+e.message;}
 finally{buttons.forEach(b=>b.disabled=false);}
}
document.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>exportGraphic(b.dataset.export));
window.templateReady=(async()=>{if(window.LOCAL_BRAND)try{state.brand=await loadImage(window.LOCAL_BRAND);}catch{}for(const [side,id] of [['away','jackson'],['home','wellston']]){const school=(window.SCHOOL_CATALOG||[]).find(s=>s.id===id);if(school){$(side+'Name').value=school.name;$(side+'Color').value=school.primary_color;state[side+'Logo']=await loadSchoolLogo(school);}}render();})();
