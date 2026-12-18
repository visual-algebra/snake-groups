/* SVG tiles keep the same geometry for the screen, print and vector export. */
(function (root) {
  'use strict';
  const { mod } = SnakeMath;
  const colors = [
    ['#d1322a','#115ab7','#00886d','#9a38a0','#c47105','#277c92','#6453d1','#c13f7d','#66841b','#7c5144'],
    ['#b32470','#008358','#c37000','#8139be','#d13924','#3057c8','#007f92','#638212','#b54e1d','#455293',
      '#877112','#c42568','#467459','#9e4c35','#245687','#9973bf','#588817','#bd4356','#426986']
  ];
  function color(family, id) {
    return colors[family][id % colors[family].length];
  }
  const fiberInks = ['#b51e46','#065bbf','#007a49','#9941ba','#bd5704','#007988',
    '#5142ae','#ad287e','#5c7708','#80462e','#293d71','#ad361b'];
  function fiberInk(id) {
    if(id<fiberInks.length) return fiberInks[id];
    return `hsl(${(id*137.508)%360},${62+id%4*8}%,${28+id%5*4}%)`;
  }
  const familyFont = "Georgia, 'Times New Roman', serif";
  const digitFont = "'Avenir Next', 'Segoe UI', Arial, sans-serif";
  function layout(view, available, zoom) {
    const { scroll:s, rows, sums } = view;
    const size = zoom / 100;
    const left = 44 + 9 * String(rows-1).length;
    const minimum = Math.max(21, 7 + String(Math.max(...sums)).length * 10);
    const dx = Math.max(minimum, Math.min(68, Math.floor((available - left - 6) / s.n))) * size;
    const dy = Math.round((dx/size < 37 ? 34 : 43)*size);
    const margin = left * size, right = margin + dx*s.n;
    return { dx, dy, margin, right, size, width:right + size*6, height:dy*rows,
      top:Math.round(44*size), bottom:Math.round(47*size) };
  }

  function box(width, height, content, cls='') {
    return `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${familyFont}" text-anchor="middle">${content}</svg>`;
  }

  function band(view, l, header) {
    const {width,margin,right,dx,size,top,bottom} = l;
    const h = header ? top : bottom;
    const y = header ? h - 1 : 1;
    const base = (header ? 0.59 : 0.61) * h;
    const font = header ? Math.min(19,dx/size*.64) : Math.min(17,dx/size*.66);
    let str = `<rect width="100%" height="${h}" fill="white"/>
      <path d="M${6*size} ${y} H${right}" stroke="#acbab2" stroke-width="1"/>
      <text x="${margin-21*size}" y="${base}" fill="#214939" font-size="${20*size}" font-style="${header?'italic':'normal'}">${header?'x':'Σ'}</text>`;
    str += `<g fill="#344d42" font-size="${font*size}">`;
    for (let j=0; j<view.scroll.n; j++) {
      const x = margin + dx*(j+.5);
      if (header) {
        str += `<text x="${x}" y="${base}"><tspan font-style="italic">v</tspan><tspan dy="${4*size}" font-size="${.68*font*size}">${j+1}</tspan></text>`;
      } else {
        str += `<text x="${x}" y="${base}" font-family="${digitFont}" font-weight="500">${view.sums[j]}</text>`;
      }
    }
    return str + '</g>';
  }

  // Draw only the outside edges of the union of the included cells. Check
  // neighbors across tile boundaries, but never join the two sides of a row.
  function outline(view, l, first, end) {
    const { window:w, rows, scroll:{n} } = view;
    if (!w) return '';
    const {dx,dy,margin,size} = l;
    const included = i => i>=0 && i<rows*n && w.inRemainder(i);
    let edges='', shade='', rings='';
    const stroke=2*size;
    for(let row=first;row<end;row++) {
      const y=(row-first)*dy;
      const y0=y+(row===0?stroke/2:0), y1=y+dy-(row===rows-1?stroke/2:0);
      for(let j=0;j<n;j++) {
        const i=row*n+j, x=margin+j*dx;
        if(included(i)) {
          if (j===0 || !included(i-1)) edges+=`M${x} ${y0}V${y1}`;
          if (j===n-1 || !included(i+1)) edges+=`M${x+dx} ${y0}V${y1}`;
          if (!included(i-n)) edges+=`M${x} ${y0}h${dx}`;
          if (!included(i+n)) edges+=`M${x} ${y1}h${dx}`;
        } else if (w.remainder) {
          shade+=`M${x} ${y}h${dx}v${dy}h-${dx}Z`;
          if (i===w.endpoint) {
            const r=Math.min(dx,dy)*.403;
            shade+=`M${x+dx/2-r} ${y+dy/2}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
          }
        }
        if(i===w.start || i===w.endpoint) {
          const dash=i===w.endpoint?` stroke-dasharray="${3*size} ${3*size}"`:'';
          rings+=`<circle cx="${x+dx/2}" cy="${y+dy/2}" r="${Math.min(dx,dy)*.403}"${dash}/>`;
        }
      }
    }
    return `<g pointer-events="none"><path fill="white" fill-rule="evenodd" fill-opacity="${w.turns ? .23 : .54}" d="${shade}"/>
      <g fill="none" stroke="#12513e" stroke-width="${stroke}" stroke-linecap="round">
        <path d="${edges}" stroke="white" stroke-width="${stroke*2}"/>
        <path d="${edges}"/>${rings}
      </g></g>`;
  }

  function body(view, l, first, end, exporting=false) {
    const { scroll:s, rows, highlight, ribbons, selected, trace, q } = view;
    const { n, at, live, period } = s;
    const { dx,dy,margin,right,size } = l;
    const both = highlight === 'both';
    const enabled = [both || highlight === 's', both || highlight === 'c'];
    const counts = [q?.alpha ?? s.alpha, q?.beta ?? s.beta];
    const cell = Math.min(dx,dy);
    const dim = trace !== null;
    const ids = i => {
      const f = at(i);
      return [f.a % counts[0], f.b % counts[1]];
    };
    const pinned = dim ? ids(trace) : [];
    const paths = counts.map(count => Array(count).fill(''));
    const font = Math.min(23*size,cell*.63);
    let lines = '', labels = '', digits = '', bands = '';
    const h = (end-first)*dy;
    // Edges are drawn in the universal scroll. At a side seam their
    // horizontal translates acquire a one-row offset in the other direction.
    for (let row=first-2; row<end+2; row++) {
      const y = (row-first+.5)*dy;
      const visible = row>=first && row<end;
      if (visible) {
        if (row && row%period === 0) {
          lines += `<path d="M${5*size} ${y-dy/2+.5} H${right}" stroke="#c1c9c5" stroke-width="1"/>`;
        }
        const active = !exporting && row === selected;
        const ink = active ? '#14614b' : '#52605b';
        labels += `<text x="${margin-9*size}" y="${y+6*size}" text-anchor="end" font-size="${19*size}" fill="${ink}" font-weight="${active?700:400}"><tspan font-style="italic">x</tspan><tspan dy="${-8*size}" font-size="${12*size}">(${row})</tspan></text>`;
        if (active) labels += `<rect x="${2*size}" y="${y-8*size}" width="${3*size}" height="${16*size}" rx="${1.5*size}" fill="${ink}"/>`;
      }
      for (let j=0; j<n; j++) {
        const i = row*n+j;
        const x = margin + (j+.5)*dx;
        const on = live(i);
        const classes = on && ids(i);
        if (on && ribbons && highlight !== 'none') {
          for (const f of [0,1]) {
            if (!enabled[f]) continue;
            const id = classes[f];
            const delta = (f===0 ? s.s(i) : s.c(i)) - i;
            const dr = f===0 ? (delta===s.distance+1 ? 0 : 1) : 2;
            const dc = delta - n*dr;
            const edge = (x0,y0) => `M${x0} ${y0}l${dc*dx} ${dr*dy}`;
            paths[f][id] += edge(x,y);
            if (j+dc>=n) paths[f][id] += edge(x-n*dx,y+dy);
            if (j+dc<0) paths[f][id] += edge(x+n*dx,y-dy);
          }
        }
        if (!visible) continue;
        let style='';
        if (on) {
          const match = !dim || (view.fibers ? classes.every((id,f)=>id===pinned[f])
            : enabled.some((yes, f) => yes && classes[f]===pinned[f]));
          const f = enabled[0] ? 0 : 1;
          const fiber = classes[0]*counts[1]+classes[1];
          const ink = view.fibers ? fiberInk(fiber) : (!both && enabled[f]) ? color(f,classes[f]) : '#101312';
          if (view.fibers && match) {
            const r=cell*.36;
            digits+=`<circle cx="${x}" cy="${y}" r="${r}" fill="white" fill-opacity=".88"/>
              <circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" fill-opacity=".14"/>`;
            style=` data-fiber="${classes[0]+1},${classes[1]+1}"`;
          }
          style += ` fill="${match?ink:'#aab3b0'}" font-weight="700"`;
          if (trace===i) digits += `<circle cx="${x}" cy="${y}" r="${cell*.419}" fill="none" stroke="#1c3129" stroke-width="${1.6*size}"/>`;
        }
        digits += `<text x="${x}" y="${y}"${style}>${on?1:0}</text>`;
      }
    }
    for(const f of [0,1]) {
      paths[f].forEach((path,id) => {
        if (!path) return;
        const opacity = dim ? (pinned[f]===id ? .37 : .038) : (both ? .205 : .17);
        bands += `<path d="${path}" stroke="${color(f,id)}" stroke-opacity="${opacity}"/>`;
      });
    }
    return `<svg x="${margin}" y="0" width="${right-margin}" height="${h}" overflow="hidden">
      <g transform="translate(${-margin} 0)" fill="none" stroke-width="${cell*.67}" stroke-linecap="round">${bands}</g></svg>
      ${lines}${labels}<g font-family="${digitFont}" font-size="${font}" fill="#a3aaa8" dominant-baseline="central">${digits}</g>
      ${outline(view,l,first,end)}`;
  }

  function graphic(view) {
    const l = layout(view, Math.min(1800, 75+view.scroll.n*60), 100);
    return box(l.width, l.height+l.top+l.bottom, `<rect width="100%" height="100%" fill="white"/>
      ${band(view,l,true)}<g transform="translate(0 ${l.top})">${body(view,l,0,view.rows,true)}</g>
      <g transform="translate(0 ${l.top+l.height})">${band(view,l,false)}</g>`);
  }

  function mount(port, onPick) {
    let view, l, tile, first, end, frame, scrollScale;
    function updateTile(force=false) {
      const offset = port.scrollTop * scrollScale;
      const from = Math.max(0,Math.floor(offset/l.dy)-6);
      const to = Math.min(view.rows,Math.ceil((offset+port.clientHeight)/l.dy)+6);
      if (!force && from===first && to===end && scrollScale===1) return;
      first = from;
      end = to;
      tile.style.top = (first*l.dy + port.scrollTop - offset)+'px';
      tile.innerHTML = box(l.width, l.dy*(end-first), body(view,l,first,end));
    }
    function render(next, reset=false) {
      view = next;
      port.removeAttribute('title');
      const scrollRow = reset || !l ? 0 : port.scrollTop*scrollScale/l.dy;
      l = layout(view,port.clientWidth-10,view.zoom);
      const limit = Math.max(8, Math.floor((window.innerHeight*.65-l.top-l.bottom)/l.dy));
      const visible = view.rows<=14 && view.zoom<=100 ? view.rows : limit;
      port.style.setProperty('--limit',(l.top+l.bottom+visible*l.dy)+'px');
      // Keep the scroll spacer below browser layout size limits at high zoom.
      const spacer = Math.min(12000000,l.height);
      port.innerHTML = `<div class="grid" style="width:${l.width}px">
        ${box(l.width,l.top,band(view,l,true),'columns')}
        <div class="paper" style="height:${spacer}px"><div class="tile"></div><div class="hover-row" hidden></div></div>
        ${box(l.width,l.bottom,band(view,l,false),'sum')}</div>`;
      tile = port.querySelector('.tile');
      scrollScale = 1+(l.height-spacer)/Math.max(1,port.scrollHeight-port.clientHeight);
      port.scrollTop = scrollRow*l.dy/scrollScale;
      if (reset) port.scrollLeft = 0;
      port.setAttribute('aria-label', `${view.q?'Orbit table':'Scroll'}, ${view.rows} rows, ${view.scroll.n} columns. Column sums ${view.sums.join(', ')}`);
      updateTile(true);
    }
    port.addEventListener('scroll', () => {
      tile.nextElementSibling.hidden = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(()=>updateTile());
    });
    const resize = new ResizeObserver(() => { if(view) render(view); });
    resize.observe(port);
    function point(event) {
      const box = tile.getBoundingClientRect();
      const row = first+Math.floor((event.clientY-box.top)/l.dy);
      const col = Math.floor((event.clientX-box.left-l.margin)/l.dx);
      if (event.clientY < port.getBoundingClientRect().top+l.top ||
          event.clientY > port.getBoundingClientRect().top+port.clientHeight-l.bottom ||
          row<0 || row>=view.rows) return null;
      return {row,col};
    }
    port.addEventListener('click', event => {
      const p=point(event);
      if(p) onPick(p.row,p.col);
    });
    port.addEventListener('pointermove',event=>{
      const hover = tile.nextElementSibling;
      const p=point(event);
      hover.hidden = !p || event.pointerType==='touch';
      if((view.fibers || view.window) && p && p.col>=0 && p.col<view.scroll.n) {
        const i=p.row*view.scroll.n+p.col;
        const pair=view.scroll.at(i), counts=view.q||view.scroll;
        const path=view.q?'ouroboros':'snake';
        const names=pair ? ` · ${path} ${pair.a%counts.alpha+1} · co-${path} ${pair.b%counts.beta+1}` : '';
        port.title=`Entry ${i+1}${names}`;
      } else port.removeAttribute('title');
      if(p) {
        hover.style.top = (parseFloat(tile.style.top)+(p.row-first)*l.dy)+'px';
        hover.style.height = l.dy+'px';
      }
    });
    port.addEventListener('pointerleave',()=>{ tile.nextElementSibling.hidden=true; });
    function reveal(row,col) {
      const top = row*l.dy, remaining = port.clientHeight-l.top-l.bottom;
      if(top<port.scrollTop*scrollScale) port.scrollTop=top/scrollScale;
      else if(top+l.dy>port.scrollTop*scrollScale+remaining) port.scrollTop=(top+l.dy-remaining)/scrollScale;
      if(col!==undefined) {
        const left=l.margin+col*l.dx;
        if(left<port.scrollLeft) port.scrollLeft=col===0 ? 0 : left;
        else if(left+l.dx>port.scrollLeft+port.clientWidth) port.scrollLeft=left+l.dx-port.clientWidth;
      }
    }
    return { render, reveal };
  }

  root.ScrollPlot = { mount, graphic };
})(globalThis);
