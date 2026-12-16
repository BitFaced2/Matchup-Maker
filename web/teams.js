// Custom entries are local. Saved matchups still embed their own copy of the logo.
window.teamsReady=(async()=>{
 const native=new URLSearchParams(location.search).has('desktop');
 let db;
 async function storage(team){
  if(native){
   await window.desktopPreferencesReady;
   return team?window.pywebview.api.add_team(team):window.pywebview.api.list_teams();
  }
  if(!db)db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('matchup-maker-teams',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('teams',{keyPath:'id'});
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error);
  });
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('teams',team?'readwrite':'readonly'),store=tx.objectStore('teams');
   const req=team?store.add(team):store.getAll();
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=()=>reject(tx.error||Error('Team storage unavailable.'));
  });
 }
 function register(team){
  window.SCHOOL_CATALOG.push(team);
  for(const side of ['away','home']){
   const select=$(side+'School');
   const before=[...select.options].find(o=>o.value&&o.text.localeCompare(team.name)>0);
   select.add(new Option(team.name,team.id),before||null);
  }
 }
 async function logoData(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Use a PNG, JPEG or WebP logo.');
  const url=URL.createObjectURL(file);
  try{
   const image=await loadImage(url);
   const scale=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
   return canvas.toDataURL('image/png');
  }finally{URL.revokeObjectURL(url);}
 }
 try{
  for(const team of await storage())register(team);
  $('add-team').disabled=false;
 }catch(e){$('status').textContent='Could not open the team library. '+e.message;return;}
 const dialog=$('team-dialog');
 $('add-team').onclick=()=>{$('team-form').reset();$('team-error').textContent='';dialog.showModal();};
 $('team-cancel').onclick=()=>dialog.close();
 dialog.oncancel=e=>{if($('team-submit').disabled)e.preventDefault();};
 $('team-form').onsubmit=async e=>{
  e.preventDefault();
  const name=$('team-name').value.trim().replace(/\s+/g,' ');
  $('team-submit').disabled=$('team-cancel').disabled=true;
  try{
   if(!name)throw Error('Enter a team name.');
   if(window.SCHOOL_CATALOG.some(s=>s.name.toLowerCase()===name.toLowerCase()))throw Error('This team name is already in the library.');
   const team={id:'custom-'+crypto.randomUUID(),name,primary_color:$('team-color').value,logo:await logoData($('team-logo').files[0])};
   await storage(team);
   register(team);dialog.close();
   $('status').textContent=name+' added to both school lists.';
  }catch(error){$('team-error').textContent=error.message;}
  finally{$('team-submit').disabled=$('team-cancel').disabled=false;}
 };
})();
