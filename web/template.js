/* Original Hardwood template. The same scene powers preview, image and GT exports. */
window.MatchupTemplate = (() => {
  const W=1920,H=1080;
  const canvas=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
  const poly=(c,points,fill)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();};
  const line=(c,x,y,x2,y2,color,width=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  function backplate(c){
    let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#192938');g.addColorStop(.5,'#080f18');g.addColorStop(1,'#111821');c.fillStyle=g;c.fillRect(0,0,W,H);
    // Arena structure and roof lights, intentionally neutral to every school.
    for(let i=0;i<14;i++){let x=i*148-80;line(c,x,0,960+(x-960)*.67,218,'#60778a16',2);}
    for(const x of [230,1690]){g=c.createRadialGradient(x,0,0,x,0,630);g.addColorStop(0,'#b6dcff29');g.addColorStop(.45,'#8bb9dd0a');g.addColorStop(1,'#8bb9dd00');c.fillStyle=g;c.fillRect(0,0,W,720);}
    for(let i=0;i<20;i++){let x=55+i*96;c.fillStyle='#d9eaff';c.globalAlpha=.36;c.fillRect(x,190,49,3);c.globalAlpha=1;}
    line(c,64,208,1856,208,'#a4bac226');
    // Hardwood floor: original vector geometry. Its perspective provides sport context.
    poly(c,[[0,849],[1920,849],[1920,1080],[0,1080]],'#302b26');
    for(let i=0;i<32;i++){let x=i*80-300;poly(c,[[960+(x-960)*.55,849],[960+(x+80-960)*.55,849],[x+80,1080],[x,1080]],i%3===0?'#8e755d12':'#bda28207');line(c,960+(x-960)*.55,849,x,1080,'#c9a77f18');}
    for(const y of [870,902,950,1018])line(c,0,y,1920,y,'#bc9d7822');
    c.save();c.translate(960,906);c.scale(1,.23);c.strokeStyle='#dbc4a550';c.lineWidth=5;c.beginPath();c.arc(0,0,254,0,Math.PI*2);c.stroke();c.restore();line(c,960,849,960,1080,'#dbc4a53a',2);
    g=c.createLinearGradient(0,800,0,1080);g.addColorStop(0,'#080f18');g.addColorStop(.36,'#080f1880');g.addColorStop(1,'#080f1840');c.fillStyle=g;c.fillRect(0,800,W,280);
    line(c,64,1024,1856,1024,'#d2b18132');
  }
  function logoBackground(img){
    if(!img)return '#f4f5f3';
    const sample=document.createElement('canvas');sample.width=sample.height=48;
    const ctx=sample.getContext('2d');ctx.drawImage(img,0,0,48,48);
    const p=ctx.getImageData(0,0,48,48).data;let light=0,alpha=0;
    for(let i=0;i<p.length;i+=4){let a=p[i+3]/255;light+=(p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722)*a;alpha+=a;}
    return alpha&&light/alpha>190?'#162a40':'#f4f5f3';
  }
  function panels(c,away,home,awayLogo,homeLogo){
    for(const [right,color] of [[false,away],[true,home]]){
      c.save();if(right){c.translate(W,0);c.scale(-1,1);}
      poly(c,[[64,236],[832,236],[912,800],[64,800]],'#111d2b');
      let g=c.createLinearGradient(64,300,880,680);g.addColorStop(0,color+'80');g.addColorStop(.6,color+'30');g.addColorStop(1,color+'08');poly(c,[[64,236],[832,236],[912,800],[64,800]],g);
      line(c,64,236,832,236,color,7);line(c,64,800,912,800,'#c4d5e122',1);
      poly(c,[[64,236],[71,236],[71,800],[64,800]],color);
      for(let y=280;y<780;y+=28)line(c,73,y,94,y,'#f0f5ff19');
      c.restore();
    }
    // Choose a contrasting disc without changing any original logo pixels.
    for(const [x,img] of [[480,awayLogo],[1440,homeLogo]]){c.fillStyle=logoBackground(img);c.beginPath();c.arc(x,454,174,0,Math.PI*2);c.fill();c.strokeStyle='#ffffff24';c.lineWidth=12;c.stroke();}
    c.fillStyle='#101a26';c.beginPath();c.arc(960,469,65,0,Math.PI*2);c.fill();c.strokeStyle='#d6ab6a';c.lineWidth=2;c.stroke();
  }
  function logoLayer(img,x){let a=canvas(),c=a.getContext('2d');if(img){const scale=Math.min(276/img.width,276/img.height);c.drawImage(img,x-img.width*scale/2,454-img.height*scale/2,img.width*scale,img.height*scale);}return a;}
  function brandLayer(img){let a=canvas(),c=a.getContext('2d');if(img){const s=Math.min(156/img.width,112/img.height);c.drawImage(img,64+(156-img.width*s)/2,52+(112-img.height*s)/2,img.width*s,img.height*s);}else{c.fillStyle='#e6b678';c.font='900 58px Arial';c.fillText('MM',70,124);}line(c,254,63,254,153,'#a9b9c33b',2);return a;}
  const probe=canvas().getContext('2d');
  function text(name,value,x,y,w,size,color='#f6f7f4',align='center',weight=700){
    value=String(value||'').trim();probe.font=`${weight} ${size}px Arial`;
    while(probe.measureText(value).width>w-12&&size>18){size-=1;probe.font=`${weight} ${size}px Arial`;}
    return {type:'text',name,value,x,y,w,h:Math.ceil(size*1.3),size,color,align,weight,font:'Arial'};
  }
  function scene(s){let bg=canvas();backplate(bg.getContext('2d'));let p=canvas();panels(p.getContext('2d'),s.awayColor,s.homeColor,s.awayLogo,s.homeLogo);
    const layers=[{type:'image',name:'backplate',canvas:bg},{type:'image',name:'team_panels',canvas:p},{type:'image',name:'brand_logo',canvas:brandLayer(s.brand)},
      {type:'image',name:'visitor_logo',canvas:logoLayer(s.awayLogo,480)},{type:'image',name:'home_logo',canvas:logoLayer(s.homeLogo,1440)},
      text('sport_heading','BASKETBALL',300,67,800,70,'#f6f7f4','left',900),text('brand_caption',s.brand?'TOTAL MEDIA SPORTS':'MATCHUP MAKER',304,146,750,22,'#b3c4d4','left'),
      text('competition',s.category,1220,91,636,28,'#e8bc80','right'),text('versus','VS',895,438,130,48,'#edc48d'),
      text('visitor_name',s.awayName.toUpperCase(),104,664,752,84),text('home_name',s.homeName.toUpperCase(),1064,664,752,84),
      text('game_date',s.date.toUpperCase(),260,880,640,42),text('tipoff_time',s.time.toUpperCase(),1020,880,640,42),
      text('event_venue',s.venue.toUpperCase(),200,958,1520,27,'#c7c2b8')];
    if(!s.awayLogo)layers.push(text('visitor_initials',s.awayName.split(/\s+/).map(w=>w[0]).slice(0,3).join(''),335,402,290,96,s.awayColor));
    if(!s.homeLogo)layers.push(text('home_initials',s.homeName.split(/\s+/).map(w=>w[0]).slice(0,3).join(''),1295,402,290,96,s.homeColor));
    return layers;
  }
  function draw(target,layers,{plate=false,guides=false}={}){const c=target.getContext('2d');c.clearRect(0,0,W,H);for(const l of layers){if(plate&&l.name!=='backplate')continue;if(l.type==='image'){c.drawImage(l.canvas,0,0);}else{c.fillStyle=l.color;c.font=`${l.weight} ${l.size}px ${l.font}`;c.textBaseline='top';c.textAlign=l.align;c.fillText(l.value,l.align==='center'?l.x+l.w/2:l.align==='right'?l.x+l.w:l.x,l.y);}}if(guides){c.strokeStyle='#72f6b9';c.lineWidth=2;c.setLineDash([12,10]);c.strokeRect(64,54,1792,972);c.setLineDash([]);}return target;}
  return {W,H,canvas,scene,draw};
})();
