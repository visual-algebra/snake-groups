// A snapshot goes after # on the public URL. This also lets someone using
// the portable edition share a view without exposing a local file path.
(function(root) {
  'use strict';
  const site='https://visual-algebra.github.io/snake-groups/';

  function link({start,distance,closed,periods,k,highlight,ribbons,fibers,scaleStart,selected,trace,zoom}) {
    const p=new URLSearchParams({x:start,d:distance});
    if(closed) p.set('view','table');
    if(closed || k!==1) p.set('k',k);
    if(periods!==1) p.set('periods',periods);
    if(highlight!=='none') p.set('highlight',highlight);
    if(!ribbons) p.set('ribbons','0');
    if(fibers) p.set('fibers','1');
    // Tape positions are one-based in the UI, while row numbers start at 0.
    if(scaleStart!==null) p.set('scale',scaleStart+1);
    if(trace!==null) p.set('trace',trace+1);
    if(selected) p.set('row',selected);
    if(zoom!==100) p.set('zoom',zoom);
    return site+'#'+p;
  }

  function read(hash, math) {
    if(hash.length>1024) return null;
    const p=new URLSearchParams(hash.slice(1));
    const start=p.get('x') || '';
    if(!/^[01]{3,29}$/.test(start)) return null;
    const number=(key,initial,lo,hi)=>{
      if(!p.has(key)) return initial;
      const v=p.get(key);
      return /^\d+$/.test(v) && +v>=lo && +v<=hi ? +v : NaN;
    };
    const distance=number('d',1,1,Math.floor(start.length/2));
    const mode=p.get('view') ?? 'scroll';
    const highlight=p.get('highlight') ?? 'none';
    const k=number('k',1,1,1000);
    const periods=number('periods',1,1,1000);
    const zoom=number('zoom',100,60,180);
    const ribbons=number('ribbons',1,0,1), fibers=number('fibers',0,0,1);
    if(![distance,k,periods,zoom,ribbons,fibers].every(Number.isInteger) || zoom%10 ||
       !['scroll','table'].includes(mode) || !['none','s','c','both'].includes(highlight)) return null;
    const graph=math.cycle(start.length,distance);
    if(!graph.isIndependent(start)) return null;

    // Validate against the actual orbit, including automatic extra periods
    // for a scale whose endpoint would otherwise be outside the scroll.
    const s=math.analyze(graph.orbit(start),distance);
    const closed=mode==='table';
    const position=number('scale',0,1,(closed?k:1000)*s.tape.length);
    if(!Number.isInteger(position)) return null;
    const scaleStart=position ? position-1 : null;
    const copies=closed ? k : Math.max(periods,position ? math.scaleWindow(s,scaleStart).periods : 1);
    const selected=number('row',0,0,copies*s.period-1);
    const live=number('trace',0,1,copies*s.tape.length);
    if(!Number.isInteger(selected) || !Number.isInteger(live)) return null;
    const trace=live ? live-1 : null;
    if(live && (position || (!fibers && highlight==='none') || !s.live(trace))) return null;
    return {start,distance,closed,periods,k,highlight,ribbons:!!ribbons,fibers:!!fibers,
      scaleStart,selected,trace,zoom};
  }

  const api={link,read};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.ScrollShare=api;
})(globalThis);
