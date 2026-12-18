const OrbitSummary = (() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const pageSize = 100;
  const columns = [
    ['id','#','Orbit'], ['rep','Representative'], ['period','Period'],
    ['alpha','Snakes','Snakes alpha','α'], ['beta','Co-snakes','Co-snakes beta','β'],
    ['slither','Slither'], ['coSlither','Co-slither'],
    ['degree','Degree'], ['coDegree','Co-degree'],
    ['p','Snake scale','Snake scale p','p'], ['q','Co-snake scale','Co-snake scale q','q'],
    ['scale','Scroll scale','Scroll scale sigma','σ']
  ];

  // Numeric step labels can be multi-digit. Compare expanded words one
  // step at a time so exponents and display punctuation never affect order.
  function compare(a,b) {
    if (typeof a !== 'object') return a===b ? 0 : a<b ? -1 : 1;
    const x=a.word, y=b.word;
    if (typeof x==='string') return compare(x,y);
    for(let i=0;i<Math.min(x.length,y.length);i++) {
      if(x[i]!==y[i]) return (Number(x[i])-Number(y[i])) || compare(x[i],y[i]);
    }
    return x.length-y.length;
  }

  function mount({drawWord, wordText, download, num, openScroll}) {
    const dialog=$('summary'), head=$('summary-head'), body=$('summary-rows'), port=$('summary-port');
    let graph, current, rows, page, key, direction, timer;
    head.innerHTML=columns.map(([field,label,full,symbol])=>
      `<th scope="col"><div class="with-help">
        <button data-key="${field}" ${field==='id' ? '' : 'data-preview="'+field+'"'} aria-label="Sort by ${full || label}"><span>${label}${symbol?' <i class="formula">'+symbol+'</i>':''}</span><span aria-hidden="true" class="sort-arrow"></span></button>
        ${field==='id' ? '' : Definitions.info(field)}
      </div></th>`
    ).join('');

    function markCurrent() {
      body.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const match=body.querySelector(`[data-id="${current}"]`);
      match?.setAttribute('aria-current','true');
      return match;
    }

    function showPage(number) {
      page=number;
      const start=page*pageSize;
      const wordCell=w=>`<td class="formula" title="${wordText(w.word)}">${drawWord(w)}</td>`;
      body.innerHTML=rows.slice(start,start+pageSize).map(r=>
        `<tr data-id="${r.id}">
          <td>${num(r.id+1)}</td>
          <th scope="row"><button aria-label="Open scroll for ${r.rep}">${r.rep}</button></th>
          <td>${r.period}</td><td>${r.alpha}</td><td>${r.beta}</td>
          ${wordCell(r.slither)}${wordCell(r.coSlither)}
          <td>${r.degree}</td><td>${r.coDegree}</td>
          <td>${r.p}</td><td>${r.q}</td><td>${r.scale}</td>
        </tr>`
      ).join('');
      markCurrent();
      $('summary-page').selectedIndex=page;
      $('summary-prev').disabled=page===0;
      $('summary-next').disabled=start+pageSize>=rows.length;
      port.scrollTop=0;
    }

    function locate() {
      const target=Math.floor(rows.findIndex(r=>r.id===current)/pageSize);
      if(target!==page) showPage(target);
      const tr=markCurrent();
      const top=tr.getBoundingClientRect().top-port.getBoundingClientRect().top;
      if(top<head.offsetHeight || top+tr.offsetHeight>port.clientHeight)
        port.scrollTop+=top-(port.clientHeight+head.offsetHeight-tr.offsetHeight)/2;
    }

    function sort(field) {
      direction=key===field ? -direction : field==='rep' ? -1 : 1;
      key=field;
      rows.sort((a,b)=>direction*compare(a[key],b[key]) || a.id-b.id);
      head.querySelector('[aria-sort]')?.removeAttribute('aria-sort');
      head.querySelector(`[data-key="${key}"]`).closest('th').setAttribute('aria-sort',direction===1?'ascending':'descending');
      showPage(0);
    }

    function busy(on) {
      $('summary-loading').hidden=!on;
      port.hidden=$('locate-orbit').hidden=on;
      $('summary-csv').disabled=on;
      $('summary-pages').hidden=on || rows.length<=pageSize;
    }

    function open(g,catalogue,index) {
      current=index;
      $('locate-orbit').textContent='Current orbit · '+num(index+1);
      if(graph===g && rows.length===catalogue.length) {
        dialog.showModal();
        locate();
        return;
      }
      graph=g;
      rows=[];
      key=null;
      const count=catalogue.length, pages=Math.ceil(count/pageSize);
      $('summary-params').innerHTML=`<i>n</i> = ${g.n} ,  <i>d</i> = ${g.distance}`;
      $('summary-count').textContent=`${num(count)} orbit${count===1?'':'s'} · ${num(catalogue.reduce((sum,o)=>sum+o.size,0))} independent sets`;
      $('summary-page').replaceChildren(...Array.from({length:pages},(_,i)=>new Option(i+1)));
      $('summary-total').textContent='of '+pages;
      busy(true);
      dialog.showModal();
      // Large catalogues are computed on demand. Yield between batches
      // so that Escape and the close button stay responsive.
      function batch() {
        if(!dialog.open || g!==graph) return;
        const until=performance.now()+14;
        do {
          const id=rows.length;
          rows.push(SnakeMath.summarize(g,catalogue[id].rep,id));
        } while(rows.length<count && performance.now()<until);
        if(rows.length<count) {
          timer=setTimeout(batch,0);
          return;
        }
        busy(false);
        sort('rep');
        port.scrollLeft=0;
        locate();
      }
      batch();
    }

    head.onclick=e=>{
      const button=e.target.closest('[data-key]');
      if(button) sort(button.dataset.key);
    };
    body.onclick=e=>{
      const tr=e.target.closest('tr');
      if(!tr) return;
      dialog.close();
      openScroll(Number(tr.dataset.id));
    };
    $('locate-orbit').onclick=locate;
    $('summary-page').onchange=e=>showPage(e.target.selectedIndex);
    $('summary-prev').onclick=()=>showPage(page-1);
    $('summary-next').onclick=()=>showPage(page+1);
    $('close-summary').onclick=()=>dialog.close();
    dialog.onclose=()=>clearTimeout(timer);
    $('summary-csv').onclick=()=>{
      const lines=[['n','d',...columns.map(([,label,full])=>full || label)].join(',')];
      for(const r of rows) {
        const values=columns.map(([field])=>{
          const v=r[field];
          if(field==='id') return v+1;
          if(typeof v==='object') return Array.isArray(v.word) ? v.word.join(' ') : v.word;
          return v;
        });
        lines.push([graph.n,graph.distance,...values].join(','));
      }
      download(lines.join('\r\n')+'\r\n','csv','text/csv',`C${graph.n}-d${graph.distance}-orbits.csv`);
    };
    return {open};
  }
  return {mount};
})();
