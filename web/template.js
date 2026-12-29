/* Original sports templates. Each scene powers preview, image and GT exports. */
window.MatchupTemplate = (() => {
  const W=1920,H=1080;
  const canvas=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
  const poly=(c,points,fill)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();};
  const line=(c,x,y,x2,y2,color,width=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  function markings(c,sport,ink){
    c.save();c.strokeStyle=ink;c.lineWidth=5;
    const rule=(x,y,x2,y2)=>line(c,x,y,x2,y2,ink,5);
    const ring=r=>{c.beginPath();c.arc(960,540,r,0,Math.PI*2);c.stroke();};
    if(sport==='FOOTBALL'){
      c.strokeRect(60,100,1800,880);
      for(let x=210;x<=1710;x+=150)rule(x,100,x,980);
      for(let x=225;x<1710;x+=15)for(const y of [370,710])rule(x,y-10,x,y+10);
    }else if(sport==='SOCCER'){
      c.strokeRect(60,100,1800,880);rule(960,100,960,980);ring(154);
      for(const x of [60,1860]){
        const dir=x===60?1:-1;
        c.strokeRect(x,244,dir*248,592);c.strokeRect(x,395,dir*88,290);
      }
    }else if(sport==='BASEBALL'){
      rule(960,866,152,58);rule(960,866,1768,58);
      c.translate(960,866);c.rotate(-Math.PI/4);c.strokeRect(0,-410,410,410);
      c.fillStyle=ink;
      for(const [x,y] of [[0,0],[410,0],[410,-410],[0,-410]])c.fillRect(x-14,y-14,28,28);
      c.beginPath();c.arc(205,-205,48,0,Math.PI*2);c.stroke();
    }else if(sport==='VOLLEYBALL'){
      c.strokeRect(100,110,1720,860);
      for(const x of [673,1247])rule(x,110,x,970);
      rule(950,72,950,1008);rule(970,72,970,1008);
      for(let y=72;y<=1008;y+=18)rule(950,y,970,y);
    }else if(sport==='WRESTLING'){
      ring(470);ring(454);ring(152);rule(882,498,882,582);rule(1038,498,1038,582);
    }
    c.restore();
  }
  function playingSurface(sport){
    if(sport==='BASKETBALL')return hardwoodBackplate();
    const surface=canvas(),c=surface.getContext('2d');
    c.fillStyle=({WRESTLING:'#193f67',VOLLEYBALL:'#167a80'})[sport]||'#216448';
    c.fillRect(0,0,W,H);
    c.fillStyle='#ffffff0d';
    if(sport==='VOLLEYBALL'){
      c.fillStyle='#db9457';c.fillRect(100,110,1720,860);
    }else if(sport==='WRESTLING'){
      circle(c,960,540,470,'#b93d4d');circle(c,960,540,454,'#305882');
    }else{
      for(let x=60;x<W;x+=300)c.fillRect(x,0,150,H);
      if(sport==='BASEBALL'){
        c.fillStyle='#ba764a';c.beginPath();c.moveTo(960,866);c.arc(960,866,690,-.75*Math.PI,-.25*Math.PI);c.fill();
        poly(c,[[960,808],[1192,576],[960,344],[728,576]],'#246246');
      }
    }
    markings(c,sport,'#fffae3bc');
    const shade=c.createRadialGradient(960,540,160,960,540,1090);
    shade.addColorStop(0,'#fff5d911');shade.addColorStop(1,'#061421a6');
    c.fillStyle=shade;c.fillRect(0,0,W,H);
    return surface;
  }
  function backplate(c,sport){
    let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#192938');g.addColorStop(.5,'#080f18');g.addColorStop(1,'#111821');c.fillStyle=g;c.fillRect(0,0,W,H);
    // Arena structure and roof lights, intentionally neutral to every school.
    for(let i=0;i<14;i++){let x=i*148-80;line(c,x,0,960+(x-960)*.67,218,'#60778a16',2);}
    for(const x of [230,1690]){g=c.createRadialGradient(x,0,0,x,0,630);g.addColorStop(0,'#b6dcff29');g.addColorStop(.45,'#8bb9dd0a');g.addColorStop(1,'#8bb9dd00');c.fillStyle=g;c.fillRect(0,0,W,720);}
    for(let i=0;i<20;i++){let x=55+i*96;c.fillStyle='#d9eaff';c.globalAlpha=.36;c.fillRect(x,190,49,3);c.globalAlpha=1;}
    line(c,64,208,1856,208,'#a4bac226');
    if(sport!=='BASKETBALL'){
      c.save();c.globalAlpha=.58;c.drawImage(playingSurface(sport),0,849,W,231);c.restore();
    }else{
    // Hardwood floor: original vector geometry. Its perspective provides sport context.
    poly(c,[[0,849],[1920,849],[1920,1080],[0,1080]],'#302b26');
    for(let i=0;i<32;i++){let x=i*80-300;poly(c,[[960+(x-960)*.55,849],[960+(x+80-960)*.55,849],[x+80,1080],[x,1080]],i%3===0?'#8e755d12':'#bda28207');line(c,960+(x-960)*.55,849,x,1080,'#c9a77f18');}
    for(const y of [870,902,950,1018])line(c,0,y,1920,y,'#bc9d7822');
    c.save();c.translate(960,906);c.scale(1,.23);c.strokeStyle='#dbc4a550';c.lineWidth=5;c.beginPath();c.arc(0,0,254,0,Math.PI*2);c.stroke();c.restore();line(c,960,849,960,1080,'#dbc4a53a',2);
    }
    g=c.createLinearGradient(0,800,0,1080);g.addColorStop(0,'#080f18');g.addColorStop(.36,'#080f1880');g.addColorStop(1,'#080f1840');c.fillStyle=g;c.fillRect(0,800,W,280);
    line(c,64,1024,1856,1024,'#d2b18132');
  }
  function logoBackground(img,enabled){
    if(!enabled)return 'transparent';
    if(!img)return '#f4f5f3';
    const sample=document.createElement('canvas');sample.width=sample.height=48;
    const ctx=sample.getContext('2d');ctx.drawImage(img,0,0,48,48);
    const p=ctx.getImageData(0,0,48,48).data;let light=0,alpha=0;
    for(let i=0;i<p.length;i+=4){let a=p[i+3]/255;light+=(p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722)*a;alpha+=a;}
    return alpha&&light/alpha>190?'#162a40':'#f4f5f3';
  }
  function panels(c,away,home,awayLogo,homeLogo,logoBackdrops){
    for(const [right,color] of [[false,away],[true,home]]){
      c.save();if(right){c.translate(W,0);c.scale(-1,1);}
      poly(c,[[64,236],[832,236],[912,800],[64,800]],'#111d2b');
      let g=c.createLinearGradient(64,300,880,680);g.addColorStop(0,color+'80');g.addColorStop(.6,color+'30');g.addColorStop(1,color+'08');poly(c,[[64,236],[832,236],[912,800],[64,800]],g);
      line(c,64,236,832,236,color,7);line(c,64,800,912,800,'#c4d5e122',1);
      poly(c,[[64,236],[71,236],[71,800],[64,800]],color);
      for(let y=280;y<780;y+=28)line(c,73,y,94,y,'#f0f5ff19');
      c.restore();
    }
    // Optional contrast backdrops never alter original logo pixels.
    for(const [x,img] of [[480,awayLogo],[1440,homeLogo]]){c.fillStyle=logoBackground(img,logoBackdrops);c.beginPath();c.arc(x,454,174,0,Math.PI*2);c.fill();c.strokeStyle='#ffffff24';c.lineWidth=12;c.stroke();}
    line(c,254,63,254,153,'#a9b9c33b',2);
    c.fillStyle='#101a26';c.beginPath();c.arc(960,469,65,0,Math.PI*2);c.fill();c.strokeStyle='#d6ab6a';c.lineWidth=2;c.stroke();
  }
  function logoLayer(img,x){let a=canvas(),c=a.getContext('2d');if(img){const scale=Math.min(276/img.width,276/img.height);c.drawImage(img,x-img.width*scale/2,454-img.height*scale/2,img.width*scale,img.height*scale);}return a;}
  function brandLayer(img){let a=canvas(),c=a.getContext('2d');if(img){const s=Math.min(156/img.width,112/img.height);c.drawImage(img,64+(156-img.width*s)/2,52+(112-img.height*s)/2,img.width*s,img.height*s);}else{c.fillStyle='#e6b678';c.font='900 58px Arial';c.fillText('MM',70,124);}return a;}
  const probe=canvas().getContext('2d');
  function text(name,value,x,y,w,size,color='#f6f7f4',align='center',weight=700,font='Arial'){
    value=String(value||'').trim();probe.font=`${weight} ${size}px ${font}`;
    while(probe.measureText(value).width>w-12&&size>18){size-=1;probe.font=`${weight} ${size}px ${font}`;}
    return {type:'text',name,value,x,y,w,h:Math.ceil(size*1.3),size,color,align,weight,font};
  }
  function centeredText(name,value,cx,cy,w,size,color){
    const layer=text(name,value,cx-w/2,0,w,size,color);
    probe.font=`${layer.weight} ${layer.size}px ${layer.font}`;probe.textBaseline='top';
    const metrics=probe.measureText(layer.value);
    layer.y=cy+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
    return layer;
  }
  // Stacked titles already name the sport; keep only the competition qualifier above it.
  const competitionLabel=value=>String(value||'').trim().replace(/\s+(?:BASKETBALL|BASEBALL|FOOTBALL|VOLLEYBALL|SOCCER|WRESTLING)$/i,'');
  function classicScene(s){let bg=canvas();backplate(bg.getContext('2d'),s.sport);let p=canvas();panels(p.getContext('2d'),s.awayColor,s.homeColor,s.awayLogo,s.homeLogo,s.logoBackdrops);
    const layers=[{type:'image',name:'backplate',canvas:bg},{type:'image',name:'team_panels',canvas:p},{type:'image',name:'brand_logo',canvas:brandLayer(s.brand),box:[64,52,220,164]},
      {type:'image',name:'visitor_logo',canvas:logoLayer(s.awayLogo,480),box:[342,316,618,592]},{type:'image',name:'home_logo',canvas:logoLayer(s.homeLogo,1440),box:[1302,316,1578,592]},
      text('sport_heading',s.sport,300,67,800,70,'#f6f7f4','left',900),text('brand_caption',s.brand?'TOTAL MEDIA SPORTS':'MATCHUP MAKER',304,146,750,22,'#b3c4d4','left'),
      text('competition',s.category,1220,91,636,28,'#e8bc80','right'),text('versus','VS',895,438,130,48,'#edc48d'),
      text('visitor_name',s.awayName.toUpperCase(),104,664,752,84),text('home_name',s.homeName.toUpperCase(),1064,664,752,84),
      text('game_date',s.date.toUpperCase(),260,880,640,42),text('tipoff_time',s.time.toUpperCase(),1020,880,640,42),
      text('event_venue',s.venue.toUpperCase(),200,958,1520,27,'#c7c2b8')];
    if(!s.awayLogo)layers.push(text('visitor_initials',s.awayName.split(/\s+/).map(w=>w[0]).slice(0,3).join(''),335,402,290,96,s.awayColor));
    if(!s.homeLogo)layers.push(text('home_initials',s.homeName.split(/\s+/).map(w=>w[0]).slice(0,3).join(''),1295,402,290,96,s.homeColor));
    return layers;
  }
  function imageLayer(name,paint){const a=canvas();paint(a.getContext('2d'));return {type:'image',name,canvas:a};}
  function fittedImage(name,img,box){
    return {...imageLayer(name,c=>{if(!img)return;const [x,y,right,bottom]=box,w=right-x,h=bottom-y;const k=Math.min(w/img.width,h/img.height);c.drawImage(img,x+(w-img.width*k)/2,y+(h-img.height*k)/2,img.width*k,img.height*k);}),box};
  }
  function circle(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
  function outline(c,x,y,w,h,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h);}
  function initials(name){const value=name.trim();return /^[A-Z]{2,3}$/.test(value)?value:value.split(/\s+/).map(w=>w[0]||'').slice(0,3).join('').toUpperCase();}
  function teams(s,boxes){
    const layers=[];
    for(const [role,side,box] of [['visitor','away',boxes[0]],['home','home',boxes[1]]]){
      const img=s[side+'Logo'],placement=s[side+'LogoPlacement'];
      let artworkBox=box;
      if(img&&placement){
        const k=Math.min((box[2]-box[0])/img.width,(box[3]-box[1])/img.height)*placement.scale;
        const width=img.width*k,height=img.height*k;
        const left=(box[0]+box[2])/2-width*placement.anchorX,top=(box[1]+box[3])/2-height*placement.anchorY;
        // Keep the whole image rectangle for GT replacement and PSD layers; no circle clipping.
        artworkBox=[Math.floor(left),Math.floor(top),Math.ceil(left+width),Math.ceil(top+height)];
      }
      layers.push(fittedImage(role+'_logo',img,artworkBox));
      if(!s[side+'Logo'])layers.push(text(role+'_initials',initials(s[side+'Name']),box[0],box[1]+(box[3]-box[1])/2-56,box[2]-box[0],100,s[side+'Color']));
    }
    return layers;
  }
  function brand(s,box){return s.brand?fittedImage('brand_logo',s.brand,box):text('brand_caption','TMS',box[0],box[1]+20,box[2]-box[0],50,'#e8b977');}
  function baselineScene(s){
    const ink='#102333',muted='#546270';
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#eeefe9';c.fillRect(0,0,W,H);
      // Fine architectural court lines remain behind the editorial layout.
      c.strokeStyle='#122b3710';c.lineWidth=2;c.beginPath();c.arc(1920,540,650,Math.PI/2,Math.PI*1.5);c.stroke();
      for(const x of [64,1856])line(c,x,54,x,1026,'#233e491c');
      line(c,64,220,1856,220,'#172c3b',3);line(c,64,918,1856,918,'#172c3b',3);
    });
    const accents=imageLayer('team_panels',c=>{
      c.fillStyle='#122333';c.fillRect(64,54,174,126);
      for(const [y,color,img] of [[264,s.awayColor,s.awayLogo],[594,s.homeColor,s.homeLogo]]){
        c.fillStyle='#ffffff';c.fillRect(64,y,1792,282);c.fillStyle=color;c.fillRect(64,y,12,282);
        c.fillStyle=color+'0c';c.fillRect(76,y,1350,282);
        c.fillStyle=logoBackground(img,s.logoBackdrops);c.fillRect(1486,y+14,330,254);
        line(c,1424,y+40,1424,y+242,'#14253318');
      }
    });
    return [bg,accents,brand(s,[79,65,223,167]),...teams(s,[[1541,277,1761,497],[1541,607,1761,827]]),
      text('sport_heading',s.sport,286,102,1000,86,ink,'left'),
      text('competition',competitionLabel(s.category),292,54,1030,32,muted,'left'),
      text('game_date',s.date.toUpperCase(),1360,81,480,32,ink,'right'),
      text('tipoff_time',s.time.toUpperCase(),1360,139,480,30,muted,'right'),
      text('visitor_name',s.awayName.toUpperCase(),136,347,1230,110,ink,'left'),
      text('home_name',s.homeName.toUpperCase(),136,677,1230,110,ink,'left'),
      text('versus','VS',136,551,180,27,muted,'left'),
      text('event_venue',s.venue.toUpperCase(),80,960,1760,31,ink,'left')];
  }
  function fastbreakScene(s){
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#0b1018';c.fillRect(0,0,W,H);
      poly(c,[[0,254],[1100,254],[864,880],[0,880]],'#172535');
      poly(c,[[1100,254],[1920,254],[1920,880],[864,880]],'#22242a');
      for(let x=-600;x<2100;x+=90)line(c,x,1080,x+500,0,'#ffffff06',2);
      c.fillStyle='#e9ece9';c.fillRect(0,905,W,175);
    });
    const accents=imageLayer('team_panels',c=>{
      for(const [points,color] of [[[[0,254],[1100,254],[864,880],[0,880]],s.awayColor],[[[1100,254],[1920,254],[1920,880],[864,880]],s.homeColor]]){
        let g=c.createLinearGradient(0,260,0,880);g.addColorStop(0,color+'db');g.addColorStop(.68,color+'60');g.addColorStop(1,'#080e17ed');poly(c,points,g);
      }
      poly(c,[[1080,254],[1100,254],[864,880],[844,880]],'#f1f2eb');
      for(const [x,img] of [[446,s.awayLogo],[1474,s.homeLogo]]){
        poly(c,[[x-202,311],[x+214,311],[x+181,666],[x-235,666]],logoBackground(img,s.logoBackdrops));
      }
      poly(c,[[891,441],[1065,441],[1022,558],[848,558]],'#0c1522');
      line(c,64,980,1856,980,'#12233228');
    });
    return [bg,accents,brand(s,[1680,64,1836,176]),...teams(s,[[280,322,600,642],[1308,322,1628,642]]),
      text('sport_heading',s.sport,80,102,1460,110,'#f4f5ef','left',900),
      text('competition',competitionLabel(s.category),88,54,1460,32,'#aebdcb','left'),
      text('visitor_name',s.awayName.toUpperCase(),80,728,750,86),
      text('home_name',s.homeName.toUpperCase(),1090,728,750,86),
      text('versus','VS',865,463,180,54),
      text('game_date',s.date.toUpperCase(),80,918,840,43,'#112333','left'),
      text('tipoff_time',s.time.toUpperCase(),1000,918,840,43,'#112333','right'),
      text('event_venue',s.venue.toUpperCase(),80,990,1760,26,'#435563','left')];
  }
  let woodCourt=null;
  function hardwoodBackplate(){
    if(woodCourt)return woodCourt;
    woodCourt=canvas();const c=woodCourt.getContext('2d');
    let seed=24093;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const shades=['#d5a66c','#dfb87f','#d4a46a','#e4be86','#cda06a','#dfb47b','#e6c38f'];
    c.fillStyle='#ddb37c';c.fillRect(0,0,W,H);
    // Staggered maple boards with continuous lengthwise grain, generated once.
    for(let y=0;y<H;y+=42){
      let x=-Math.round(random()*540);
      while(x<W){
        const width=320+Math.round(random()*540),shade=shades[Math.floor(random()*shades.length)];
        c.fillStyle=shade;c.fillRect(x,y,width,42);
        const sheen=c.createLinearGradient(0,y,0,y+42);sheen.addColorStop(0,'#fff7d921');sheen.addColorStop(.5,'#fff7d900');sheen.addColorStop(1,'#67472114');c.fillStyle=sheen;c.fillRect(x,y,width,42);
        c.save();c.beginPath();c.rect(x+1,y+1,width-2,40);c.clip();
        for(let strand=0;strand<13;strand++){
          const sy=y+2+random()*38,bend=2+random()*8;
          c.beginPath();c.moveTo(x,sy);c.bezierCurveTo(x+width*.27,sy-bend,x+width*.66,sy+bend,x+width,sy+random()*4-2);
          c.strokeStyle=strand%3===0?'#6e451f23':'#fff3d425';c.lineWidth=.45+random()*.7;c.stroke();
        }
        c.restore();line(c,x,y,x+width,y,'#73532f53');line(c,x+width,y,x+width,y+42,'#6b4c2d45');
        line(c,x+1,y+1,x+width-1,y+1,'#fff2cd55');x+=width;
      }
    }
    // A full overhead court makes the surface unmistakably basketball hardwood.
    c.save();c.strokeStyle='#fff7dfbc';c.lineWidth=5;
    c.strokeRect(48,54,1824,972);line(c,960,54,960,1026,'#fff7dfbc',5);
    c.beginPath();c.arc(960,540,140,0,Math.PI*2);c.stroke();
    for(const right of [false,true]){
      c.save();if(right){c.translate(W,0);c.scale(-1,1);}
      c.fillStyle='#9d622218';c.fillRect(48,387,366,306);c.strokeRect(48,387,366,306);
      c.beginPath();c.arc(414,540,115,-Math.PI/2,Math.PI/2);c.stroke();
      c.setLineDash([14,12]);c.beginPath();c.arc(414,540,115,Math.PI/2,Math.PI*1.5);c.stroke();c.setLineDash([]);
      c.beginPath();c.arc(153,540,448,-1.3,1.3);c.stroke();
      line(c,48,108,273,108,'#fff7dfbc',5);line(c,48,972,273,972,'#fff7dfbc',5);
      line(c,136,485,136,595,'#fff7dfbc',5);c.beginPath();c.arc(158,540,20,0,Math.PI*2);c.stroke();
      c.restore();
    }
    c.restore();
    // Glossy maple under overhead arena lights, with darker perimeter falloff.
    let finish=c.createRadialGradient(960,510,140,960,540,1100);
    finish.addColorStop(0,'#fff2c72b');finish.addColorStop(.48,'#75401912');finish.addColorStop(1,'#241507ab');
    c.fillStyle=finish;c.fillRect(0,0,W,H);
    c.save();c.globalCompositeOperation='screen';
    for(const x of [360,1560]){
      c.save();c.translate(x,420);c.scale(1,.23);
      finish=c.createRadialGradient(0,0,0,0,0,670);finish.addColorStop(0,'#fff1cc73');finish.addColorStop(.25,'#fff1cc24');finish.addColorStop(1,'#fff1cc00');
      c.fillStyle=finish;c.fillRect(-670,-670,1340,1340);c.restore();
    }
    for(let x=120;x<1900;x+=280){
      const reflection=c.createLinearGradient(0,250,0,760);reflection.addColorStop(0,'#fff7db00');reflection.addColorStop(.45,'#fff7db20');reflection.addColorStop(1,'#fff7db00');
      poly(c,[[x,250],[x+13,250],[x-85,760],[x-104,760]],reflection);
    }
    c.restore();
    return woodCourt;
  }
  function audioFooter(s){
    const badge=imageLayer('audio_only',c=>{
      const blue=c.createLinearGradient(0,915,0,1018);
      blue.addColorStop(0,'#205598');blue.addColorStop(.5,'#12396a');blue.addColorStop(1,'#061d3b');
      const plate=[[728,916],[1230,916],[1192,1017],[690,1017]];
      poly(c,plate,blue);
      c.strokeStyle='#09294d';c.lineWidth=12;c.stroke();
      c.strokeStyle='#fff';c.lineWidth=5;c.stroke();

      // The headset bridges the gap between the nameplates and the footer.
      circle(c,960,891,64,'#12396a');
      c.beginPath();c.arc(960,890,43,Math.PI,2*Math.PI);
      c.strokeStyle='#fff';c.lineWidth=11;c.stroke();
      c.fillStyle='#fff';
      for(const x of [910,982]){
        c.beginPath();c.roundRect(x,877,28,46,9);c.fill();
      }
      c.translate(960,970);c.transform(1,0,-.21,1,0,0);
      c.font='74px Impact, sans-serif';c.textAlign='center';
      c.shadowColor='#06172f';c.shadowOffsetY=4;c.shadowBlur=3;
      const label='AUDIO ONLY',metrics=c.measureText(label);
      c.scale(394/metrics.width,1);
      c.fillText(label,0,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    });
    return [badge,centeredText('game_date',s.date.toUpperCase(),480,944,414,42,'#ffffff'),
      centeredText('tipoff_time',s.time.toUpperCase(),1440,944,414,46,'#ffffff')];
  }
  function hardwoodFooter(s,sportText){
    const venueText=sportText('event_venue',s.venue.toUpperCase(),0,0,1400,32,'#fff1d3');
    probe.font=`${venueText.weight} ${venueText.size}px ${venueText.font}`;probe.textBaseline='top';
    const venueMetrics=probe.measureText(venueText.value);
    venueText.y=990+(venueMetrics.actualBoundingBoxAscent-venueMetrics.actualBoundingBoxDescent)/2;
    // New position keys leave legacy split-footer offsets behind without changing other adjustments.
    venueText.layoutKey='event_venue_centered_v2';
    const dateLabel=s.sport==='BASKETBALL'?s.date:[s.date,s.time].filter(Boolean).join('  \u00b7  ');
    const dateText=centeredText('game_date',dateLabel.toUpperCase(),960,venueText.value?936:963,1680,36,'#f6f7f4');
    dateText.layoutKey='game_date_centered_v2';
    dateText.moveRegion=venueText.value?[100,908,1820,964]:[100,908,1820,1018];
    probe.font=`${venueText.weight} ${venueText.size}px ${venueText.font}`;
    const venueWidth=Math.max(360,Math.min(1500,Math.ceil(probe.measureText(venueText.value).width)+112));
    const venueLeft=960-venueWidth/2;
    venueText.x=venueLeft+24;venueText.w=venueWidth-48;venueText.moveRegion=[venueLeft+24,966,venueLeft+venueWidth-24,1014];
    return [dateText,venueText];
  }
  function hardwoodScene(s,audioOnly=false){
    const bg={type:'image',name:'backplate',canvas:playingSurface(s.sport)};
    const division=competitionLabel(s.category),divisionColor=division==='GIRLS'?'#f5a1c7':'#80bcff';
    const sportText=(name,value,x,y,w,size,color='#fff7e9',align='center')=>text(name,value,x,y,w,size,color,align,400,'Impact');
    const footer=audioOnly?audioFooter(s):hardwoodFooter(s,sportText);
    const venueText=footer.find(layer=>layer.name==='event_venue');
    const accents=imageLayer('team_panels',c=>{
      const header=c.createLinearGradient(64,54,1856,240);header.addColorStop(0,'#162c37');header.addColorStop(1,'#07121c');
      c.save();c.shadowColor='#07121c90';c.shadowBlur=24;c.shadowOffsetY=10;
      poly(c,[[64,54],[1856,54],[1856,216],[1790,244],[64,244]],header);c.restore();
      line(c,64,54,1856,54,'#fff1d294',2);line(c,64,244,1790,244,divisionColor,5);
      poly(c,[[1370,74],[1832,74],[1832,208],[1332,208]],divisionColor);
      for(let i=0;i<3;i++)poly(c,[[1290+i*20,93],[1298+i*20,93],[1274+i*20,189],[1266+i*20,189]],divisionColor+'80');
      c.fillStyle='#101e29f5';c.fillRect(64,900,1792,126);line(c,64,900,1856,900,'#f5e0b65c',2);
      if(audioOnly){
        line(c,104,992,720,992,'#e9c58d65',2);line(c,1180,992,1816,992,'#e9c58d65',2);
      }else if(venueText.value){
        // Venue plate holds centered editable text between short accent rules.
        const venueLeft=venueText.x-24,right=venueText.x+venueText.w+24;
        line(c,104,990,venueLeft-24,990,'#e9c58d65',2);line(c,right+24,990,1816,990,'#e9c58d65',2);
        const badge=c.createLinearGradient(0,966,0,1014);badge.addColorStop(0,'#344653');badge.addColorStop(1,'#152531');
        poly(c,[[venueLeft+14,966],[right,966],[right-14,1014],[venueLeft,1014]],badge);
        line(c,venueLeft+14,966,right,966,'#efd3a4',2);line(c,venueLeft,1014,right-14,1014,'#e9c58d85',2);
      }
      // Logo centers share the free-throw-circle centers, on the court midline.
      for(const [x,color,img] of [[414,s.awayColor,s.awayLogo],[1506,s.homeColor,s.homeLogo]]){
        let glow=c.createRadialGradient(x,540,140,x,540,310);glow.addColorStop(0,color+'48');glow.addColorStop(1,color+'00');c.fillStyle=glow;c.fillRect(x-310,260,620,560);
        c.save();c.shadowColor='#07121c70';c.shadowBlur=25;c.shadowOffsetY=12;
        circle(c,x,540,209,'#10202c20');c.restore();
        circle(c,x,540,203,logoBackground(img,s.logoBackdrops));
        c.strokeStyle='#fff1dcbf';c.lineWidth=2;c.beginPath();c.arc(x,540,214,0,Math.PI*2);c.stroke();
        c.strokeStyle=color;c.lineWidth=10;c.beginPath();c.arc(x,540,205,0,Math.PI*2);c.stroke();
        c.strokeStyle='#ffffffa0';c.lineWidth=3;c.beginPath();c.arc(x,540,218,-2.7,-1.3);c.stroke();
        const left=x<960?80:1040;
        c.save();c.shadowColor='#060e17aa';c.shadowBlur=14;c.shadowOffsetY=7;
        const plate=c.createLinearGradient(0,786,0,880);plate.addColorStop(0,'#334753');plate.addColorStop(.18,'#1c303e');plate.addColorStop(.65,'#101e2c');plate.addColorStop(1,'#081421');
        poly(c,[[left,786],[left+800,786],[left+778,880],[left,880]],plate);c.restore();
        poly(c,[[left+12,788],[left+797,788],[left+793,796],[left+12,796]],'#e1edee35');
        poly(c,[[left+795,796],[left+800,786],[left+778,880],[left+774,873]],'#91a4af80');
        poly(c,[[left,786],[left+12,786],[left+12,880],[left,880]],color);
        line(c,left+12,786,left+800,786,'#fff4dbad',2);
        line(c,left+40,880,left+740,880,color,5);
      }
      circle(c,960,540,68,'#12212f');c.strokeStyle='#fff3d7';c.lineWidth=3;c.beginPath();c.arc(960,540,68,0,Math.PI*2);c.stroke();
    });
    return [bg,accents,brand(s,[86,91,248,204]),...teams(s,[[244,370,584,710],[1336,370,1676,710]]),
      sportText('sport_heading',s.sport,294,96,950,116,'#fff3dc','left'),
      sportText('competition',division,1390,92,410,96,'#0b1d29'),
      sportText('visitor_name',s.awayName.toUpperCase(),108,797,744,75),
      sportText('home_name',s.homeName.toUpperCase(),1068,797,744,75),
      centeredText('versus','VS',960,540,124,49,'#fff3dc'),
      ...footer];
  }
  function pulseScene(s){
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#e9eae5';c.fillRect(0,0,W,H);
      c.fillStyle='#101215';c.fillRect(0,0,W,226);c.fillRect(0,905,W,175);
      for(let x=30;x<W;x+=24)for(let y=252;y<890;y+=24){c.fillStyle='#10121515';c.fillRect(x,y,2,2);}
      line(c,64,882,1856,882,'#101215',3);
    });
    const accents=imageLayer('team_panels',c=>{
      for(const [x,color,img] of [[64,s.awayColor,s.awayLogo],[1040,s.homeColor,s.homeLogo]]){
        c.fillStyle='#11151b';c.fillRect(x+10,272,816,564);
        c.fillStyle=logoBackground(img,s.logoBackdrops);c.fillRect(x,262,816,562);
        c.fillStyle=color;c.fillRect(x,262,816,18);
        // Oversized graphic corner blocks echo a compact broadcast score panel.
        c.fillStyle=color;c.fillRect(x,280,78,78);c.fillRect(x+738,626,78,78);
        for(let i=0;i<5;i++)line(c,x+25+i*10,297,x+25+i*10,338,'#ffffff7a',3);
        c.fillStyle='#11151b';c.fillRect(x,704,816,120);
        c.fillStyle=color;c.fillRect(x,824,816,12);
      }
      c.fillStyle='#101215';c.fillRect(899,468,122,106);
      c.fillStyle='#eef0e9';c.fillRect(64,934,8,44);
    });
    return [bg,accents,brand(s,[1672,66,1836,182]),...teams(s,[[302,316,642,656],[1278,316,1618,656]]),
      text('sport_heading',s.sport,64,99,1520,96,'#f7f8f1','left',900),
      text('competition',competitionLabel(s.category),72,54,1400,32,'#c9cec9','left'),
      text('visitor_name',s.awayName.toUpperCase(),86,730,772,76),
      text('home_name',s.homeName.toUpperCase(),1062,730,772,76),
      text('versus','VS',905,495,110,49),
      text('game_date',s.date.toUpperCase(),92,937,810,44,'#f7f8f1','left'),
      text('tipoff_time',s.time.toUpperCase(),1014,937,820,44,'#f7f8f1','right'),
      text('event_venue',s.venue.toUpperCase(),92,1000,1742,20,'#b7c2ca','left')];
  }
  function alloyScene(s){
    const bg=imageLayer('backplate',c=>{
      const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#526171');g.addColorStop(.36,'#1a2736');g.addColorStop(.65,'#0d1622');g.addColorStop(1,'#3b4b5c');c.fillStyle=g;c.fillRect(0,0,W,H);
      for(let x=-900;x<2400;x+=120){poly(c,[[x,0],[x+46,0],[x+850,H],[x+804,H]],'#e1eeff08');line(c,x+46,0,x+850,H,'#def0ff12');}
      // Machined frame and a recessed central seam.
      line(c,64,246,1856,246,'#bed0e370',2);line(c,960,270,960,858,'#00000090',18);line(c,960,270,960,858,'#a6bbd44a',2);
      poly(c,[[570,44],[1350,44],[1390,210],[530,210]],'#09111dcc');
    });
    const accents=imageLayer('team_panels',c=>{
      for(const [right,color,img] of [[false,s.awayColor,s.awayLogo],[true,s.homeColor,s.homeLogo]]){
        c.save();if(right){c.translate(W,0);c.scale(-1,1);}
        const metal=c.createLinearGradient(80,270,840,700);metal.addColorStop(0,'#f1f7ff');metal.addColorStop(.28,'#74869a');metal.addColorStop(.5,'#d9e4ef');metal.addColorStop(.55,'#4c5d71');metal.addColorStop(1,'#b9ccdf');
        poly(c,[[88,280],[805,280],[900,682],[170,682]],metal);
        poly(c,[[104,292],[793,292],[882,670],[182,670]],'#0b1522');
        const wash=c.createLinearGradient(0,280,0,682);wash.addColorStop(0,color+'b0');wash.addColorStop(1,color+'18');poly(c,[[112,300],[787,300],[870,662],[188,662]],wash);
        poly(c,[[215,314],[662,314],[736,648],[289,648]],logoBackground(img,s.logoBackdrops));
        poly(c,[[116,710],[870,710],[900,824],[146,824]],'#08111e');
        line(c,146,824,900,824,color,9);
        // Reflective bevel edges remain neutral; the inner rail uses team color.
        line(c,88,280,805,280,'#ffffff',3);line(c,112,300,787,300,color,5);
        c.restore();
      }
      poly(c,[[960,424],[1033,497],[960,570],[887,497]],'#dce6ef');
      poly(c,[[960,432],[1025,497],[960,562],[895,497]],'#0e1b2c');
      poly(c,[[166,906],[1754,906],[1716,1026],[204,1026]],'#07111de8');
      line(c,166,906,1754,906,'#bacbdd',3);
    });
    return [bg,accents,brand(s,[76,74,244,192]),...teams(s,[[316,331,616,631],[1304,331,1604,631]]),
      text('sport_heading',s.sport,328,104,1264,80,'#edf4fc'),
      text('competition',competitionLabel(s.category),416,58,1088,32,'#bcd2e8'),
      text('visitor_name',s.awayName.toUpperCase(),170,738,690,65),
      text('home_name',s.homeName.toUpperCase(),1060,738,690,65),
      text('versus','VS',913,473,94,43),
      text('game_date',s.date.toUpperCase(),248,928,650,39),
      text('tipoff_time',s.time.toUpperCase(),1022,928,650,39),
      text('event_venue',s.venue.toUpperCase(),280,988,1360,23,'#bcd2e8')];
  }
  function orbitScene(s){
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#040c18';c.fillRect(0,0,W,H);
      const aura=c.createRadialGradient(960,500,40,960,500,1000);aura.addColorStop(0,'#123f59');aura.addColorStop(.6,'#091b31');aura.addColorStop(1,'#040c18');c.fillStyle=aura;c.fillRect(0,0,W,H);
      // Light tunnels, floor grid, and an elliptical arena halo.
      for(let x=-960;x<=2880;x+=160)line(c,960+(x-960)*.18,646,x,1080,'#70d9ff16');
      for(const y of [660,690,733,796,890,1030])line(c,0,y,W,y,'#70d9ff16');
      c.save();c.translate(960,490);c.scale(1,.38);
      for(const r of [530,780,1020]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle='#9eeaff19';c.lineWidth=2;c.stroke();}c.restore();
      for(const x of [64,1856]){line(c,x,278,x,828,'#74d5f55a');for(let y=300;y<825;y+=28)line(c,x-5,y,x+5,y,'#74d5f55a');}
      line(c,440,228,1480,228,'#a4ebff4a');
    });
    const accents=imageLayer('team_panels',c=>{
      for(const [x,color,img] of [[480,s.awayColor,s.awayLogo],[1440,s.homeColor,s.homeLogo]]){
        const glow=c.createRadialGradient(x,485,100,x,485,390);glow.addColorStop(0,color+'75');glow.addColorStop(.65,color+'28');glow.addColorStop(1,color+'00');c.fillStyle=glow;c.fillRect(x-400,85,800,800);
        circle(c,x,482,186,logoBackground(img,s.logoBackdrops));
        c.save();c.shadowColor=color;c.shadowBlur=24;c.strokeStyle=color;c.lineWidth=7;c.beginPath();c.arc(x,482,202,0,Math.PI*2);c.stroke();c.restore();
        for(const start of [-1.3,.5,2.3]){c.beginPath();c.arc(x,482,224,start,start+1.25);c.strokeStyle='#c7f5ff';c.lineWidth=3;c.stroke();}
        for(let i=0;i<36;i++){const a=i*Math.PI/18;line(c,x+235*Math.cos(a),482+235*Math.sin(a),x+242*Math.cos(a),482+242*Math.sin(a),'#c7f5ff60',2);}
        poly(c,[[x-396,753],[x+396,753],[x+374,857],[x-374,857]],'#04101ded');
        line(c,x-340,857,x+340,857,color,4);
      }
      poly(c,[[960,438],[1018,468],[1018,530],[960,560],[902,530],[902,468]],'#0b2338');
      line(c,902,468,960,438,'#a4ebff',2);line(c,960,560,1018,530,'#a4ebff',2);
      c.fillStyle='#050e1bdc';c.fillRect(260,926,1400,60);
      line(c,960,938,960,974,'#a4ebff60');
    });
    return [bg,accents,brand(s,[84,70,244,182]),...teams(s,[[330,332,630,632],[1290,332,1590,632]]),
      text('competition',competitionLabel(s.category),340,62,1240,32,'#9cdbef'),
      text('sport_heading',s.sport,340,114,1240,90,'#edfaff'),
      text('visitor_name',s.awayName.toUpperCase(),112,771,736,67),
      text('home_name',s.homeName.toUpperCase(),1072,771,736,67),
      text('versus','VS',913,478,94,40,'#d9f7ff'),
      text('game_date',s.date.toUpperCase(),292,938,620,36),
      text('tipoff_time',s.time.toUpperCase(),1008,938,620,36),
      text('event_venue',s.venue.toUpperCase(),320,1000,1280,20,'#99c7dc')];
  }
  function rivalryScene(s){
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#e9e4d6';c.fillRect(0,0,W,H);
      // Deterministic paper fibers and print registration marks.
      for(let i=0;i<1800;i++){const x=(i*1637)%W,y=(i*727)%H;line(c,x,y,x+3+i%8,y,'#2927190b');}
      c.fillStyle='#151717';c.fillRect(0,0,W,230);c.fillRect(0,923,W,157);
      for(const x of [64,1856]){line(c,x-14,250,x+14,250,'#1f2424',2);line(c,x,236,x,264,'#1f2424',2);}
    });
    const accents=imageLayer('team_panels',c=>{
      for(const [right,color,img] of [[false,s.awayColor,s.awayLogo],[true,s.homeColor,s.homeLogo]]){
        c.save();if(right){c.translate(W,0);c.scale(-1,1);}
        poly(c,[[0,290],[923,247],[890,320],[927,367],[889,428],[920,494],[883,554],[921,620],[886,682],[909,750],[0,790]],color);
        // A dark printed layer keeps pale school colors usable.
        poly(c,[[0,290],[923,247],[890,320],[927,367],[889,428],[920,494],[883,554],[921,620],[886,682],[909,750],[0,790]],'#0b11142b');
        c.save();c.beginPath();c.rect(64,300,770,445);c.clip();
        for(let x=-400;x<1000;x+=38)line(c,x,760,x+500,280,'#ffffff18',9);c.restore();
        poly(c,[[239,303],[737,337],[701,699],[208,665]],'#101718');
        poly(c,[[251,291],[749,325],[713,687],[220,653]],logoBackground(img,s.logoBackdrops));
        // Paper tape, intentionally clear of the replaceable logo area.
        poly(c,[[225,295],[388,306],[383,333],[220,321]],'#e9e4d6b8');
        poly(c,[[587,656],[740,666],[735,693],[582,683]],'#e9e4d6b8');
        poly(c,[[64,781],[854,751],[864,874],[74,904]],'#141919');
        line(c,82,890,854,861,color,6);
        c.restore();
      }
      poly(c,[[918,421],[1006,442],[992,494],[1029,513],[1006,585],[908,554],[929,505],[895,484]],'#e9e4d6');
    });
    return [bg,accents,brand(s,[1660,67,1840,195]),...teams(s,[[324,337,624,637],[1296,337,1596,637]]),
      text('sport_heading',s.sport,64,100,1490,98,'#f0eddf','left',900),
      text('competition',competitionLabel(s.category),76,54,1440,32,'#c8c8ba','left'),
      text('visitor_name',s.awayName.toUpperCase(),104,799,716,67),
      text('home_name',s.homeName.toUpperCase(),1100,799,716,67),
      text('versus','VS',902,477,116,48,'#151919'),
      text('game_date',s.date.toUpperCase(),80,943,830,39,'#f0eddf','left'),
      text('tipoff_time',s.time.toUpperCase(),1010,943,830,39,'#f0eddf','right'),
      text('event_venue',s.venue.toUpperCase(),80,1000,1760,20,'#bec6bf','left')];
  }
  function courtlineScene(s){
    const ink='#132e45',blue='#577a93';
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#e8f0f3';c.fillRect(0,0,W,H);
      for(let x=0;x<W;x+=40)line(c,x,0,x,H,'#294e6c0c');
      for(let y=0;y<H;y+=40)line(c,0,y,W,y,'#294e6c0c');
      if(s.sport!=='BASKETBALL')markings(c,s.sport,'#294e6c24');
      else{
      c.save();c.translate(960,570);c.rotate(-.18);c.strokeStyle='#294e6c24';c.lineWidth=3;c.strokeRect(-1080,-420,2160,840);c.strokeRect(-1080,-150,380,300);c.strokeRect(700,-150,380,300);
      line(c,0,-420,0,420,'#294e6c24',3);c.beginPath();c.arc(0,0,150,0,Math.PI*2);c.stroke();
      for(const x of [-915,915]){c.beginPath();c.arc(x,0,460,0,Math.PI*2);c.stroke();}c.restore();
      }
      line(c,64,228,1856,228,ink,2);line(c,64,910,1856,910,ink,2);
      for(let x=64;x<=1856;x+=32){line(c,x,218,x,228,blue);line(c,x,910,x,920,blue);}
    });
    const accents=imageLayer('team_panels',c=>{
      c.fillStyle=ink;c.fillRect(64,54,186,128);
      for(const [x,color,img] of [[480,s.awayColor,s.awayLogo],[1440,s.homeColor,s.homeLogo]]){
        c.save();c.shadowColor='#27405b22';c.shadowBlur=22;c.shadowOffsetY=14;
        c.fillStyle='#ffffff';c.fillRect(x-350,285,700,552);c.restore();
        c.fillStyle=color;c.fillRect(x-350,285,700,9);
        c.fillStyle=logoBackground(img,s.logoBackdrops);c.fillRect(x-180,328,360,340);
        // Open corner brackets suggest a measured architectural drawing.
        for(const [dx,dy,sx,sy] of [[-202,318,1,1],[202,318,-1,1],[-202,678,1,-1],[202,678,-1,-1]]){
          line(c,x+dx,dy,x+dx+sx*30,dy,blue,2);line(c,x+dx,dy,x+dx,dy+sy*30,blue,2);
        }
        line(c,x-312,714,x+312,714,'#132e4530');
        c.fillStyle=color;c.fillRect(x-28,819,56,4);
      }
      c.fillStyle=ink;c.fillRect(912,472,96,72);
      line(c,960,938,960,980,'#132e4530',2);
    });
    return [bg,accents,brand(s,[82,69,232,171]),...teams(s,[[330,348,630,648],[1290,348,1590,648]]),
      text('sport_heading',s.sport,298,104,1220,90,ink,'left'),
      text('competition',competitionLabel(s.category),304,57,1450,32,blue,'left'),
      text('visitor_name',s.awayName.toUpperCase(),160,745,640,63,ink),
      text('home_name',s.homeName.toUpperCase(),1120,745,640,63,ink),
      text('versus','VS',920,490,80,37,'#f4f8fa'),
      text('game_date',s.date.toUpperCase(),100,940,790,39,ink),
      text('tipoff_time',s.time.toUpperCase(),1030,940,790,39,ink),
      text('event_venue',s.venue.toUpperCase(),180,1000,1560,20,blue)];
  }
  function spotlightScene(s){
    const bg=imageLayer('backplate',c=>{
      c.fillStyle='#08090d';c.fillRect(0,0,W,H);
      const haze=c.createRadialGradient(960,510,50,960,510,950);haze.addColorStop(0,'#292d36');haze.addColorStop(1,'#08090d');c.fillStyle=haze;c.fillRect(0,0,W,H);
      for(const [x,lean] of [[300,170],[1620,-170]]){
        const beam=c.createLinearGradient(0,70,0,720);beam.addColorStop(0,'#ecf5ff38');beam.addColorStop(.6,'#ecf5ff0e');beam.addColorStop(1,'#ecf5ff00');
        poly(c,[[x-20,55],[x+20,55],[x+lean+310,720],[x+lean-310,720]],beam);
        const flare=c.createRadialGradient(x,66,0,x,66,110);flare.addColorStop(0,'#ffffffbd');flare.addColorStop(.12,'#d5e9ff43');flare.addColorStop(1,'#d5e9ff00');c.fillStyle=flare;c.fillRect(x-110,0,220,176);
      }
      c.fillStyle='#07090dcc';c.fillRect(0,866,W,214);
      line(c,64,908,1856,908,'#d9cbb35a');
      for(let x=64;x<W-64;x+=16)line(c,x,1044,x+5,1044,'#b3c6d62c');
    });
    const accents=imageLayer('team_panels',c=>{
      for(const [x,color,img] of [[480,s.awayColor,s.awayLogo],[1440,s.homeColor,s.homeLogo]]){
        const glow=c.createRadialGradient(x,580,30,x,580,380);glow.addColorStop(0,color+'48');glow.addColorStop(1,color+'00');c.fillStyle=glow;c.fillRect(x-380,200,760,760);
        c.save();c.translate(x,685);c.scale(1,.21);circle(c,0,0,300,'#030507');c.strokeStyle='#a4b6c33f';c.lineWidth=4;c.beginPath();c.arc(0,0,300,0,Math.PI*2);c.stroke();c.restore();
        c.save();c.shadowColor='#00000080';c.shadowBlur=30;c.shadowOffsetY=18;
        if(s.logoBackdrops)poly(c,[[x-213,315],[x+213,315],[x+213,640],[x,690],[x-213,640]],'#c4c6c3');c.restore();
        poly(c,[[x-207,321],[x+207,321],[x+207,636],[x,683],[x-207,636]],logoBackground(img,s.logoBackdrops));
        line(c,x-207,321,x+207,321,color,7);
        c.fillStyle='#090d14d9';c.fillRect(x-395,757,790,109);
        line(c,x-140,864,x+140,864,color,4);
      }
      line(c,960,332,960,448,'#d9cbb340');line(c,960,553,960,687,'#d9cbb340');
    });
    return [bg,accents,brand(s,[80,80,246,198]),...teams(s,[[330,330,630,630],[1290,330,1590,630]]),
      text('competition',competitionLabel(s.category),370,74,1180,32,'#d9cbb3'),
      text('sport_heading',s.sport,330,130,1260,94,'#f5f2eb'),
      text('visitor_name',s.awayName.toUpperCase(),108,783,744,69,'#f5f2eb'),
      text('home_name',s.homeName.toUpperCase(),1068,783,744,69,'#f5f2eb'),
      text('versus','VS',880,471,160,58,'#d9cbb3'),
      text('game_date',s.date.toUpperCase(),180,939,700,40,'#f5f2eb'),
      text('tipoff_time',s.time.toUpperCase(),1040,939,700,40,'#f5f2eb'),
      text('event_venue',s.venue.toUpperCase(),200,1000,1520,20,'#b3bdc9')];
  }
  const templates=[
    {id:'classic',name:'Classic',build:classicScene},
    {id:'baseline',name:'Baseline',build:baselineScene},
    {id:'fastbreak',name:'Fastbreak',build:fastbreakScene},
    {id:'hardwood',name:'Hardwood',build:hardwoodScene},
    {id:'audio-only',name:'Audio Only',build:s=>hardwoodScene(s,true)},
    {id:'pulse',name:'Pulse',build:pulseScene},
    {id:'alloy',name:'Alloy',build:alloyScene},
    {id:'orbit',name:'Orbit',build:orbitScene},
    {id:'rivalry',name:'Rivalry',build:rivalryScene},
    {id:'courtline',name:'Courtline',build:courtlineScene},
    {id:'spotlight',name:'Spotlight',build:spotlightScene}
  ];
  function scene(s,id='classic'){return (templates.find(t=>t.id===id)||templates[0]).build({...s,sport:s.sport||'BASKETBALL'});}
  function draw(target,layers,{plate=false,guides=false}={}){const c=target.getContext('2d');c.clearRect(0,0,W,H);for(const l of layers){if(plate&&l.name!=='backplate')continue;if(l.type==='image'){c.drawImage(l.canvas,0,0);}else{c.fillStyle=l.color;c.font=`${l.weight} ${l.size}px ${l.font}`;c.textBaseline='top';c.textAlign=l.align;c.fillText(l.value,l.align==='center'?l.x+l.w/2:l.align==='right'?l.x+l.w:l.x,l.y);}}if(guides){c.strokeStyle='#72f6b9';c.lineWidth=2;c.setLineDash([12,10]);c.strokeRect(64,54,1792,972);c.setLineDash([]);}return target;}
  return {W,H,canvas,scene,draw,templates};
})();
