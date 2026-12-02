(function(root){
  'use strict';
  function wrapLines(ctx,text,width){
    const result=[];
    for(const paragraph of String(text||'').split('\n')){
      let line='';
      for(const word of paragraph.split(/\s+/).filter(Boolean)){
        if(ctx.measureText(word).width>width){
          if(line){result.push(line);line='';}
          for(const char of word){if(line&&ctx.measureText(line+char).width>width){result.push(line);line='';}line+=char;}
        }else if(line&&ctx.measureText(line+' '+word).width>width){result.push(line);line=word;}
        else line+=(line?' ':'')+word;
      }
      result.push(line);
    }
    return result;
  }
  function sectionsFromPlan(plan){
    const v=plan.invitation;
    const sections=[{label:'CUÁNDO',text:v.day+'\n'+v.time+' · hora de inicio'},{label:'NUESTROS ANTOJOS',text:v.cravings.replaceAll(' · ','\n')},{label:'EL AMBIENTE',text:v.ambience.replaceAll(' · ','\n')},{label:'EL LUGAR',text:'Sorpresa · '+plan.city}];
    if(v.note)sections.push({label:'TU NOTA',text:v.note});
    return sections;
  }
  async function render(plan,sourceSvg){
    await root.document.fonts?.ready;
    const canvas=root.document.createElement('canvas'),ctx=canvas.getContext('2d');
    if(!ctx)throw Error('No se pudo preparar la imagen.');
    ctx.font='34px "DM Sans", Arial, sans-serif';
    let y=510;const blocks=sectionsFromPlan(plan).map(section=>{const lines=wrapLines(ctx,section.text,820),block={...section,lines,y};y+=48+lines.length*46+38;return block;});
    canvas.width=1080;canvas.height=Math.ceil(y+258);
    const h=canvas.height;ctx.fillStyle='#f5dce2';ctx.fillRect(0,0,1080,h);
    ctx.strokeStyle='#eecfd8';ctx.lineWidth=1;for(let row=25;row<h;row+=35){ctx.beginPath();ctx.moveTo(0,row);ctx.lineTo(1080,row);ctx.stroke();}
    ctx.shadowColor='#93556a22';ctx.shadowBlur=24;ctx.shadowOffsetY=9;ctx.fillStyle='#fffdf8';ctx.beginPath();ctx.roundRect(60,55,960,h-110,14);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.strokeStyle='#e5c6cd';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(78,73,924,h-146,10);ctx.stroke();
    ctx.fillStyle='#eac5b9aa';ctx.save();ctx.translate(540,59);ctx.rotate(-.06);ctx.fillRect(-100,-16,200,48);ctx.restore();
    ctx.textAlign='center';ctx.fillStyle='#a4657b';ctx.font='46px Caveat, cursive';ctx.fillText('para ti, con muchas ganas',540,149);
    ctx.fillStyle='#713448';ctx.font='76px "Instrument Serif", Georgia, serif';ctx.fillText('Tenemos un plan.',540,240);
    if(sourceSvg){
      const clone=sourceSvg.cloneNode(true),style=root.document.createElementNS('http://www.w3.org/2000/svg','style');style.textContent='.bird-eyes{display:none}.bird-happy-eyes{display:block}.bird-hearts{opacity:.65}';clone.append(style);
      const svgText=new XMLSerializer().serializeToString(clone),url=URL.createObjectURL(new Blob([svgText],{type:'image/svg+xml'}));
      try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('No se pudo dibujar a Lati.'));img.src=url});ctx.drawImage(img,430,265,220,220)}finally{URL.revokeObjectURL(url)}
    }
    ctx.textAlign='left';
    for(const block of blocks){ctx.fillStyle='#b0788b';ctx.font='600 23px "DM Sans", Arial, sans-serif';ctx.fillText(block.label,130,block.y);ctx.fillStyle='#664550';ctx.font='34px "DM Sans", Arial, sans-serif';block.lines.forEach((line,i)=>ctx.fillText(line,130,block.y+52+i*46));}
    ctx.strokeStyle='#e7cbd1';ctx.lineWidth=2;ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(130,y);ctx.lineTo(950,y);ctx.stroke();ctx.setLineDash([]);
    ctx.textAlign='center';ctx.fillStyle='#a4657b';ctx.font='42px Caveat, cursive';ctx.fillText('Empezamos a la hora que elegiste.',540,y+65);ctx.fillText('Nos vamos cuando dejemos de decir',540,y+113);ctx.fillText('“una cosa más”.',540,y+161);
    return canvas;
  }
  async function createBlob(plan,svg){const canvas=await render(plan,svg);return new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error('No se pudo guardar la imagen.')),'image/png'));}
  async function download(plan,svg,savedBlob){const blob=savedBlob||await createBlob(plan,svg);const url=URL.createObjectURL(blob),a=root.document.createElement('a');a.href=url;a.download='nuestro-plan-'+plan.snapshot.date+'.png';root.document.body.append(a);a.click();a.remove();root.setTimeout(()=>URL.revokeObjectURL(url),60000);}
  if(typeof module!=='undefined'&&module.exports)module.exports={wrapLines,sectionsFromPlan};
  if(root.document)root.PipoInvitation={render,createBlob,download};
})(typeof window!=='undefined'?window:globalThis);
