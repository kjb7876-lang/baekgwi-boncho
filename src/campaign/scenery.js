/* Ink silhouettes in the distance mark the garrison's move. Units use the same logical grid in every region. */
const CampaignScenery = (() => {
  // Forty-four authored backgrounds, with at most four decoded for Canvas.
  // Images do not participate in the seeded game RNG or the save payload.
  const regions={soljae:'rural',ferry:'coast',pyeongyang:'fortress',hwanghae:'rural',hanyang:'fortress',peninsula:'fortress',qing:'coast',japan:'rural',ryukyu:'coast',vietnam:'coast',baekdu:'baekdu'};
  const labels={rural:'산자락 약방',coast:'나루 구휼소',fortress:'성곽 방어선',baekdu:'백두산 봉인단'};
  const pictures=new Map();
  function profile(id,fieldId){
    const fields=typeof Battlefields==='undefined'?[]:Battlefields.list(id);
    const f=fields.find(f=>f.id===fieldId)||fields.find(f=>f.id===Battlefields.current().id)||fields[Math.min(3,Battlefields.cleared(id))];
    const region=regions[id]||'rural',key=f?.art||region;
    const fallback=region==='rural'?window.BATTLE_LANDSCAPE:window.CAMPAIGN_LANDSCAPES?.[region];
    return {key,label:f?.name||labels[key],source:window.FIELD_LANDSCAPES?.[key]||(key==='rural'?window.BATTLE_LANDSCAPE:window.CAMPAIGN_LANDSCAPES?.[key])||fallback};
  }
  // The decoded painting of the current field, or null while it loads. Asking for it starts the load.
  function load(id){
    const p=profile(id);let item=pictures.get(p.key);
    if(item){pictures.delete(p.key);pictures.set(p.key,item);}
    if(!item&&p.source&&typeof Image!=='undefined'){
      item={image:new Image(),failed:false};pictures.set(p.key,item);
      const repaint=()=>{if(pictures.get(p.key)===item&&typeof MobilePlay!=='undefined')MobilePlay.relayout();};
      item.image.onload=repaint;
      item.image.onerror=()=>{item.failed=true;repaint();};item.image.src=p.source;
      while(pictures.size>4){const oldest=pictures.keys().next().value,old=pictures.get(oldest);old.image.onload=old.image.onerror=null;pictures.delete(oldest);}
    }
    return {key:p.key,image:item&&!item.failed&&item.image.complete&&item.image.naturalWidth?item.image:null};
  }
  function background(g,id,fallback){
    const {image}=load(id);
    if(image){g.drawImage(image,0,0,900,350);return true;}
    fallback(g);return false;
  }
  function atmosphere(g,id,t,economy,reducedMotion){
    if(reducedMotion)return;
    const key=id==='baekdu'?'baekdu':regions[id],n=economy?3:7;
    g.save();g.lineWidth=.7;
    // Sparse decorative particles; the slot's climate is still the only weather modifier.
    for(let i=0;i<n;i++){
      const x=(i*139.7+t*(key==='baekdu'?12:5))%940-20;
      const y=key==='baekdu'?(i*71+t*10)%330:179+Math.sin(t*.18+i)*3;
      g.fillStyle=key==='baekdu'?'rgba(220,231,232,.35)':'rgba(217,224,207,.13)';
      g.beginPath();g.ellipse(x,y,key==='baekdu'?1.1:24+i*5,key==='baekdu'?.8:1.3,0,0,Math.PI*2);g.fill();
    }
    g.restore();
  }
  const hills = {
    baekdu:'M425 141 511 113 542 80 575 86 612 61 645 71 683 46 714 63 739 51 787 89 819 80 864 124 900 133V160H425Z',
    vietnam:'M437 152q52-8 63-24 10-48 23-49 22-1 20 42 27-9 38-50 13-29 27 13l14 43q20 6 31-8 21-40 33-29 16 14 17 39 31 12 43-6 15-29 26-21 11 10 18 33l110 14v15H437Z'
  };
  const vessels = new Set(['ferry','ryukyu','vietnam','qing']);
  function paint(g, id, path, line) {
    if(window.FIELD_LANDSCAPES?.[profile(id).key])return;
    if(['soljae','ferry','pyeongyang','hanyang','peninsula','baekdu'].includes(id))return;
    const ink='#333d3a', pale='#a9afa0';
    g.save();g.globalAlpha=.72;
    if(hills[id]){
      path(g,hills[id],id==='baekdu'?'#586269':'#53685e');
      if(id==='baekdu'){
        path(g,'M542 80l-12 27 16-12 7 4 11-9 11-4-17 2zm70-19-17 31 13-10 8 6 13-10 16-7-24 4zm71-15-20 27 18-10 7 4 9-3 17-1-15-7zm56 5-16 20 12-7 7 7 9-5 15 6z','#c1c8c0');
      }
    }
    if(vessels.has(id)){
      const little=id==='ferry',x=little?574:661,y=little?141:136;
      g.translate(x,y);
      path(g,'M-38 1Q-9 9 26 1l14-4-12 13-53 1Z',ink);
      if(little){line(g,[[-28,-2],[18,14]],pale,1.5);}
      else{
        line(g,[[0,3],[0,-48]],ink,2);
        path(g,'M-2-45Q-20-34-25-5l24 2z','#9b9780',ink,1.4);
        path(g,'M2-39q17 12 26 31L2-4Z','#8e8b77',ink,1.2);
        for(let i=0;i<3;i++)line(g,[[-7-i*5,-33+i*9],[-2,-31+i*9]],ink,1);
      }
    } else if(id==='japan'||id==='hanyang'||id==='pyeongyang'){
      const levels=id==='japan'?4:2;
      g.translate(665,129);
      for(let i=0;i<levels;i++){
        const w=29-i*4,y=-i*10;
        g.fillStyle=ink;g.fillRect(-w*.64,y-8,w*1.28,10);
        path(g,'M'+(-w-4)+' '+(y-5)+'Q'+(-w/2)+' '+(y-6)+' '+(-w/3)+' '+(y-14)+'h'+(w*2/3)+'Q'+(w/2)+' '+(y-6)+' '+(w+4)+' '+(y-5)+'Q0 '+y+' '+(-w-4)+' '+(y-5)+'Z',ink);
        for(let j=-1;j<2;j++){g.fillStyle='#b4a783';g.fillRect(j*6-1,y-5,2.3,3);}
      }
    } else if(id==='peninsula'||id==='hwanghae'){
      g.translate(680,119);
      for(let i=0;i<4;i++){
        const x=i*28,y=5*Math.sin(i);
        line(g,[[x,y+17],[x,y-24]],ink,2);
        path(g,'M'+x+' '+(y-25)+'q10 3 19 1l-6 7 6 4q-11 4-19 0Z',i%2?'#967964':'#7e8c80');
      }
    }
    g.restore();
  }
  return {paint,profile,picture:load,background,atmosphere,cacheSize:()=>pictures.size};
})();
