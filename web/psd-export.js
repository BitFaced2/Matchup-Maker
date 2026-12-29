/* Layered PSDs retain the browser-rendered pixels and native editable type. */
window.MatchupPsd = (() => {
  const names={backplate:'Background',team_panels:'Team colors and artwork',brand_logo:'TMS logo',visitor_logo:'Left team logo',home_logo:'Right team logo',visitor_name:'Left school name',home_name:'Right school name',sport_heading:'Sport',competition:'Competition',versus:'VS',game_date:'Date',tipoff_time:'Tip-off time',event_venue:'Event or venue',brand_caption:'Brand caption',visitor_initials:'Left team initials',home_initials:'Right team initials'};
  names.audio_only='Audio Only';
  function editableText(layer){
    const c=document.createElement('canvas').getContext('2d');
    c.font=`${layer.weight} ${layer.size}px ${layer.font}`;
    c.textBaseline='alphabetic';const alphabetic=c.measureText(layer.value);
    c.textBaseline='top';const top=c.measureText(layer.value);
    // PSD point type uses the alphabetic baseline; canvas scenes use the top.
    const baseline=layer.y+alphabetic.actualBoundingBoxAscent-top.actualBoundingBoxAscent;
    const anchor=layer.align==='center'?layer.x+layer.w/2:layer.align==='right'?layer.x+layer.w:layer.x;
    const rgb=parseInt(layer.color.slice(1),16);
    return {
      text:layer.value,shapeType:'point',transform:[1,0,0,1,anchor,baseline],
      antiAlias:'sharp',orientation:'horizontal',
      style:{font:{name:layer.font==='Impact'?'Impact':layer.weight>=900?'Arial-Black':layer.weight>=700?'Arial-BoldMT':'ArialMT'},fontSize:layer.size,fillColor:{r:(rgb>>16)&255,g:(rgb>>8)&255,b:rgb&255},kerning:0,autoKerning:true},
      paragraphStyle:{justification:layer.align}
    };
  }
  function build(layers,{plate=false}={}){
    const T=MatchupTemplate;
    const selected=layers.filter(l=>(!plate||l.name==='backplate')&&(l.type!=='text'||l.value));
    // ag-psd 34 stores the array in painting order (background first).
    const children=selected.map(l=>{
      const layer={name:names[l.name]||l.name,canvas:T.draw(T.canvas(),[l]),blendMode:'normal',opacity:1};
      if(l.type==='text')layer.text=editableText(l);
      return layer;
    });
    const psd={width:T.W,height:T.H,children,canvas:T.draw(T.canvas(),selected),
      imageResources:{resolutionInfo:{horizontalResolution:72,horizontalResolutionUnit:'PPI',widthUnit:'Inches',verticalResolution:72,verticalResolutionUnit:'PPI',heightUnit:'Inches'}}};
    return new Blob([agPsd.writePsdUint8Array(psd,{trimImageData:true,generateThumbnail:true,noBackground:true})],{type:'image/vnd.adobe.photoshop'});
  }
  return {build};
})();
