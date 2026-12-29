/* Layout adjustments operate on shared scene layers, never on export-only pixels. */
window.MatchupLayout = (() => {
  const names={brand_logo:'TMS logo',brand_caption:'Brand caption',sport_heading:'Sport heading',competition:'Competition',visitor_logo:'Left team logo',home_logo:'Right team logo',visitor_name:'Left team name',home_name:'Right team name',visitor_initials:'Left team initials',home_initials:'Right team initials',versus:'VS',game_date:'Date',tipoff_time:'Time',event_venue:'Event / venue'};
  // Interior rectangles stay clear of angled borders, neighboring panels and footer rows.
  const zones={
    hardwood:{brand_logo:[76,70,270,230],sport_heading:[282,74,1250,228],competition:[1376,80,1824,204],visitor_logo:[100,254,846,776],home_logo:[1074,254,1820,776],visitor_name:[96,798,854,872],home_name:[1056,798,1814,872],versus:[906,496,1014,584],game_date:[100,910,930,963],tipoff_time:[990,910,1820,963]},
    classic:{brand_logo:[64,54,240,176],sport_heading:[284,54,1200,140],brand_caption:[284,144,1190,187],competition:[1220,65,1856,168],visitor_logo:[90,258,824,640],home_logo:[1096,258,1830,640],visitor_name:[90,648,864,792],home_name:[1056,648,1830,792],versus:[910,432,1010,506],game_date:[100,866,928,945],tipoff_time:[992,866,1820,945],event_venue:[100,953,1820,1014]},
    baseline:{brand_logo:[74,60,230,174],sport_heading:[276,98,1350,208],competition:[276,54,1350,94],game_date:[1370,64,1840,128],tipoff_time:[1370,130,1840,188],visitor_logo:[1460,276,1830,530],home_logo:[1460,606,1830,860],visitor_name:[100,294,1400,520],home_name:[100,624,1400,850],versus:[100,550,1400,584],event_venue:[80,932,1840,1018]},
    fastbreak:{brand_logo:[1640,54,1856,216],sport_heading:[64,98,1600,230],competition:[64,54,1600,96],visitor_logo:[90,280,824,704],home_logo:[1110,280,1830,704],visitor_name:[80,712,830,866],home_name:[1090,712,1840,866],versus:[890,452,1020,550],game_date:[80,912,920,974],tipoff_time:[1000,912,1840,974],event_venue:[80,985,1840,1040]},
    pulse:{brand_logo:[1640,54,1856,210],sport_heading:[64,98,1600,214],competition:[64,54,1600,94],visitor_logo:[158,292,786,692],home_logo:[1134,292,1762,692],visitor_name:[82,714,864,818],home_name:[1058,714,1840,818],versus:[906,477,1014,566],game_date:[88,920,930,984],tipoff_time:[990,920,1840,984],event_venue:[88,990,1840,1026]},
    alloy:{brand_logo:[64,58,266,214],sport_heading:[540,100,1380,200],competition:[580,54,1340,98],visitor_logo:[200,308,780,656],home_logo:[1140,308,1720,656],visitor_name:[162,722,868,810],home_name:[1052,722,1758,810],versus:[915,461,1005,533],game_date:[224,916,924,979],tipoff_time:[996,916,1696,979],event_venue:[224,980,1696,1018]},
    orbit:{brand_logo:[64,54,264,214],sport_heading:[320,108,1600,216],competition:[320,54,1600,102],visitor_logo:[110,252,842,740],home_logo:[1078,252,1810,740],visitor_name:[108,764,852,848],home_name:[1068,764,1812,848],versus:[913,466,1007,540],game_date:[276,930,930,982],tipoff_time:[990,930,1644,982],event_venue:[276,991,1644,1026]},
    rivalry:{brand_logo:[1630,54,1856,218],sport_heading:[64,96,1590,216],competition:[64,54,1590,94],visitor_logo:[252,336,700,648],home_logo:[1220,336,1668,648],visitor_name:[96,796,836,864],home_name:[1084,796,1824,864],versus:[914,465,1008,550],game_date:[80,932,930,986],tipoff_time:[990,932,1840,986],event_venue:[80,993,1840,1032]},
    courtline:{brand_logo:[74,62,242,174],sport_heading:[284,100,1856,212],competition:[284,54,1856,96],visitor_logo:[160,306,800,700],home_logo:[1120,306,1760,700],visitor_name:[150,724,810,810],home_name:[1110,724,1770,810],versus:[918,480,1002,538],game_date:[80,928,930,986],tipoff_time:[990,928,1840,986],event_venue:[80,991,1840,1026]},
    spotlight:{brand_logo:[64,64,270,216],sport_heading:[300,122,1620,246],competition:[300,64,1620,114],visitor_logo:[286,332,674,654],home_logo:[1246,332,1634,654],visitor_name:[98,768,862,858],home_name:[1058,768,1822,858],versus:[900,456,1020,550],game_date:[100,920,930,984],tipoff_time:[990,920,1820,984],event_venue:[100,991,1820,1032]}
  };
  zones['audio-only']={...zones.hardwood,game_date:[100,910,675,985],tipoff_time:[1245,910,1820,985]};
  const storageKey='mm.layout.v1';
  const probe=document.createElement('canvas').getContext('2d');
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  function clean(value){
    const result=Object.create(null);
    if(!value||Array.isArray(value)||typeof value!=='object')return result;
    for(const [key,v] of Object.entries(value).slice(0,2000))if(key.length<240&&Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))result[key]=[clamp(v[0],-1920,1920),clamp(v[1],-1080,1080)];
    return result;
  }
  function bounds(l){
    if(l.type==='image')return l.box.slice();
    probe.font=`${l.weight} ${l.size}px ${l.font}`;probe.textBaseline='top';probe.textAlign=l.align;
    const m=probe.measureText(l.value),anchor=l.x+(l.align==='center'?l.w/2:l.align==='right'?l.w:0);
    return [anchor-m.actualBoundingBoxLeft,l.y-m.actualBoundingBoxAscent,anchor+m.actualBoundingBoxRight,l.y+m.actualBoundingBoxDescent];
  }
  function compose(base,template,identities,saved){
      const items=[];
      const layers=base.map(l=>{
        if(!((l.type==='text'&&l.value)||(l.type==='image'&&['brand_logo','visitor_logo','home_logo'].includes(l.name)&&l.box)))return l;
        const ink=bounds(l),alias=l.name.replace('_initials','_logo');
        let region=(l.moveRegion||zones[template]?.[alias]||[ink[0]-24,ink[1]-12,ink[2]+24,ink[3]+12]).slice();
        // Keep the original placement valid, even for fitted long names or optical logo offsets.
        region=region.map((v,i)=>i<2?Math.max(0,Math.min(v,ink[i])):Math.min(i===2?1920:1080,Math.max(v,ink[i])));
        const role=l.name.startsWith('visitor_')?'away':l.name.startsWith('home_')?'home':null;
        const sideKey=`${template}:${l.layoutKey||l.name}`;
        const key=l.name.endsWith('_logo')&&role&&!Object.hasOwn(saved,sideKey)?`${template}:school-logo:${identities[role]}`:sideKey,requested=saved[key]||[0,0];
        const dx=clamp(requested[0],region[0]-ink[0],region[2]-ink[2]),dy=clamp(requested[1],region[1]-ink[1],region[3]-ink[3]);
        let adjusted=l;
        if(dx||dy){
          if(l.type==='text'){
            // Tighten the alignment box without changing its anchor; GT requires nonnegative coordinates.
            probe.font=`${l.weight} ${l.size}px ${l.font}`;
            const width=probe.measureText(l.value).width;
            const x=l.x+(l.align==='center'?(l.w-width)/2:l.align==='right'?l.w-width:0);
            adjusted={...l,x:x+dx,y:l.y+dy,w:width};
          }else{
            const canvas=MatchupTemplate.canvas();canvas.getContext('2d').drawImage(l.canvas,dx,dy);
            adjusted={...l,canvas,box:l.box.map((v,i)=>v+(i%2?dy:dx))};
          }
        }
        // Center marks use the panel interior for text and the intended logo anchor for images.
        let center=l.type==='image'?[(ink[0]+ink[2])/2,(ink[1]+ink[3])/2]:[(region[0]+region[2])/2,(region[1]+region[3])/2];
        if(template==='hardwood'||template==='audio-only'){
          if(l.name==='visitor_logo')center=[414,540];
          if(l.name==='home_logo')center=[1506,540];
        }
        items.push({name:l.name,key,region,center,ink:ink.map((v,i)=>v+(i%2?dy:dx)),offset:[dx,dy],baseInk:ink});
        return adjusted;
      });
      return {layers,items};
  }
  function create({onChange}){
    const $=id=>document.getElementById(id),overlay=$('layout-overlay'),picker=$('layout-element');
    let saved={},base=[],items=[],template='',identities={},selected='',drag=null,saveTimer,writeQueue=Promise.resolve();
    const history=new Map();
    try{saved=clean(JSON.parse(localStorage.getItem(storageKey)));}catch{}
    const enabled=()=>$('adjust-layout').checked&&!$('backplate').checked;
    function persist(){
      try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{}
      if(window.pywebview?.api){const snapshot=JSON.parse(JSON.stringify(saved));writeQueue=writeQueue.then(()=>window.pywebview.api.set_layout(snapshot)).catch(()=>{$('status').textContent='Layout changed, but could not save it for next time.';});}
    }
    function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,180);}
    function remember(){
      const stack=history.get(template)||[];
      stack.push(Object.fromEntries(Object.entries(saved).filter(([key])=>key.startsWith(template+':')).map(([key,value])=>[key,value.slice()])));
      if(stack.length>100)stack.shift();history.set(template,stack);
    }
    function undo(){
      endDrag();const previous=history.get(template)?.pop();if(!previous)return;
      for(const key of Object.keys(saved))if(key.startsWith(template+':'))delete saved[key];
      Object.assign(saved,previous);onChange();clearTimeout(saveTimer);persist();
    }
    function keyFor(l){
      const role=l.name.startsWith('visitor_')?'away':l.name.startsWith('home_')?'home':null;
      // Each school's logo corrections follow the artwork, including when sides are swapped.
      return `${template}:${l.name.endsWith('_logo')&&role?'school-logo:'+identities[role]:l.name}`;
    }
    function setScene(layers,id,keys){base=layers;template=id;identities=keys;}
    function apply(){
      const result=compose(base,template,identities,saved);items=result.items;
      if(!items.some(i=>i.name===selected))selected='';
      return result.layers;
    }
    function updateControls(){
      const options=items.map(i=>i.name).join('|');
      if(picker.dataset.options!==options){picker.replaceChildren(new Option('Select an element',''),...items.map(i=>new Option(names[i.name]||i.name,i.name)));picker.dataset.options=options;}
      picker.value=selected;
      const item=items.find(i=>i.name===selected);
      for(const [axis,index] of [['x',0],['y',1]]){
        const input=$('layout-'+axis);input.disabled=!item;
        if(item){input.min=Math.ceil(item.region[index]-item.baseInk[index]);input.max=Math.floor(item.region[index+2]-item.baseInk[index+2]);if(document.activeElement!==input)input.value=Math.round(item.offset[index]*10)/10;}else input.value='';
      }
      $('layout-reset').disabled=!item||!saved[item.key];
      $('layout-undo').disabled=!history.get(template)?.length;
      $('layout-reset-all').disabled=!Object.keys(saved).some(key=>key.startsWith(template+':'));
    }
    function draw(){
      const active=enabled();overlay.hidden=!active;$('layout-controls').hidden=!active;$('adjust-layout').disabled=$('backplate').checked;
      updateControls();if(!active)return;
      const c=overlay.getContext('2d');c.clearRect(0,0,1920,1080);
      const scale=1920/(overlay.getBoundingClientRect().width||1920);
      const item=items.find(i=>i.name===selected);
      if(!item)return;
      const [left,top,right,bottom]=item.region;
      c.strokeStyle='#72e2ff99';c.lineWidth=scale;c.setLineDash([6*scale,4*scale]);
      c.strokeRect(left,top,right-left,bottom-top);
      const [cx,cy]=item.center,[x,y,r,b]=item.ink;
      const currentX=(x+r)/2,currentY=(y+b)/2;
      // Ghosted center axes brighten near alignment; free placement never snaps.
      c.setLineDash([10*scale,5*scale]);c.lineWidth=scale;
      c.strokeStyle=Math.abs(currentX-cx)<=2?'#72e2ffcc':'#effaff60';
      c.beginPath();c.moveTo(cx,top);c.lineTo(cx,bottom);c.stroke();
      c.strokeStyle=Math.abs(currentY-cy)<=2?'#72e2ffcc':'#effaff60';
      c.beginPath();c.moveTo(left,cy);c.lineTo(right,cy);c.stroke();
      c.setLineDash([]);c.strokeStyle='#ffcf85';c.lineWidth=1.5*scale;
      c.strokeRect(x-3*scale,y-3*scale,r-x+6*scale,b-y+6*scale);
      c.strokeStyle='#ffcf8580';c.lineWidth=scale;
      c.beginPath();c.moveTo(currentX-6*scale,currentY);c.lineTo(currentX+6*scale,currentY);
      c.moveTo(currentX,currentY-6*scale);c.lineTo(currentX,currentY+6*scale);c.stroke();
    }
    function deselect(){endDrag();selected='';draw();}

    function move(x,y){
      const item=items.find(i=>i.name===selected);if(!item)return;
      const next=[clamp(x,item.region[0]-item.baseInk[0],item.region[2]-item.baseInk[2]),clamp(y,item.region[1]-item.baseInk[1],item.region[3]-item.baseInk[3])];
      if(next.every((v,i)=>v===item.offset[i]))return;
      if(!drag||!drag.recorded){remember();if(drag)drag.recorded=true;}
      saved[item.key]=next;
      onChange();saveSoon();
    }
    const point=e=>{const r=overlay.getBoundingClientRect();return [(e.clientX-r.left)*1920/r.width,(e.clientY-r.top)*1080/r.height];};
    overlay.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;const p=point(e),padding=6*1920/overlay.getBoundingClientRect().width;
      const item=[...items].reverse().find(i=>p[0]>=i.ink[0]-padding&&p[0]<=i.ink[2]+padding&&p[1]>=i.ink[1]-padding&&p[1]<=i.ink[3]+padding);
      if(!item){deselect();return;}e.preventDefault();selected=item.name;drag={point:p,last:p,offset:item.offset.slice(),pointer:e.pointerId,axis:null};overlay.setPointerCapture(e.pointerId);overlay.focus({preventScroll:true});draw();
    });
    function dragTo(p,shift){
      if(!drag)return;drag.last=p;
      let dx=p[0]-drag.point[0],dy=p[1]-drag.point[1];
      if(shift){
        // Ignore tiny pointer jitter, then keep the first dominant axis until Shift is released.
        const threshold=3*1920/(overlay.getBoundingClientRect().width||1920);
        if(!drag.axis&&Math.max(Math.abs(dx),Math.abs(dy))>=threshold)drag.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
        if(!drag.axis)return;
        if(drag.axis==='x')dy=0;else dx=0;
      }else drag.axis=null;
      overlay.style.cursor=drag.axis==='x'?'ew-resize':drag.axis==='y'?'ns-resize':'';
      move(drag.offset[0]+dx,drag.offset[1]+dy);
    }
    overlay.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.pointer)dragTo(point(e),e.shiftKey);});
    // Shift can be pressed or released halfway through a drag without another mouse movement.
    overlay.addEventListener('keydown',e=>{if(drag&&e.key==='Shift'){e.preventDefault();dragTo(drag.last,true);}});
    overlay.addEventListener('keyup',e=>{if(drag&&e.key==='Shift'){e.preventDefault();dragTo(drag.last,false);}});
    function endDrag(){if(!drag)return;drag=null;overlay.style.cursor='';clearTimeout(saveTimer);persist();}
    overlay.addEventListener('pointerup',endDrag);overlay.addEventListener('pointercancel',endDrag);overlay.addEventListener('lostpointercapture',endDrag);
    overlay.addEventListener('keydown',e=>{
      const item=items.find(i=>i.name===selected),directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},d=directions[e.key];
      if(item&&d){e.preventDefault();const step=e.shiftKey?10:1;move(item.offset[0]+d[0]*step,item.offset[1]+d[1]*step);}
      if(e.key==='Escape'){$('adjust-layout').checked=false;draw();}
    });
    document.addEventListener('pointerdown',e=>{
      if(!enabled()||e.target===overlay||e.target.closest('#layout-controls,button,input,select,textarea,label'))return;
      deselect();
    });
    picker.addEventListener('change',()=>{selected=picker.value;draw();});
    for(const [axis,index] of [['x',0],['y',1]])$('layout-'+axis).addEventListener('change',e=>{
      const item=items.find(i=>i.name===selected),value=Number(e.target.value);if(!item||!Number.isFinite(value))return;
      const offset=item.offset.slice();offset[index]=value;move(...offset);e.target.value=Math.round(items.find(i=>i.name===selected).offset[index]*10)/10;
    });
    $('layout-undo').addEventListener('click',undo);
    document.addEventListener('keydown',e=>{
      if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='z')return;
      const target=e.target,offsetField=['layout-x','layout-y'].includes(target.id);
      // Keep normal text-editing undo in team names, dates and other form fields.
      if(!offsetField&&(target.isContentEditable||target.closest('input:not([type=checkbox]),textarea')))return;
      e.preventDefault();if(offsetField){target.blur();overlay.focus({preventScroll:true});}undo();
    });
    $('layout-reset').addEventListener('click',()=>{const item=items.find(i=>i.name===selected);if(!item||!saved[item.key])return;remember();delete saved[item.key];onChange();saveSoon();});
    $('layout-reset-all').addEventListener('click',()=>{remember();for(const key of Object.keys(saved))if(key.startsWith(template+':'))delete saved[key];onChange();saveSoon();});
    $('adjust-layout').addEventListener('change',()=>{draw();if(enabled())$('layout-controls').scrollIntoView({block:'nearest'});});
    new ResizeObserver(draw).observe(overlay.parentElement);
    return {setScene,apply,draw,snapshot(){return clean(Object.fromEntries(Object.entries(saved).filter(([key])=>key.startsWith(template+':'))));},restore(value,id){
      endDrag();for(const key of Object.keys(saved))if(key.startsWith(id+':'))delete saved[key];
      Object.assign(saved,clean(value));history.clear();selected='';
    },load(value){saved=clean(value);history.clear();onChange();},get items(){return items;}};
  }
  return {create,compose};
})();
