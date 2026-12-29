/* Saved matchups own their images and offsets. Export never drives the live editor. */
window.MatchupBatch=(()=>{
 const $=id=>document.getElementById(id);
 let batch=null,editing=null,dirty=false,suppress=false,busy=false,ready=false,cancelled=false,exporting=false;
 const native=new URLSearchParams(location.search).has('desktop');
 let persisted=false;
 let db,lastFingerprint='';
 const copy=value=>JSON.parse(JSON.stringify(value));
 async function browserDB(){
  if(db)return db;
  db=await new Promise((resolve,reject)=>{const r=indexedDB.open('matchup-maker-batches',1);r.onupgradeneeded=()=>r.result.createObjectStore('batches',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return db;
 }
 async function storage(method,value){
  if(native)return value===undefined?window.pywebview.api[method]():window.pywebview.api[method](value);
  const database=await browserDB();
  return new Promise((resolve,reject)=>{
   const write=method==='save_batch'||method==='delete_batch';
   const tx=database.transaction('batches',write?'readwrite':'readonly'),store=tx.objectStore('batches');
   const req=method==='save_batch'?store.put(value):method==='delete_batch'?store.delete(value):method==='load_batch'?store.get(value):store.getAll();
   tx.oncomplete=()=>resolve(method==='list_batches'?req.result.map(b=>({id:b.id,name:b.name,count:b.games.length,updated:b.updated})).sort((a,b)=>b.updated.localeCompare(a.updated)):req.result);
   tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Batch save interrupted'));
  });
 }
 const encodedImages=new WeakMap();
 function imageData(im){
  if(!im)return null;
  if(!encodedImages.has(im))encodedImages.set(im,encodeImage(im));
  return encodedImages.get(im);
 }
 function encodeImage(im){
  if(!im)return null;if(im.src.startsWith('data:image/png;base64,'))return im.src;const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);return c.toDataURL('image/png');
 }
 function capture(){
  if(assetLoads)throw Error('Wait for the team logos to finish loading.');
  const logos={};
  for(const side of ['away','home']){const im=state[side+'Logo'];logos[side]={data:imageData(im),light:imageData(lightLogoVariants.get(im)),identity:logoIdentities.get(im)||'none',placement:logoPlacements.get(im)||null};}
  return {version:1,template:activeTemplate,fields:Object.fromEntries(fields.map(f=>[f,$(f).value])),logoBackdrops:$('logo-backdrops').checked,logos,brand:imageData(state.brand),offsets:layoutEditor.snapshot()};
 }
 async function decode(snapshot){
  if(snapshot.version!==1||!T.templates.some(t=>t.id===snapshot.template))throw Error('This saved matchup uses an unsupported template.');
  const result={...snapshot.fields,logoBackdrops:snapshot.logoBackdrops};
  result.brand=snapshot.brand?await loadImage(snapshot.brand):null;
  for(const side of ['away','home']){
   const saved=snapshot.logos[side],im=saved.data?await loadImage(saved.data):null;
   result[side+'Logo']=im;
   if(im){logoIdentities.set(im,saved.identity);if(saved.placement)logoPlacements.set(im,saved.placement);if(saved.light)lightLogoVariants.set(im,await loadImage(saved.light));}
  }
  return result;
 }
 async function composition(snapshot){
  const decoded=await decode(snapshot),keys={};
  for(const side of ['away','home']){
   const im=decoded[side+'Logo'];keys[side]=snapshot.logos[side].identity;
   decoded[side+'LogoPlacement']=logoPlacement(snapshot.logos[side].placement,snapshot.template);
   if(lightLogoTemplates.has(snapshot.template)&&im&&lightLogoVariants.has(im))decoded[side+'Logo']=lightLogoVariants.get(im);
  }
  return MatchupLayout.compose(T.scene(decoded,snapshot.template),snapshot.template,keys,snapshot.offsets);
 }
 async function scene(snapshot){return (await composition(snapshot)).layers;}
 function thumbnail(layers){
  const small=document.createElement('canvas');small.width=320;small.height=180;
  small.getContext('2d').drawImage(T.draw(T.canvas(),layers),0,0,320,180);
  return small.toDataURL('image/jpeg',.82);
 }
 async function restore(snapshot){
  const decoded=await decode(snapshot);suppress=true;
  try{
   configureSport(snapshot.fields.sport||'BASKETBALL');
   for(const field of fields)if(field!=='sport')$(field).value=snapshot.fields[field]||'';
   for(const side of ['away','home']){state[side+'Logo']=decoded[side+'Logo'];$(side+'Logo').value='';}
   state.brand=decoded.brand;activeTemplate=snapshot.template;$('template-select').value=activeTemplate;
   $('logo-backdrops').checked=!!snapshot.logoBackdrops;$('backplate').checked=false;
   layoutEditor.restore(snapshot.offsets,activeTemplate);render();
  }finally{suppress=false;}
 }
 function changed(){
  const fingerprint=JSON.stringify([activeTemplate,fields.map(f=>$(f).value),$('logo-backdrops').checked,layoutEditor.snapshot(),logoIdentities.get(state.awayLogo),logoIdentities.get(state.homeLogo)]);
  const different=fingerprint!==lastFingerprint;lastFingerprint=fingerprint;
  if(!ready||suppress||!different)return;dirty=true;updateEditorLabel();
 }
 function updateEditorLabel(){
  $('match-save').textContent='Save matchup';
  $('match-state').textContent=dirty?'Unsaved changes':editing?'Saved matchup open':'New matchup';
 }
 function canLeave(){return !dirty||confirm('This matchup has unsaved changes. Discard them and continue?');}
 async function work(fn){
  if(busy)return;busy=true;document.querySelector('main').inert=true;
  try{await fn();}catch(e){$('status').textContent=e.message||String(e);}
  finally{busy=false;document.querySelector('main').inert=false;}
 }
 function batchOption({id,name,updated,count}){
  const option=new Option(`${name} (${count})`,id);
  Object.assign(option.dataset,{name,count,updated:updated||''});
  return option;
 }
 async function persist(next,{keepUndo=false,redraw=true}={}){
  if(!keepUndo)delete next.applyUndo;
  next.updated=new Date().toISOString();
  if(native && next.id===batch.id && persisted){
   const unchanged=new Set(batch.games);
   await storage('save_batch_changes',{...next,games:next.games.map(g=>unchanged.has(g)?g.id:g)});
  }else await storage('save_batch',next);
  const select=$('batch-select');
  for(const option of [...select.options]){
   if(option.value===next.id||(!persisted&&option.value===batch.id))option.remove();
  }
  batch=next;persisted=true;
  select.add(batchOption({...batch,count:batch.games.length}),0);
  select.value=batch.id;$('batch-name').value=batch.name;
  if(redraw){drawQueue();updateEditorLabel();}
 }
 // Only design operations mutate a saved snapshot. Logo data stays immutable.
 function editBatch(designEdit=false){
  return {...batch,games:designEdit?batch.games.map(g=>({...g,snapshot:{...g.snapshot,offsets:copy(g.snapshot.offsets)}})):batch.games.slice()};
 }
 const rows=new WeakMap();
 function drawQueue(){
  $('batch-delete').disabled=!persisted;
  $('batch-queue').replaceChildren();
  for(const game of batch.games){
   const existing=rows.get(game);
   if(existing){existing.classList.toggle('active',game.id===editing);$('batch-queue').append(existing);continue;}
   const row=document.createElement('div');rows.set(game,row);row.className='batch-game'+(game.id===editing?' active':'');
   const open=document.createElement('button');open.className='batch-open';open.dataset.game=game.id;
   const im=document.createElement('img');im.src=game.thumbnail;im.alt='';
   const text=document.createElement('span');text.textContent=game.snapshot.fields.awayName+' vs '+game.snapshot.fields.homeName;
   const meta=document.createElement('small');meta.textContent=game.snapshot.fields.category+' · '+game.snapshot.fields.date; text.append(meta);open.append(im,text);
   open.onclick=()=>work(async()=>{if(!canLeave())return;await restore(game.snapshot);editing=game.id;dirty=false;drawQueue();updateEditorLabel();});
   const actions=document.createElement('div');actions.className='batch-actions';
   const duplicate=document.createElement('button');duplicate.textContent='Duplicate';duplicate.onclick=()=>work(async()=>{
    if(batch.games.length>=200)throw Error('A batch can contain up to 200 games.');
    const next=editBatch(),clone={...game};clone.id=crypto.randomUUID();next.games.push(clone);await persist(next);$('status').textContent='Matchup duplicated.';
   });
   const remove=document.createElement('button');remove.textContent='Remove';remove.onclick=()=>work(async()=>{
    if(!confirm('Remove '+game.snapshot.fields.awayName+' vs '+game.snapshot.fields.homeName+' from this batch?'))return;
    const next=editBatch();next.games=next.games.filter(g=>g.id!==game.id);await persist(next);
    if(editing===game.id){editing=null;dirty=true;drawQueue();updateEditorLabel();}
   });
   actions.append(duplicate,remove);row.append(open,actions);$('batch-queue').append(row);
  }
  if(!batch.games.length){const p=document.createElement('p');p.className='layout-help';p.textContent='Saved games will appear here.';$('batch-queue').append(p);}
  $('batch-export').textContent=`Export all (${batch.games.length})`;$('batch-export').disabled=!batch.games.length;
  $('batch-apply').disabled=!batch.games.length;
  $('batch-undo').disabled=!batch.applyUndo;
 }
 const thumbnailRevision=snapshot=>snapshot.template==='hardwood'?'hardwood-footer-v2':'original';
 async function refresh(all){
  // Refresh cached artwork, preserving saved game data, layout offsets and batch undo.
  const stale=batch.games.filter(g=>g.snapshot.template==='hardwood'&&g.thumbnailRevision!==thumbnailRevision(g.snapshot));
  if(stale.length){
   const next=editBatch(true);
   for(const game of next.games){
    if(!stale.some(g=>g.id===game.id))continue;
    game.thumbnail=thumbnail(await scene(game.snapshot));game.thumbnailRevision=thumbnailRevision(game.snapshot);
   }
   await storage('save_batch',next);batch=next;
  }
  all??=await storage('list_batches');persisted=all.some(b=>b.id===batch.id);
  $('batch-select').replaceChildren(...all.map(batchOption));
  if(!persisted)$('batch-select').add(new Option(batch.name+' (0)',batch.id));
  $('batch-select').value=batch.id;$('batch-name').value=batch.name;drawQueue();updateEditorLabel();
 }
 function emptyBatch(){return {version:1,id:crypto.randomUUID(),name:'This week’s games',updated:new Date().toISOString(),games:[]};}
 async function openBatch(id){
  const next=await storage('load_batch',id);
  if(next.games.length)await restore(next.games[0].snapshot);
  batch=next;editing=next.games[0]?.id||null;dirty=false;
  if(!editing)freshMatch();
  await refresh();
 }
 function confirmDelete(){
  if(!persisted||busy)return;
  // Use the saved summaries so picking a batch never loads it into the editor.
  const picker=$('batch-delete-select');
  picker.replaceChildren(new Option('Choose a batch…',''));
  for(const option of $('batch-select').options){
   const choice=option.cloneNode(true);
   if(choice.value===batch.id)choice.text='Current · '+choice.text;
   const updated=Date.parse(choice.dataset.updated);
   if(Number.isFinite(updated))choice.text+=' · '+new Date(updated).toLocaleString();
   picker.add(choice);
  }
  picker.value='';
  updateDeleteSummary();
  $('batch-delete-dialog').showModal();
 }
 function updateDeleteSummary(){
  const choice=$('batch-delete-select').selectedOptions[0];
  $('batch-delete-confirm').disabled=!choice?.value;
  const summary=$('batch-delete-summary');
  if(!choice?.value){summary.textContent='';return;}
  const {name,count}=choice.dataset;
  summary.textContent=`Delete “${name}” and ${count} saved matchup${count==='1'?'':'s'}?`+
   (choice.value===batch.id&&dirty?' Unsaved changes to the open matchup will also be lost.':'');
 }
 async function deleteBatch(){
  const dialog=$('batch-delete-dialog');
  const id=$('batch-delete-select').value;
  const target=[...$('batch-select').options].find(option=>option.value===id);
  if(!dialog.open||!persisted||!id||!target)return;
  dialog.close();
  const {name}=target.dataset;
  await storage('delete_batch',id);
  target.remove();
  $('status').textContent=`Deleted “${name}”.`;
  if(id!==batch.id)return;
  const remaining=$('batch-select').options[0];
  batch=emptyBatch();persisted=false;
  if(remaining){
   try{await openBatch(remaining.value);}
   catch(error){
    batch=emptyBatch();persisted=false;freshMatch();await refresh();
    throw Error(`Deleted “${name}”. Could not open the next batch. ${error.message}`);
   }
  }else{
   freshMatch();await refresh([]);
  }
 }
 async function saveMatch(){
  const snapshot=capture();
  $('status').textContent='Saving matchup...';
  if(!snapshot.fields.awayName.trim()||!snapshot.fields.homeName.trim())throw Error('Choose or enter both teams before saving.');
  if(!editing&&batch.games.length>=200)throw Error('A batch can contain up to 200 games.');
  const id=editing||crypto.randomUUID(),game={id,snapshot,thumbnail:$('template-thumbnail').toDataURL('image/jpeg',.82),thumbnailRevision:thumbnailRevision(snapshot)},next=editBatch();
  const index=next.games.findIndex(g=>g.id===id);if(index<0)next.games.push(game);else next.games[index]=game;
  await persist(next,{redraw:false});editing=id;dirty=false;drawQueue();updateEditorLabel();$('status').textContent='Matchup saved in '+batch.name+'.';
 }
 const logoElement=name=>['brand_logo','visitor_logo','home_logo','visitor_initials','home_initials'].includes(name);
 function design(snapshot){return {template:snapshot.template,logoBackdrops:snapshot.logoBackdrops,offsets:copy(snapshot.offsets)};}
 async function applyBatch(){
  const options={style:$('apply-style').checked,text:$('apply-text').checked,logos:$('apply-logos').checked};
  if(!Object.values(options).some(Boolean)){$('batch-apply-status').textContent='Choose at least one option.';return;}
  const source=capture(),sourceItems=(await composition(source)).items;
  const next=editBatch(true);
  next.applyUndo={games:batch.games.map(g=>({id:g.id,design:design(g.snapshot),thumbnail:g.thumbnail,thumbnailRevision:g.thumbnailRevision||null}))};
  for(const [index,game] of next.games.entries()){
   $('batch-apply-status').textContent=`Updating ${index+1} of ${next.games.length} matchups…`;
   await new Promise(resolve=>setTimeout(resolve,0));
   const snapshot=game.snapshot,oldTemplate=snapshot.template;
   if(options.style){snapshot.template=source.template;snapshot.logoBackdrops=source.logoBackdrops;}
   const prefix=snapshot.template+':';
   // Preserve this game's positions when changing templates, then replace only chosen groups.
   snapshot.offsets=Object.fromEntries(Object.entries(snapshot.offsets).filter(([key])=>key.startsWith(oldTemplate+':')).map(([key,value])=>[prefix+key.slice(oldTemplate.length+1),value]));
   const targetItems=(await composition(snapshot)).items;
   for(const item of targetItems){
    if(!(logoElement(item.name)?options.logos:options.text))continue;
    const sourceItem=sourceItems.find(i=>i.name===item.name||i.name===item.name.replace('_initials','_logo')||i.name.replace('_initials','_logo')===item.name);
    // Side-based logo keys also support two identical/missing school identities.
    const key=['visitor_logo','home_logo'].includes(item.name)?prefix+item.name:item.key;
    snapshot.offsets[key]=sourceItem?sourceItem.offset.slice():[0,0];
   }
   const result=await composition(snapshot);
   for(const item of result.items)if(Object.hasOwn(snapshot.offsets,item.key))snapshot.offsets[item.key]=item.offset;
   game.thumbnail=thumbnail(result.layers);game.thumbnailRevision=thumbnailRevision(snapshot);
  }
  await persist(next,{keepUndo:true});
  const saved=batch.games.find(g=>g.id===editing);
  const content=s=>({...s,offsets:null});
  const positions=items=>items.map(i=>[i.name,...i.offset]);
  dirty=!saved||JSON.stringify(content(source))!==JSON.stringify(content(saved.snapshot))||JSON.stringify(positions(sourceItems))!==JSON.stringify(positions((await composition(saved.snapshot)).items));
  if(saved&&!dirty)await restore(saved.snapshot);
  updateEditorLabel();
  $('batch-apply-dialog').close();
  $('status').textContent=`Applied to ${batch.games.length} saved matchups. Game details were preserved. Undo batch changes is available until the next saved batch edit.`;
 }
 async function undoBatch(){
  if(!batch.applyUndo||!canLeave())return;
  const next=editBatch(true);
  for(const previous of next.applyUndo.games){
   const game=next.games.find(g=>g.id===previous.id);if(!game)continue;
   Object.assign(game.snapshot,previous.design);game.thumbnail=previous.thumbnail;game.thumbnailRevision=previous.thumbnailRevision;
  }
  await persist(next);
  const saved=batch.games.find(g=>g.id===editing);
  if(saved){await restore(saved.snapshot);dirty=false;updateEditorLabel();}
  $('status').textContent='Batch changes undone.';
 }
 function freshMatch(){
  suppress=true;
  try{
   for(const side of ['away','home']){state[side+'Logo']=null;$(side+'Name').value='';$(side+'Logo').value='';}
   $('date').value='GAME DATE';$('time').value=timeDefault($('sport').value);$('venue').value='';
   layoutEditor.restore({},activeTemplate);$('backplate').checked=false;render();editing=null;dirty=false;
  }finally{suppress=false;}
  drawQueue();updateEditorLabel();
 }
 const blob64=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
 const exportName=(value,limit,fallback)=>String(value||'').replace(/[^a-zA-Z0-9 ()_-]/g,'').replace(/\s+/g,' ').slice(0,limit).trim()||fallback;
 function exportBase(game,index,count){
  const f=game.snapshot.fields,category=f.sport&&f.sport!=='BASKETBALL'?exportName(f.category,32,f.sport):/\bgirls\b/i.test(f.category)?'Girls':/\bboys\b/i.test(f.category)?'Boys':'Basketball';
  return `${String(index+1).padStart(Math.max(2,String(count).length),'0')} - ${category} - ${exportName(f.awayName,48,'Away')} vs ${exportName(f.homeName,48,'Home')}`;
 }
 async function chooseDestination(name){
  if(native){const target=await window.pywebview.api.begin_batch_export(name);if(!target)return null;
   return {path:target.path,write:async(filename,blob)=>window.pywebview.api.write_batch_export(target.token,filename,await blob64(blob)),close:()=>window.pywebview.api.end_batch_export(target.token)};
  }
  if(!window.showDirectoryPicker)throw Error('Use the desktop app for batch folder exports.');
  const parent=await window.showDirectoryPicker({mode:'readwrite'});
  let prefix=exportName(name,70,'Matchups');if(/^(CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])$/i.test(prefix))prefix='Matchups - '+prefix;
  let folder,folderName;
  for(let n=0;n<1000;n++){
   folderName=prefix+(n?` (${n+1})`:'');
   try{await parent.getDirectoryHandle(folderName);continue;}catch(e){if(e.name==='TypeMismatchError')continue;if(e.name!=='NotFoundError')throw e;}
   folder=await parent.getDirectoryHandle(folderName,{create:true});break;
  }
  if(!folder)throw Error('Could not create an export folder.');
  return {path:parent.name+'/'+folderName,write:async(filename,blob)=>{
   const format=filename.split('.').pop().toUpperCase(),subfolder=await folder.getDirectoryHandle(format,{create:true});
   try{await subfolder.getFileHandle(filename);throw Error('An export with this name already exists.');}catch(e){if(e.name!=='NotFoundError')throw e;}
   const handle=await subfolder.getFileHandle(filename,{create:true}),stream=await handle.createWritable();
   try{await stream.write(blob);await stream.close();}catch(e){await stream.abort();throw e;}
  },close:async()=>{}};
 }
 async function runExport(){
  const formats=[...document.querySelectorAll('.batch-formats input:checked')].map(e=>e.value);
  if(!formats.length){$('batch-export-status').textContent='Select at least one format.';return;}
  exporting=true;cancelled=false;$('batch-export-start').disabled=true;$('batch-export-cancel').textContent='Cancel export';
  document.querySelectorAll('.batch-formats input').forEach(e=>e.disabled=true);
  let dest,done=0;const failures=[],games=batch.games.slice(),total=games.length*formats.length;
  try{
   dest=await chooseDestination(batch.name);if(!dest){$('batch-export-status').textContent='Export cancelled.';return;}
   $('batch-progress').hidden=false;$('batch-progress').max=total;$('batch-progress').value=0;
   for(const [index,game] of games.entries()){
    if(cancelled)break;let layers;
    try{layers=await scene(game.snapshot);}catch(e){failures.push(`Game ${index+1}: ${e.message}`);continue;}
    const f=game.snapshot.fields,base=exportBase(game,index,games.length);
    for(const kind of formats){
     if(cancelled)break;
     $('batch-export-status').textContent=`Exporting ${index+1}/${games.length}: ${f.awayName} vs ${f.homeName} (${kind.toUpperCase()})`;
     await new Promise(resolve=>setTimeout(resolve,25));
     try{const blob=await graphicBlob(kind,layers);await dest.write(base+'.'+kind,blob);done++;}
     catch(e){failures.push(`${base}.${kind}: ${e.message}`);}
     $('batch-progress').value=(index*formats.length)+formats.indexOf(kind)+1;
    }
   }
   $('batch-export-status').textContent=`${cancelled?'Stopped':'Finished'}: ${done} of ${total} files exported.\n${dest.path}`+(failures.length?'\n\nCould not export:\n'+failures.join('\n'):'');
  }catch(e){$('batch-export-status').textContent=e.name==='AbortError'?'Export cancelled.':('Export failed: '+e.message);}
  finally{
   if(dest)await dest.close().catch(()=>{});exporting=false;$('batch-export-start').disabled=false;$('batch-export-cancel').textContent='Close';
   document.querySelectorAll('.batch-formats input').forEach(e=>e.disabled=false);
  }
 }
 async function init(){
  try{
   await window.templateReady;await window.teamsReady;await document.fonts.ready;
   if(native&&!window.pywebview?.api)await new Promise(resolve=>window.addEventListener('pywebviewready',resolve,{once:true}));
   if(native)await window.desktopPreferencesReady;
   const all=await storage('list_batches');batch=all.length?await storage('load_batch',all[0].id):emptyBatch();
   if(batch.games.length){await restore(batch.games[0].snapshot);editing=batch.games[0].id;}
   await refresh(all);ready=true;dirty=false;
   for(const id of ['batch-select','batch-name','batch-new','match-new','match-save'])$(id).disabled=false;
   $('match-save').onclick=()=>work(saveMatch);
   $('batch-delete').onclick=confirmDelete;
   $('batch-delete-select').onchange=updateDeleteSummary;
   $('batch-delete-cancel').onclick=()=>$('batch-delete-dialog').close();
   $('batch-delete-confirm').onclick=()=>work(deleteBatch);
   $('batch-apply').onclick=()=>{
    $('apply-style').checked=true;$('apply-text').checked=true;$('apply-logos').checked=false;
    $('batch-apply-summary').textContent=`Apply the current design to all ${batch.games.length} saved matchups in “${batch.name}”?`;
    $('batch-apply-status').textContent='';$('batch-apply-dialog').showModal();
   };
   $('batch-apply-start').onclick=()=>work(async()=>{
    $('batch-apply-start').disabled=true;$('batch-apply-cancel').disabled=true;
    try{await applyBatch();}catch(e){$('batch-apply-status').textContent='Could not apply changes: '+e.message;}
    finally{$('batch-apply-start').disabled=false;$('batch-apply-cancel').disabled=false;}
   });
   $('batch-apply-cancel').onclick=()=>$('batch-apply-dialog').close();
   $('batch-apply-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
   $('batch-undo').onclick=()=>work(undoBatch);
   $('match-new').onclick=()=>work(async()=>{if(canLeave())freshMatch();});
   $('batch-new').onclick=()=>work(async()=>{if(!canLeave())return;const name=prompt('Name this batch:','This week’s games');if(!name?.trim())return;if(name.trim().length>120)throw Error('Use a batch name of 120 characters or fewer.');
    const next=emptyBatch();next.name=name.trim();await persist(next);freshMatch();
   });
   $('batch-name').onchange=()=>work(async()=>{const next=editBatch();next.name=$('batch-name').value.trim();if(!next.name||next.name.length>120){$('batch-name').value=batch.name;throw Error('Enter a batch name (up to 120 characters).');}await persist(next);});
   $('batch-select').onchange=()=>work(async()=>{
    try{if(canLeave())await openBatch($('batch-select').value);}
    finally{$('batch-select').value=batch.id;}
   });
   $('batch-export').onclick=()=>{
    $('batch-export-summary').textContent=`${batch.name} · ${batch.games.length} saved matchups`+(dirty?' · Unsaved editor changes are not included.':'');
    $('batch-export-example').textContent=batch.games.length?`Example: PNG / ${exportBase(batch.games[0],0,batch.games.length)}.png`:'';
    $('batch-export-status').textContent='';$('batch-progress').hidden=true;$('batch-export-dialog').showModal();
   };
   $('batch-export-start').onclick=()=>runExport();
   $('batch-export-cancel').onclick=()=>{if(exporting){cancelled=true;$('batch-export-status').textContent='Stopping after the current file...';}else $('batch-export-dialog').close();};
   $('batch-export-dialog').addEventListener('cancel',e=>{if(exporting){e.preventDefault();cancelled=true;}});
   updateEditorLabel();
  }catch(e){$('status').textContent='Could not open saved batches: '+e.message;}
 }
 const initialized=init();
 return {changed,initialized,capture,scene,get busy(){return busy||exporting;},get dirty(){return dirty;}};
})();
