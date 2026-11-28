/* Original basketball templates. Each scene powers preview, image and GT exports. */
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
  function classicScene(s){let bg=canvas();backplate(bg.getContext('2d'));let p=canvas();panels(p.getContext('2d'),s.awayColor,s.homeColor,s.awayLogo,s.homeLogo);
    const layers=[{type:'image',name:'backplate',canvas:bg},{type:'image',name:'team_panels',canvas:p},{type:'image',name:'brand_logo',canvas:brandLayer(s.brand)},
      {type:'image',name:'visitor_logo',canvas:logoLayer(s.awayLogo,480),box:[342,316,618,592]},{type:'image',name:'home_logo',canvas:logoLayer(s.homeLogo,1440),box:[1302,316,1578,592]},
      text('sport_heading','BASKETBALL',300,67,800,70,'#f6f7f4','left',900),text('brand_caption',s.brand?'TOTAL MEDIA SPORTS':'MATCHUP MAKER',304,146,750,22,'#b3c4d4','left'),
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
  function initials(name){return name.trim().split(/\s+/).map(w=>w[0]||'').slice(0,3).join('').toUpperCase();}
  function teams(s,boxes){
    const layers=[];
    for(const [role,side,box] of [['visitor','away',boxes[0]],['home','home',boxes[1]]]){
      layers.push(fittedImage(role+'_logo',s[side+'Logo'],box));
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
        c.fillStyle=logoBackground(img);c.fillRect(1486,y+14,330,254);
        line(c,1424,y+40,1424,y+242,'#14253318');
      }
    });
    return [bg,accents,brand(s,[79,65,223,167]),...teams(s,[[1541,277,1761,497],[1541,607,1761,827]]),
      text('sport_heading','BASKETBALL',286,65,1000,92,ink,'left'),
      text('competition',s.category,292,167,1030,25,muted,'left'),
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
        poly(c,[[x-202,311],[x+214,311],[x+181,666],[x-235,666]],logoBackground(img));
      }
      poly(c,[[891,441],[1065,441],[1022,558],[848,558]],'#0c1522');
      line(c,64,980,1856,980,'#12233228');
    });
    return [bg,accents,brand(s,[1680,64,1836,176]),...teams(s,[[280,322,600,642],[1308,322,1628,642]]),
      text('sport_heading','BASKETBALL',80,57,1460,126,'#f4f5ef','left',900),
      text('competition',s.category,88,194,1460,26,'#aebdcb','left'),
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
    const finish=c.createLinearGradient(0,0,W,H);finish.addColorStop(0,'#fff4d013');finish.addColorStop(.45,'#fff4d000');finish.addColorStop(1,'#6f3e151f');c.fillStyle=finish;c.fillRect(0,0,W,H);
    return woodCourt;
  }
  function hardwoodScene(s){
    const bg={type:'image',name:'backplate',canvas:hardwoodBackplate()};
    const accents=imageLayer('team_panels',c=>{
      c.fillStyle='#12212ff5';c.fillRect(64,54,1792,160);c.fillRect(64,890,1792,136);
      line(c,960,916,960,962,'#fff5db40');
      for(const [x,color,img] of [[480,s.awayColor,s.awayLogo],[1440,s.homeColor,s.homeLogo]]){
        c.save();c.shadowColor='#4d301b50';c.shadowBlur=28;c.shadowOffsetY=12;
        circle(c,x,510,190,'#12212f');c.restore();circle(c,x,510,180,logoBackground(img));
        c.strokeStyle=color;c.lineWidth=7;c.beginPath();c.arc(x,510,187,0,Math.PI*2);c.stroke();
        c.fillStyle='#12212ff5';c.fillRect(x-400,740,800,108);c.fillStyle=color;c.fillRect(x-400,740,800,6);
      }
      circle(c,960,510,68,'#12212f');c.strokeStyle='#fff3d7';c.lineWidth=3;c.beginPath();c.arc(960,510,68,0,Math.PI*2);c.stroke();
    });
    return [bg,accents,brand(s,[86,81,230,183]),...teams(s,[[328,358,632,662],[1288,358,1592,662]]),
      text('sport_heading','BASKETBALL',290,87,900,88,'#fff3dc','left'),
      text('competition',s.category,1240,119,560,28,'#e9c58d','right'),
      text('visitor_name',s.awayName.toUpperCase(),108,761,744,64),
      text('home_name',s.homeName.toUpperCase(),1068,761,744,64),
      text('versus','VS',898,484,124,49,'#fff3dc'),
      text('game_date',s.date.toUpperCase(),120,917,760,37),
      text('tipoff_time',s.time.toUpperCase(),1040,917,760,37),
      text('event_venue',s.venue.toUpperCase(),160,986,1600,23,'#e9c58d')];
  }
  const templates=[
    {id:'classic',name:'Classic',build:classicScene},
    {id:'baseline',name:'Baseline',build:baselineScene},
    {id:'fastbreak',name:'Fastbreak',build:fastbreakScene},
    {id:'hardwood',name:'Hardwood',build:hardwoodScene}
  ];
  function scene(s,id='classic'){return (templates.find(t=>t.id===id)||templates[0]).build(s);}
  function draw(target,layers,{plate=false,guides=false}={}){const c=target.getContext('2d');c.clearRect(0,0,W,H);for(const l of layers){if(plate&&l.name!=='backplate')continue;if(l.type==='image'){c.drawImage(l.canvas,0,0);}else{c.fillStyle=l.color;c.font=`${l.weight} ${l.size}px ${l.font}`;c.textBaseline='top';c.textAlign=l.align;c.fillText(l.value,l.align==='center'?l.x+l.w/2:l.align==='right'?l.x+l.w:l.x,l.y);}}if(guides){c.strokeStyle='#72f6b9';c.lineWidth=2;c.setLineDash([12,10]);c.strokeRect(64,54,1792,972);c.setLineDash([]);}return target;}
  return {W,H,canvas,scene,draw,templates};
})();
