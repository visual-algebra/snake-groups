(function () {
  'use strict';
  // Use the same fixed content as the example chooser.
  const exampleNote=document.getElementById('va-example');
  function showExample(title,description){
    exampleNote.hidden=!title;
    exampleNote.firstElementChild.innerHTML=title?'<strong>'+title+'</strong> '+description:'';
  }
  exampleNote.querySelector('button').addEventListener('click',event=>{
    event.stopPropagation();
    showExample();
  });
  const $ = id => document.getElementById(id);
  const define=Definitions.term;
  document.querySelectorAll('.overlays [data-preview]').forEach(label=>{
    label.insertAdjacentHTML('afterend',Definitions.info(label.dataset.preview));
  });
  const { cycle, analyze, quotient, scaleWindow, primitive, mod } = SnakeMath;
  const example = '00001010000';
  const photo = '0000000010000';
  const lastStarts = new Map();
  let graph, catalogue, index, scroll, selected, trace;
  let closed = false, periods = 1, k = 1, zoom = 100, highlight = 'none';
  let view, scaleStart;
  const plot = ScrollPlot.mount($('table-port'), pick);
  const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
  const math = str => `<span class="formula">${str}</span>`;
  const sub = (x,i) => `${x}<sub>${i}</sub>`;
  const pow = (x,i) => i===1 ? x : `${x}<sup>${i}</sup>`;
  const rowName = row => `<i>x</i><sup>(${row})</sup>`;
  const z = order => sub('ℤ',order);
  const num = n => n.toLocaleString('en-US');
  const tableName = () => sub('𝒯',k);
  const groupName = () => `<i>G</i>(${closed ? tableName() : '𝒮'})`;
  const generator = x => `<i class="${closed?'over':''}">${x}</i>`;
  const wordText = word => Array.isArray(word) ? word.join(' · ') : word;
  // Compress runs inside the primitive block, then show its degree.
  // Preserve the chosen starting step, even if the first and last agree.
  function drawWord({unit, degree}) {
    let block='';
    for(let i=0;i<unit.length;) {
      let j=i+1;
      while(j<unit.length && unit[j]===unit[i]) j++;
      if(i && /^\d+$/.test(unit[i-1]) && /^\d+$/.test(unit[i])) block+=' · ';
      block+=pow(unit[i],j-i);
      i=j;
    }
    return pow(degree>1 && unit.length>1 ? '('+block+')' : block,degree);
  }
  const summary = OrbitSummary.mount({ drawWord, wordText, download, num, openScroll(id) {
    closed=false;
    setOrbit(id);
    $('table-port').focus({preventScroll:true});
  }});
  $('all-orbits').onclick=()=>summary.open(graph,catalogue,index);
  const list = items => `<dl>${items.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const rotate = (str, m) => str.slice(m%str.length).concat(str.slice(0,m%str.length));
  const perm = cycles => cycles.map(c=>'('+c.join(' ')+')').join(' ');
  const showingScale = () => $('show-scale').checked;
  const stepCounts = () => closed ? k : showingScale()
    ? Math.max(periods,scaleWindow(scroll,scaleStart).periods) : periods;
  const orbitOf = str => {
    const max = graph.orbit(str).reduce((m,x) => m>x?m:x);
    return catalogue.findIndex(o => o.rep === max);
  };

  for (let n=3; n<=29; n++) $('vertices').add(new Option(n,n));

  function changeGraph(n, distance, start, shared) {
    if (graph) lastStarts.set(graph.n+'-'+graph.distance,scroll.rows[0]);
    const max=Math.floor(n/2);
    const d=Math.min(distance,max);
    graph = cycle(n,d);
    catalogue = graph.catalogue();
    $('vertices').value = n;
    $('distance').replaceChildren(...Array.from({length:max},(_,i)=>new Option(i+1,i+1)));
    $('distance').value=d;
    $('distance').disabled=max===1;
    $('description').textContent=d===1 ? 'Explore the orbits of independent sets under toggling on a cycle.' :
      `At least ${d} zeros must separate consecutive 1s around the cycle.`;
    $('step-key').innerHTML=`<b>E</b> East by <i>d</i> + 1 = ${d+1} <b>D</b> One down, one right<br>`+
      (d===1 ? '<b>S</b> Two down, one left <b>L</b> Two down, two left' :
        d===2 ? '<b>S, M, L</b> Two down and 2, 3 or 4 left, respectively.' :
        `<b>Co-steps</b> Two down. Each number gives the left shift from ${d} to ${2*d}.`);
    start ??= lastStarts.get(n+'-'+d);
    if(!start && n===13 && d===2) start=photo;
    if(!start && scroll && graph.isIndependent(scroll.rows[0])) start=scroll.rows[0];
    setOrbit(start ? orbitOf(start) : 0, start, shared);
    if(distance>max) notify(`The largest distance on a cycle of ${n} vertices is ${max}.`);
  }

  function setOrbit(id, start, shared) {
    showExample();
    closeMenus();
    index = id;
    scroll = analyze(graph.orbit(start || catalogue[index].rep),graph.distance);
    scaleStart = shared?.scaleStart ?? scroll.origin;
    selected = shared?.selected ?? (showingScale() ? Math.floor(scaleStart/scroll.n) : 0);
    trace = shared?.trace ?? null;
    $('current').textContent = catalogue[index].rep;
    $('current').style.setProperty('--bits',scroll.n);
    $('rank').textContent = `${num(index+1)} of ${num(catalogue.length)}`;
    $('orbit-prev').disabled = index===0;
    $('orbit-next').disabled = index===catalogue.length-1;
    $('orbit').title = `Representative ${catalogue[index].rep}. First row ${scroll.rows[0]}`;
    render(true);
    if(shared) {
      const entry=trace ?? shared.scaleStart;
      plot.reveal(selected,entry===null ? undefined : entry%scroll.n);
    }
  }

  function pick(row, col) {
    selected = row;
    const i = row*scroll.n + col;
    if (showingScale() && col>=0 && col<scroll.n) return positionScale(i);
    if ((highlight !== 'none' || view.fibers) && col >= 0 && col < scroll.n && scroll.live(i)) {
      trace = trace === i ? null : i;
    } else trace = null;
    render();
  }

  function positionScale(i) {
    scaleStart = closed ? mod(i, k*scroll.tape.length) : Math.max(0,i);
    selected = Math.floor(scaleStart/scroll.n);
    trace = null;
    render();
    plot.reveal(selected,scaleStart%scroll.n);
  }

  function scaleControls() {
    const { window:w, q, fibers } = view;
    const s=scroll, counts=q||s;
    $('scale-size').textContent=`σ = ${s.scale}`;
    $('fiber-count').textContent=fibers ? `(${counts.alpha*counts.beta})` : '';
    $('scale-tools').hidden=$('scale-details').hidden=!w;
    if (!w) return;
    $('scale-prev').disabled=!closed && w.start===0;
    $('scale-next').disabled=!closed && w.start>=1000*s.tape.length-1;
    $('scale-reset').disabled=w.start===s.origin;
    const length=view.rows*s.n;
    const last=closed ? mod(w.stop-1,length)+1 : w.stop;
    const wraps=closed && w.stop>length;
    $('scale-range').textContent=`${num(w.start+1)}${wraps?' ↻ ':' – '}${num(last)}`;
    const laps=w.turns ? `${w.turns} full lap${w.turns===1?'':'s'} + ${w.remainder} ${w.remainder===1?'entry':'entries'}` :
      `${s.scale} entries · ${s.alpha*s.beta} live`;
    const from=num(w.start+1), to=num(w.endpoint+1);
    const expr = s.live(w.start)
      ? `${pow(generator('s'),s.beta)}(${from}) = ${pow(generator('c'),s.alpha)}(${from}) = ${to}`
      : `${sub('<i>X</i>',from)} = ${sub('<i>X</i>',to)} = 0`;
    $('scale-details').innerHTML=`<span>${laps}</span>${math(expr)}`;
  }

  function move(delta) {
    selected=mod(selected+delta,view.rows);
    trace=null;
    render();
    plot.reveal(selected);
  }

  function drawCycle() {
    const {n,rows,period,distance:d} = scroll;
    const bits=rows[selected%period];
    const nodes=[], points=[], chords=[], active=[];
    const radius=n>18 ? 118 : 101;
    const r=Math.min(12.4, .59*radius*Math.sin(Math.PI/n));
    const extent=radius+r+3;
    const xy=(j,R)=>[R*Math.sin(2*Math.PI*j/n),-R*Math.cos(2*Math.PI*j/n)];
    for(let j=0; j<n; j++) {
      const [x,y]=xy(j,radius);
      const live=bits[j]==='1';
      points.push(x+','+y);
      if(live) active.push(j+1);
      nodes.push(`<g transform="translate(${x} ${y})" class="${live?'occupied':'vacant'}">
        <circle r="${r}"/><text y="0.3" font-size="${Math.min(12.6,r*1.1)}" text-anchor="middle" dominant-baseline="central">${j+1}</text></g>`);
    }
    // On large cycles a short straight chord runs beneath the intervening
    // vertex. Bow it toward the center to leave the edge visible.
    for(const {a,b,gap} of graph.edges) {
      if(gap===1) continue;
      const mid=radius*Math.cos(Math.PI*gap/n);
      const bow=Math.max(0,mid-(radius-r-8-3*(gap-2)));
      const segment=bow ? `Q${xy(a+gap/2,mid-2*bow)} ${points[b]}` : 'L'+points[b];
      chords.push(`<path data-gap="${gap}" d="M${points[a]}${segment}"/>`);
    }
    $('graph-type').textContent=d===1?'Cycle graph':'Cycle power';
    $('cycle-name').innerHTML=pow(sub('<i>C</i>',n),d);
    $('selected').innerHTML=rowName(selected);
    $('active-set').textContent=active.length ? '{'+active.join(', ')+'}' : '∅';
    $('selected-bits').textContent=bits;
    $('graph').setAttribute('viewBox',`${-extent} ${-extent} ${extent*2} ${extent*2}`);
    $('graph').setAttribute('aria-label',`Cycle on ${n} vertices with edges through distance ${d}. Row ${selected}. Occupied vertices ${active.join(', ')||'none'}.`);
    $('graph').innerHTML=`<g class="chords" stroke-opacity="${Math.min(.85,2/d+.14)}">${chords.join('')}</g><polygon points="${points.join(' ')}"/>${nodes.join('')}`;
    $('edge-key').hidden=d===1;
    $('added-edges').textContent=d===2?'Distance 2':`Distances 2–${d}`;
    $('graph').classList.toggle('large',n>=19);
  }

  function properties() {
    const s = scroll, q = view.q;
    $('info-title').textContent=closed?'Table properties':'Scroll properties';
    const stats = [
      [define('period','Scroll period '+math('<i>T</i>(𝒮)')),s.period],
      [define('tapePeriod','Ticker tape period '+math('<i>T</i>(𝒳)')),s.tapePeriod],
      [define('sumPeriod','Sum vector period'),s.sumPeriod],
      [define('scale','Scroll scale '+math('σ'),`lcm(${s.p}, ${s.q}) = ${s.scale}`),s.scale],
      [define('columnScale','Column scale',`${s.scale} mod ${s.n} = ${s.scale%s.n}`),s.scale%s.n]
    ];
    if(closed) stats.push([define('table','Rows in '+math(tableName()),`${k} × ${s.period} = ${view.rows}`),num(view.rows)],
      [define('live','Live entries '+math('η')),num(q.count)]);
    $('stats').innerHTML=list(stats);
    const factors = closed ? q.factors.map(z).join(' × ') : 'ℤ'+(s.torsion>1?' × '+z(s.torsion):'');
    const u=generator('s'), v=generator('c');
    const rel=pow(u,s.beta)+' = '+pow(v,s.alpha);
    const term=(g,i)=>i ? pow(g,i) : '';
    const extra=closed?', '+term(u,q.relation[0])+term(v,q.relation[1])+' = 1':'';
    $('group').innerHTML=`<h3>${closed?define('ouroGroup','Ouroboros group'):define('snakeGroup','Snake group')}</h3>
      <div class="formula">${groupName()} ≅ ${factors}</div>
      <div class="presentation formula">⟨${u}, ${v} ∣ ${u}${v} = ${v}${u}, ${rel}${extra}⟩</div>`;

    const anchor=s.at(trace ?? view.window?.start ?? s.origin) || {a:0,b:0};
    const props=q || s;
    const words=[primitive(rotate(props.slither.word,anchor.b)), primitive(rotate(props.coSlither.word,anchor.a))];
    for(const co of [false,true]) {
      const count = co ? props.beta : props.alpha;
      const name = co ? $('label-c').textContent : $('label-s').textContent;
      const sym = co?'β':'α';
      const quotientLabel=`${groupName()} / ⟨${co?v:u}⟩ ≅ ${z(count)}`;
      const word=words[Number(co)];
      const family=q ? (co?'coOuro':'ouro') : (co?'beta':'alpha');
      const steps=q ? (co?'finiteCoSlither':'finiteSlither') : (co?'coSlither':'slither');
      const items=[
        [define(family,'Count '+math(closed?sub(`<span class="over">${sym}</span>`,k):sym)),count],
        [define(steps,co?'Co-slither':'Slither',wordText(word.word)),`<span class="word formula" title="${wordText(word.word)}">${drawWord(word)}</span>`]
      ];
      if(q) {
        const degree=co?q.coDegree:q.degree, length=co?q.coLength:q.length;
        items.push([define(co?'coOuroDegree':'ouroDegree',co?'Co-ouroboros degree':'Ouroboros degree',
          `${co?s.beta:s.alpha} ÷ ${count} = ${degree}`),degree],
          [define('length','Cycle length',`${q.count} ÷ ${count} = ${length}`),num(length)]);
      } else {
        const pathScale=co?s.q:s.p;
        items.push([define(co?'coDegree':'degree',co?'Co-degree':'Degree',
          `Block ${wordText(word.unit)}  ·  ${word.word.length} ÷ ${word.unit.length} = ${word.degree}`),word.degree],
          [define(co?'q':'p',co?'Co-snake scale '+math('<i>q</i>'):'Snake scale '+math('<i>p</i>'),
            `${s.scale} ÷ ${word.degree} = ${pathScale}`),pathScale]);
      }
      const motif=co?'M3 4L14 14L25 4L36 14':'M3 14L14 4L25 4L36 14';
      const points=co?[4,14,4,14]:[14,4,4,14];
      const mark=`<svg class="motif" viewBox="0 0 39 18" aria-hidden="true"><path d="${motif}"/>${points.map((y,i)=>`<circle cx="${3+i*11}" cy="${y}" r="2.75"/>`).join('')}</svg>`;
      $(co?'cosnakes':'snakes').innerHTML=`<h2>${mark}${define(family,name)}</h2>${list(items)}
        <div class="quotient">${define('quotient','Cyclic quotient group')}${math(quotientLabel)}</div>`;
    }
    $('merge').hidden=!closed;
    if (q) {
      $('merge').innerHTML=`<div class="card-head"><h2>${define('closing','Closing the scroll')}</h2>
        <button id="preserve" ${k===s.preserving?'disabled':''}>Smallest color-preserving table · <i>k</i> = ${s.preserving}</button></div>
        <p>${q.preserving ? 'This table preserves every path color.' : 'Some paths merge as the bottom wraps to the top.'}</p>
        ${list([[define('swallow','Swallow'),math(perm(q.swallow))],[define('coSwallow','Co-swallow'),math(perm(q.coSwallow))]])}`;
      $('preserve').onclick=()=>setAmount(s.preserving);
    }
  }

  function render(reset=false) {
    Definitions.hide();
    const q=closed ? quotient(scroll,k) : null;
    if (q) scaleStart%=q.rows*scroll.n;
    const rows=scroll.period*stepCounts();
    if (selected>=rows) selected%=scroll.period;
    if (trace!==null && trace>=rows*scroll.n) trace=null;
    view={ scroll, q, rows, selected, trace, zoom, highlight, ribbons:$('ribbons').checked, sums:q?q.sums:scroll.sums,
      window:showingScale()?scaleWindow(scroll,scaleStart,q):null, fibers:$('show-fibers').checked };
    scaleControls();
    $('open-scroll').setAttribute('aria-pressed',!closed);
    $('closed-table').setAttribute('aria-pressed',closed);
    $('amount-label').innerHTML=closed?'Frequency <i>k</i>':'Periods';
    $('amount-label').dataset.def=closed?'table':'period';
    // A start near the end of the longest scroll can need extra periods.
    $('amount').max=Math.max(1000,stepCounts());
    $('amount').value=stepCounts();
    $('fewer').disabled=stepCounts()<=(view.window && !closed ? Math.ceil((scroll.scale+1)/scroll.tape.length) : 1);
    $('more').disabled=stepCounts()>=+$('amount').max;
    $('normal').textContent=zoom+'%';
    $('smaller').disabled=zoom<=60;
    $('bigger').disabled=zoom>=180;
    $('label-s').textContent=closed?'Ouroboroi':'Snakes';
    $('label-c').textContent=closed?'Co-ouroboroi':'Co-snakes';
    $('start').disabled=selected%scroll.period===0;
    $('ribbon-switch').hidden=highlight==='none'||highlight==='both';
    $('clear-path').hidden=trace===null;
    const f = trace===null ? null : scroll.at(trace);
    if(view.window) {
      $('instructions').textContent='Click any digit to move the scale. The dashed circle is excluded.';
    } else if(f) {
      const names=[];
      if(view.fibers || highlight!=='c') names.push((closed?'Ouroboros ':'Snake ')+(1+f.a%(q||scroll).alpha));
      if(view.fibers || highlight!=='s') names.push((closed?'Co-ouroboros ':'Co-snake ')+(1+f.b%(q||scroll).beta));
      $('instructions').textContent=`(${Math.floor(trace/scroll.n)}, ${trace%scroll.n+1}) · ${names.join(' · ')}`;
    } else {
      $('instructions').textContent=view.fibers?'Select a 1 to isolate its fiber.':highlight==='none'?'Select a row to see its independent set on the cycle.':'Select a 1 to trace its path'+(highlight==='both'?'s.':'.');
    }
    if(highlight==='both') view.ribbons=true;
    drawCycle();
    properties();
    plot.render(view,reset);
  }

  function setAmount(val) {
    if(!Number.isInteger(val) || val<1 || val>+$('amount').max) {
      $('amount').value=stepCounts();
      notify('Choose a whole number from 1 to 1,000.');
      return;
    }
    if(closed) k=val;
    else {
      periods=val;
      if(showingScale() && stepCounts()>val) {
        scaleStart=Math.max(0,val*scroll.tape.length-scroll.scale-1);
        if(stepCounts()>val) notify('Showing enough periods for the full scale and its endpoint.');
        selected=Math.floor(scaleStart/scroll.n);
      }
    }
    render();
    plot.reveal(selected);
  }

  function setMode(finite) {
    if(closed===finite) return;
    closed=finite;
    render();
    plot.reveal(selected);
  }

  function reset() {
    closed=false;
    zoom=100;
    k=periods=1;
    highlight='none';
    document.querySelector('[value=none]').checked=true;
    $('show-scale').checked=$('show-fibers').checked=false;
    $('ribbons').checked=true;
    changeGraph(11,1,example);
  }

  $('vertices').onchange=()=>changeGraph(+$('vertices').value,graph.distance);
  $('distance').onchange=()=>changeGraph(graph.n,+$('distance').value);
  $('photo-example').onclick=()=>{
    $('guide').close();
    closed=false;
    periods=1;
    zoom=100;
    highlight='both';
    document.querySelector('[value=both]').checked=true;
    $('show-scale').checked=$('show-fibers').checked=false;
    changeGraph(13,2,photo);
    showExample('45-row distance-2 example','Follow the highlighted paths. How many rows pass before the starting row repeats?');
    window.scrollTo(0,0);
  };
  $('orbit-next').onclick=()=>setOrbit(index+1);
  $('orbit-prev').onclick=()=>setOrbit(index-1);
  $('open-scroll').onclick=()=>setMode(false);
  $('closed-table').onclick=()=>setMode(true);
  $('amount').onchange=()=>setAmount($('amount').valueAsNumber);
  $('amount').onkeydown=e=>{ if(e.key==='Enter') $('amount').blur(); };
  $('fewer').onclick=()=>setAmount(stepCounts()-1);
  $('more').onclick=()=>setAmount(stepCounts()+1);
  $('reset-fig').onclick=reset;
  $('row-prev').onclick=()=>move(-1);
  $('row-next').onclick=()=>move(1);
  $('start').onclick=()=>setOrbit(index,scroll.rows[selected%scroll.period]);
  $('clear-path').onclick=()=>{ trace=null;render(); };
  document.querySelectorAll('[name=highlight]').forEach(el=>el.onchange=()=>{
    highlight=el.value;
    trace=null;
    render();
  });
  $('ribbons').onchange=()=>render();
  $('show-fibers').onchange=()=>{ trace=null;render(); };
  $('show-scale').onchange=()=>{
    if(showingScale()) positionScale(scroll.origin);
    else { render(); plot.reveal(selected); }
  };
  $('scale-prev').onclick=()=>positionScale(scaleStart-1);
  $('scale-next').onclick=()=>positionScale(scaleStart+1);
  $('scale-reset').onclick=()=>positionScale(scroll.origin);
  $('smaller').onclick=()=>{ zoom-=10;render(); };
  $('normal').onclick=()=>{ zoom=100;render(); };
  $('bigger').onclick=()=>{ zoom+=10;render(); };
  $('table-port').onkeydown=e=>{
    if(showingScale() && (e.key==='ArrowLeft'||e.key==='ArrowRight')) {
      e.preventDefault();
      $(e.key==='ArrowLeft'?'scale-prev':'scale-next').click();
      return;
    }
    if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)) {
      e.preventDefault();
      move(e.key==='Home'?-selected:e.key==='End'?view.rows-1-selected:e.key==='ArrowUp'?-1:1);
    }
  };
  function expand(on) {
    document.body.classList.toggle('expanded',on);
    $('focus').setAttribute('aria-pressed',on);
    $('focus').title=on?'Restore layout':'Expand table';
    $('focus').setAttribute('aria-label',$('focus').title);
    $('focus').innerHTML=icon(on?'shrink':'expand');
    plot.render(view);
    plot.reveal(selected);
  }
  $('focus').onclick=()=>expand(!document.body.classList.contains('expanded'));
  $('help').onclick=()=>$('guide').showModal();
  $('close-guide').onclick=()=>$('guide').close();

  // Filter by any substring of the representative. A full independent set
  // can also find its orbit, even when it is not the representative.
  let matches=[], cursor=0, rendered=0;
  function closeMenus() {
    $('picker').hidden=$('exports').hidden=true;
    $('orbit').setAttribute('aria-expanded',false);
    $('save-btn').setAttribute('aria-expanded',false);
  }
  function moreOptions() {
    const slice=matches.slice(rendered,rendered+100);
    const html=slice.map(({id,start},offset)=>{
      const {rep,size}=catalogue[id];
      const i=offset+rendered;
      return `<div id="option-${i}" data-index="${i}" role="option" aria-selected="${id===index}">
        <span>${start||rep}</span><small>${size} rows</small></div>`;
    }).join('');
    rendered+=slice.length;
    $('options').insertAdjacentHTML('beforeend',html);
  }
  function pointOption(pos) {
    $('options').querySelector('.cursor')?.classList.remove('cursor');
    if(!matches.length) {
      $('search').removeAttribute('aria-activedescendant');
      return;
    }
    cursor=Math.min(matches.length-1,Math.max(0,pos));
    while(rendered<=cursor) moreOptions();
    const item=$('option-'+cursor);
    item.classList.add('cursor');
    $('search').setAttribute('aria-activedescendant',item.id);
    const list=$('options');
    if(item.offsetTop<list.scrollTop) list.scrollTop=item.offsetTop;
    if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=item.offsetTop+item.offsetHeight-list.clientHeight;
  }
  function filter() {
    const term=$('search').value.trim().replace(/[\[\](),\s]/g,'');
    let message='';
    if(graph.isIndependent(term)) {
      const id=orbitOf(term);
      matches=[{id,start:term}];
      message=`Orbit ${num(id+1)} · Open with this first row`;
    } else {
      matches=[];
      catalogue.forEach(({rep},id)=>{ if(rep.includes(term)) matches.push({id}); });
      message=matches.length ? `${num(matches.length)} orbit${matches.length===1?'':'s'} · ${scroll.n} vertices` :
        term.length===scroll.n ? `Separate 1s by at least ${graph.distance} zero${graph.distance===1?'':'s'}, including across the ends.` : `No matches. Paste a valid ${scroll.n}-digit set.`;
    }
    $('feedback').textContent=message;
    $('options').replaceChildren();
    rendered=0;
    moreOptions();
    pointOption(term?0:index);
  }
  function choose(i) {
    if(!matches[i]) return;
    const {id,start}=matches[i];
    setOrbit(id,start);
    $('orbit').focus();
  }
  $('orbit').onclick=()=>{
    const open=$('picker').hidden;
    closeMenus();
    if(!open) return;
    $('picker').hidden=false;
    $('orbit').setAttribute('aria-expanded',true);
    $('search').value='';
    filter();
    $('search').focus();
  };
  $('search').oninput=filter;
  $('search').onkeydown=e=>{
    if(e.key==='ArrowUp'||e.key==='ArrowDown') {
      e.preventDefault();
      pointOption(cursor+(e.key==='ArrowUp'?-1:1));
    } else if(e.key==='Enter') {
      e.preventDefault();
      choose(cursor);
    }
  };
  $('options').onscroll=()=>{
    const el=$('options');
    if (rendered<matches.length && el.scrollTop+el.clientHeight>=el.scrollHeight-60) moreOptions();
  };
  $('options').onclick=e=>{
    const option=e.target.closest('[data-index]');
    if(option) choose(+option.dataset.index);
  };
  $('save-btn').onclick=()=>{
    const open=$('exports').hidden;
    closeMenus();
    $('exports').hidden=!open;
    $('save-btn').setAttribute('aria-expanded',open);
  };
  document.addEventListener('pointerdown',e=>{ if(!e.target.closest('.anchor')) closeMenus(); });
  document.addEventListener('focusin',e=>{ if(!e.target.closest('.anchor')) closeMenus(); });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||document.querySelector('dialog[open]')) return;
    if(!$('picker').hidden) { closeMenus(); $('orbit').focus(); }
    else if(!$('exports').hidden) { closeMenus(); $('save-btn').focus(); }
    else if(document.body.classList.contains('expanded')) expand(false);
    else if(trace!==null) { trace=null; render(); }
  });

  let noticeTimer;
  function notify(text) {
    $('notice').textContent=text;
    $('notice').hidden=false;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>$('notice').hidden=true,3600);
  }
  function download(content,format,mime,filename) {
    closeMenus();
    const el=document.createElement('a');
    el.href=URL.createObjectURL(new Blob([content],{type:mime}));
    el.download=filename || `C${scroll.n}-d${scroll.distance}-${scroll.rows[0]}-${closed?'table':'scroll'}-${stepCounts()}.${format}`;
    el.click();
    setTimeout(()=>URL.revokeObjectURL(el.href),30000);
  }
  $('svg-download').onclick=()=>{
    if(view.rows>3000) {
      closeMenus();
      return notify('For SVG, reduce the table to 3,000 rows or fewer. CSV and JSON are available for larger tables.');
    }
    download(ScrollPlot.graphic(view),'svg','image/svg+xml');
  };
  $('csv-download').onclick=()=>{
    const data=['row,'+Array.from({length:scroll.n},(_,i)=>'v'+(i+1)).join(',')];
    const rows=scroll.rows.map(row=>row.split('').join(','));
    for(let i=0;i<view.rows;i++) data.push(i+','+rows[i%scroll.period]);
    download(data.join('\r\n')+'\r\n','csv','text/csv');
  };
  $('data-download').onclick=()=>{
    const {tape,...data}=scroll;
    const result={representative:catalogue[index].rep,periodsShown:stepCounts(),scroll:data,table:view.q};
    if(view.window) {
      const {start,stop,endpoint,turns,remainder}=view.window;
      result.scaleWindow={start,stop,endpoint,turns,remainder};
    }
    download(JSON.stringify(result,null,2),'json','application/json');
  };
  $('copy-link').onclick=async()=>{
    const url=ScrollShare.link({
      start:scroll.rows[0],distance:scroll.distance,closed,periods,k,highlight,zoom,selected,trace,
      ribbons:$('ribbons').checked,fibers:view.fibers,scaleStart:view.window?.start ?? null
    });
    try {
      await navigator.clipboard.writeText(url);
      notify('Link copied');
    } catch {
      $('share-url').value=url;
      $('manual-copy').showModal();
      $('share-url').focus();
      $('share-url').select();
    }
  };
  $('share-url').onclick=()=>$('share-url').select();
  $('close-copy').onclick=()=>$('manual-copy').close();

  function loadLink() {
    if(!location.hash) return reset();
    const state=ScrollShare.read(location.hash,SnakeMath);
    if(!state) {
      reset();
      notify('Unable to open this link. Showing Figure 2.');
      return;
    }
    ({closed,periods,k,zoom,highlight}=state);
    document.querySelector(`[name=highlight][value="${highlight}"]`).checked=true;
    $('show-scale').checked=state.scaleStart!==null;
    $('show-fibers').checked=state.fibers;
    $('ribbons').checked=state.ribbons;
    changeGraph(state.start.length,state.distance,state.start,state);
  }
  window.addEventListener('hashchange',()=>{
    document.querySelector('dialog[open]')?.close();
    loadLink();
  });
  loadLink();
})();
