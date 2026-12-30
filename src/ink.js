/* 붓으로 다시 긋기. 작은 그림들은 굵기가 똑같은 줄과 새것 같은 색으로 그려 두었다. 여기서 그 길을 따라 붓이 눌리고 풀리는 줄을 다시 긋고,
   광물 물감처럼 가라앉은 색을 줄에서 조금 어긋나게 얹는다. 인물 그림과 한 손에서 나온 것처럼 보이게 하는 일이고, 모양과 뜻은 그대로다.
   결과는 그림마다 늘 같다. */
const Ink=(()=>{
  const f=n=>String(Math.round(n*10)/10);
  // A slow wave with no straight repeat; k picks the stroke.
  const sway=(s,k)=>Math.sin(s*.9+k*2.1)*.5+Math.sin(s*2.3+k*5.7)*.3+Math.sin(s*4.7+k)*.2;

  /* ── 길 읽기 ── */
  function curve(out,ax,ay,bx,by,cx,cy,dx,dy){
    const n=Math.max(3,Math.min(14,Math.ceil((Math.hypot(bx-ax,by-ay)+Math.hypot(cx-bx,cy-by)+Math.hypot(dx-cx,dy-cy))/2.2)));
    for(let i=1;i<=n;i++){const t=i/n,u=1-t;out.push([u*u*u*ax+3*u*u*t*bx+3*u*t*t*cx+t*t*t*dx,u*u*u*ay+3*u*u*t*by+3*u*t*t*cy+t*t*t*dy]);}
  }
  function bow(out,x,y,rx,ry,tilt,big,sweep,ex,ey){
    if(!rx||!ry||x===ex&&y===ey){out.push([ex,ey]);return;}
    const a=tilt*Math.PI/180,c=Math.cos(a),s=Math.sin(a),px=(c*(x-ex)+s*(y-ey))/2,py=(-s*(x-ex)+c*(y-ey))/2;
    rx=Math.abs(rx);ry=Math.abs(ry);const l=px*px/rx/rx+py*py/ry/ry;if(l>1){rx*=Math.sqrt(l);ry*=Math.sqrt(l);}
    const q=Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*py*py-ry*ry*px*px)/(rx*rx*py*py+ry*ry*px*px)))*(big===sweep?-1:1),qx=q*rx*py/ry,qy=-q*ry*px/rx;
    const mx=c*qx-s*qy+(x+ex)/2,my=s*qx+c*qy+(y+ey)/2,t0=Math.atan2((py-qy)/ry,(px-qx)/rx);
    let turn=Math.atan2((-py-qy)/ry,(-px-qx)/rx)-t0;if(sweep&&turn<0)turn+=Math.PI*2;if(!sweep&&turn>0)turn-=Math.PI*2;
    const n=Math.max(3,Math.min(26,Math.ceil(Math.abs(turn)*Math.max(rx,ry)/1.8)));
    for(let i=1;i<=n;i++){const t=t0+turn*i/n;out.push([mx+rx*Math.cos(t)*c-ry*Math.sin(t)*s,my+rx*Math.cos(t)*s+ry*Math.sin(t)*c]);}
  }
  function trace(d){
    const T=d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)/g)||[],runs=[];let i=0,cmd='',x=0,y=0,sx=0,sy=0,hx=0,hy=0,run=null,last='';
    const num=()=>+T[i++],flag=()=>{const v=T[i];if(v.length>1&&/^[01]/.test(v)){T[i]=v.slice(1);return +v[0];}i++;return +v;};
    const line=(nx,ny)=>{const n=Math.max(1,Math.min(6,Math.round(Math.hypot(nx-x,ny-y)/5)));for(let k=1;k<=n;k++)run.pts.push([x+(nx-x)*k/n,y+(ny-y)*k/n]);x=nx;y=ny;};
    while(i<T.length){
      if(/[a-zA-Z]/.test(T[i]))cmd=T[i++];else if(!cmd)break;
      const C=cmd.toUpperCase(),rel=cmd!==C,ox=rel?x:0,oy=rel?y:0;
      if(C==='Z'){if(run){run.shut=true;if(Math.hypot(x-sx,y-sy)>.2)line(sx,sy);}x=sx;y=sy;run=null;last=C;cmd='';continue;}
      if(C==='M'){x=ox+num();y=oy+num();sx=x;sy=y;run={pts:[[x,y]],shut:false};runs.push(run);cmd=rel?'l':'L';last=C;continue;}
      if(!run){run={pts:[[x,y]],shut:false};runs.push(run);sx=x;sy=y;}
      if(C==='L')line(ox+num(),oy+num());
      else if(C==='H')line(ox+num(),y);
      else if(C==='V')line(x,oy+num());
      else if(C==='C'||C==='S'){let ax,ay;if(C==='C'){ax=ox+num();ay=oy+num();}else{ax=/[CS]/.test(last)?2*x-hx:x;ay=/[CS]/.test(last)?2*y-hy:y;}const bx=ox+num(),by=oy+num(),ex=ox+num(),ey=oy+num();curve(run.pts,x,y,ax,ay,bx,by,ex,ey);hx=bx;hy=by;x=ex;y=ey;}
      else if(C==='Q'||C==='T'){let ax,ay;if(C==='Q'){ax=ox+num();ay=oy+num();}else{ax=/[QT]/.test(last)?2*x-hx:x;ay=/[QT]/.test(last)?2*y-hy:y;}const ex=ox+num(),ey=oy+num();curve(run.pts,x,y,x+(ax-x)*2/3,y+(ay-y)*2/3,ex+(ax-ex)*2/3,ey+(ay-ey)*2/3,ex,ey);hx=ax;hy=ay;x=ex;y=ey;}
      else if(C==='A'){const rx=num(),ry=num(),a=num(),b=flag(),w=flag(),ex=ox+num(),ey=oy+num();bow(run.pts,x,y,rx,ry,a,b,w,ex,ey);x=ex;y=ey;}
      else break;
      last=C;
    }
    return runs;
  }

  /* ── 붓질 ── */
  // One stroke as a filled shape. A closed line swells where it runs along the lower right, as if lit from the upper left; an open one starts pressed and lifts off.
  function brush(run,w,k,dry,stay){
    const p=run.pts,n=p.length;
    if(n<2||n===2&&Math.hypot(p[1][0]-p[0][0],p[1][1]-p[0][1])<.05){const [x,y]=p[0],r=w/2;return 'M'+f(x-r)+' '+f(y)+'a'+f(r)+' '+f(r*.9)+' 0 1 0 '+f(2*r)+' 0a'+f(r)+' '+f(r*.9)+' 0 1 0 '+f(-2*r)+' 0z';}
    const L=[],R=[];let s=0,whole=0;for(let i=1;i<n;i++)whole+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
    for(let i=0;i<n;i++){
      const a=p[i?i-1:run.shut?n-2:0],b=p[i<n-1?i+1:run.shut?1:n-1];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
      if(i)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
      const t=whole?s/whole:0,round=run.shut?Math.sin(Math.PI*t):1,tip=run.shut?1:stay?1-.12*Math.max(0,t*8-7):Math.min(1,.62+t*5)*Math.min(1,.34+(1-t)*(whole>8?3.4:2.2));
      const h=w/2*tip*(1+dry*(sway(s*.5,k)*.42*round))*(run.shut?1+dry*.34*(Math.abs(tx)*.8+Math.abs(ty)*.6)*((run.turn>0?1:-1)*(tx*-.8+ty*.6)>0?-1:1):1);
      const j=dry*sway(s*.33,k+3)*.2*round;
      L.push([p[i][0]-ty*(h+j),p[i][1]+tx*(h+j)]);R.push([p[i][0]+ty*(h-j),p[i][1]-tx*(h-j)]);
    }
    const go=q=>q.map(v=>f(v[0])+' '+f(v[1])).join('L');
    return run.shut?'M'+go(L)+'zM'+go(R.reverse())+'z':'M'+go(L)+'L'+go(R.reverse())+'z';
  }
  const turn=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1];}return a/2;};

  /* ── 물감 ── */
  // Mineral pigment: less pure, a little of the paper in it, no pure white.
  const pots={};
  function pigment(c){
    if(!/^#[0-9a-f]{6}$/i.test(c)&&!/^#[0-9a-f]{3}$/i.test(c))return c;
    if(pots[c])return pots[c];
    const h=c.length===4?c.slice(1).replace(/./g,'$&$&'):c.slice(1),v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)),g=v[0]*.3+v[1]*.59+v[2]*.11;
    if(g<46)return pots[c]='#1f1510';
    const paper=[214,186,140],k=.88;
    return pots[c]='#'+v.map((x,i)=>Math.max(0,Math.min(250,Math.round((g+(x-g)*k)*.9+paper[i]*.085))).toString(16).padStart(2,'0')).join('');
  }
  const shade=(c,m)=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*m).toString(16).padStart(2,'0')).join('');

  /* ── 다시 그리기 ── */
  const attr=s=>{const o={};s.replace(/([\w-]+)="([^"]*)"/g,(_,k,v)=>{o[k]=v;});return o;};
  const oval=a=>{const x=+a.cx,y=+a.cy,rx=+(a.rx??a.r),ry=+(a.ry??a.r);return 'M'+(x-rx)+' '+y+'A'+rx+' '+ry+' 0 1 1 '+(x+rx)+' '+y+'A'+rx+' '+ry+' 0 1 1 '+(x-rx)+' '+y+'z';};
  // body: path, circle, ellipse, g and text. base: what the outer group sets. unit: how large the drawing is against a 40-wide one.
  function redraw(body,base={},unit=1){
    const stack=[{fill:'#000',stroke:'none','stroke-width':1,...base}];let out='',k=0;
    const all=[...body.matchAll(/ d="([^"]+)"/g)].map(v=>v[1]);
    for(const m of body.matchAll(/<(\/?)(g|path|circle|ellipse|text)\b([^>]*?)(\/?)>/g)){
      const top=stack[stack.length-1];
      if(m[2]==='g'){if(m[1]){stack.pop();out+='</g>';}else{const a=attr(m[3]);stack.push({...top,...a});out+='<g'+(a.transform?' transform="'+a.transform+'"':'')+(a.class?' class="'+a.class+'"':'')+(a.opacity?' opacity="'+a.opacity+'"':'')+'>';}continue;}
      if(m[2]==='text'){if(!m[1])out+=m[0]+body.slice(m.index+m[0].length,body.indexOf('</text>',m.index))+'</text>';continue;}
      const own=attr(m[3]),a={...top,...own},runs=trace((m[2]==='path'?a.d:oval(a)).replace(/,/g,' ')),wrap=own.transform||own.class||own.opacity;k++;
      if(wrap)out+='<g'+(own.transform?' transform="'+own.transform+'"':'')+(own.class?' class="'+own.class+'"':'')+(own.opacity?' opacity="'+own.opacity+'"':'')+'>';
      const web=a.fill!=='none'&&/^url/.test(a.fill);
      if(web||a['stroke-dasharray'])out+='<'+m[2]+(m[2]==='path'?' d="'+a.d+'"':'')+Object.entries(own).filter(([n])=>!/^(class|transform|opacity|d|fill|stroke)$/.test(n)).map(([n,v])=>' '+n+'="'+v+'"').join('')+' fill="'+(web?a.fill:a.fill==='none'?'none':pigment(a.fill))+'" stroke="'+(a.stroke==='none'?'none':pigment(a.stroke))+'" stroke-width="'+a['stroke-width']+'"/>';
      else{
        const lined=a.stroke!=='none',stay=!!a.d&&all.indexOf(a.d)!==all.lastIndexOf(a.d);
        if(a.fill!=='none'){
          const c=pigment(a.fill),go=(q,dx,dy,m=1,x0=0,y0=0)=>'M'+q.map(v=>f(x0+(v[0]-x0)*m+dx)+' '+f(y0+(v[1]-y0)*m+dy)).join('L')+'z',slip=lined?.55*unit:0,big=runs[0]&&Math.abs(turn(runs[0].pts))>70*unit*unit&&runs.length===1;
          out+='<path d="'+runs.map(r=>go(r.pts,slip,slip*.7)).join('')+'" fill="'+(big?shade(c,.86):c)+'"/>';
          if(big){const p=runs[0].pts,x=p.reduce((s,v)=>s+v[0],0)/p.length,y=p.reduce((s,v)=>s+v[1],0)/p.length;out+='<path d="'+go(p,-.35*unit,-.55*unit,.9,x,y)+'" fill="'+c+'"/>';}
        }
        if(lined){const w=+a['stroke-width'],dark=pigment(a.stroke)==='#1f1510';
          out+='<path d="'+runs.map((r,i)=>{r.turn=r.shut?turn(r.pts):0;return brush(r,w*(dark?.98:.95),k*3+i,1,stay);}).join('')+'" fill="'+pigment(a.stroke)+'" fill-rule="'+(runs.some(r=>r.shut)?'evenodd':'nonzero')+'"/>';}
      }
      if(wrap)out+='</g>';
    }
    return out;
  }
  const svg=(body,line=1.7)=>'<svg viewBox="0 0 40 40" aria-hidden="true">'+redraw(body,{stroke:'#22140a','stroke-width':line})+'</svg>';
  return {svg,redraw,pigment,trace};
})();
