'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

// Execute the shipped, self-contained HTML in its published script order.
// Simulation proceeds only when a test advances time. DOM paint and real-time
// audio/animation are outside these logic tests and are covered by browser QA.
const html = fs.readFileSync(process.env.GAME_HTML || path.resolve('dist/index.html'), 'utf8');
const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
// Data blocks (<script type="application/json" id=...>) are read by the page with getElementById, not run.
const jsonBlocks = new Map(blocks.filter(m=>/type="application\/json"/.test(m[1])).map(m=>[/id="([^"]+)"/.exec(m[1])[1],m[2]]));
// A deferred script is a file beside the page and runs after everything written in it.
const late = m=>/\bdefer\b[^>]*\bsrc="([^"]+)"/.exec(m[1])?.[1];
const beside = name=>fs.readFileSync(path.join(path.dirname(process.env.GAME_HTML || path.resolve('dist/index.html')), name), 'utf8');
const code = blocks.filter(m=>!/type="application\/json"/.test(m[1]));
const scripts = [...code.filter(m=>!late(m)).map(m=>m[2]),...code.filter(late).map(m=>beside(late(m)))]
  .map((source, i) => new vm.Script(source, {filename: 'dist/index.html#script-' + i}));
const ids = [...html.slice(0,html.indexOf('<script',html.indexOf('<body'))).matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
function element() {
  const attributes = new Map(), classes = new Set();
  return {
    hidden:false, style:{setProperty(){}}, dataset:{}, children:[], scrollTop:0, innerHTML:'', textContent:'',
    classList:{add:(...names)=>names.forEach(n=>classes.add(n)), remove:(...names)=>names.forEach(n=>classes.delete(n)),
      toggle:(name,enabled)=>enabled?classes.add(name):classes.delete(name), contains:n=>classes.has(n)},
    append(...elems){this.children.push(...elems);}, appendChild(el){this.children.push(el);return el;},
    replaceChildren(...elems){this.children=elems;}, focus(){}, remove(){}, scrollIntoView(){},
    addEventListener(){}, removeEventListener(){}, querySelector(){return null;}, querySelectorAll(){return [];},
    setAttribute(key,value){attributes.set(key,String(value));}, removeAttribute(key){attributes.delete(key);},
    getAttribute(key){return attributes.get(key)??null;},
    getBoundingClientRect(){return {top:0,left:0,width:0,height:0,bottom:0,right:0};}
  };
}
function openGame(options={}) {
  const els = new Map(ids.map(id=>[id,Object.assign(element(),{id})]));
  for(const [id,text] of jsonBlocks)els.set(id,Object.assign(element(),{id,textContent:text}));
  // The HUD also addresses elements inside markup rendered by the game.
  const byId=id=>{if(!els.has(id))els.set(id,Object.assign(element(),{id}));return els.get(id);};
  const storage = options.storage || new Map();
  let now=0, nextTimer=0;
  const timers=new Map();
  function elapse(milliseconds){
    const end=now+milliseconds;
    for(let work=0;work<2000;work++){
      const due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
      if(!due){now=end;return;}
      const [id,task]=due;timers.delete(id);now=task.at;task.fn();
    }
    throw Error('game callback loop did not settle');
  }
  const document = {
    body:element(), documentElement:element(), activeElement:null, hidden:false,
    getElementById:byId, createElement:element, createDocumentFragment:element,
    querySelector:sel=>sel==='.brandSeal'?byId('test-brand-seal'):null,
    querySelectorAll:()=>[], addEventListener(){}, removeEventListener(){}
  };
  const context = vm.createContext({
    console, document, navigator:options.navigator||{}, performance:{now:()=>now}, structuredClone,
    matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),
    addEventListener(){}, removeEventListener(){}, requestAnimationFrame:()=>1, cancelAnimationFrame(){},
    setTimeout(fn,ms=0){const id=++nextTimer;timers.set(id,{fn,at:now+ms});return id;},clearTimeout:id=>timers.delete(id), innerWidth:390,innerHeight:844,
    crypto:{getRandomValues(a){a[0]=options.seed??18210321;return a;}},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
  });
  context.window=context;
  for(const script of scripts)script.runInContext(context);
  const run=source=>vm.runInContext(source,context,{timeout:10000});
  if(!options.keepChronicle)run("if (!$('chronicleWrap').hidden) closeChronicle()");
  const read=source=>structuredClone(run(source));
  return {run,read,storage,elapse};
}
module.exports={openGame};
