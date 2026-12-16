(async()=>{
 if(!new URLSearchParams(location.search).has('desktop'))return;
 await window.desktopPreferencesReady;
 const api=window.pywebview.api;
 if(!api.check_for_updates)return;
 const check=$('check-updates'),dialog=$('update-dialog'),action=$('update-action'),status=$('update-status');
 $('update-close').onclick=()=>dialog.close();
 check.hidden=false;

 async function run(message,task){
  check.disabled=true;
  action.hidden=true;
  status.textContent=message;
  try{await task();}
  catch{status.textContent='Update failed. Check your connection and try again. You can keep using this version.';}
  finally{check.disabled=false;}
 }
 function offer(label,fn){
  action.textContent=label;
  action.onclick=fn;
  action.hidden=false;
 }
 check.onclick=()=>{
  dialog.showModal();
  run('Checking GitHub for updates…',async()=>{
   const {current,available}=await api.check_for_updates();
   if(!available){status.textContent='Matchup Maker '+current+' is up to date.';return;}
   status.textContent='Version '+available+' is available. You have '+current+'.';
   offer('Download update',()=>run('Downloading and verifying the installer…',async()=>{
    await api.download_update();
    status.textContent='Version '+available+' verified. Matchup Maker will close and Windows Setup will open.';
    offer('Install and close',()=>{
     if(MatchupBatch.busy||assetLoads||document.querySelector('[data-export]:disabled')){
      status.textContent='Wait for the current operation to finish and try again.';return;
     }
     if(MatchupBatch.dirty&&!confirm('Discard unsaved matchup changes and close Matchup Maker to install the update?'))return;
     run('Opening Setup…',()=>api.install_update());
    });
   }));
  });
 };
})();
