const test = require('node:test');
const assert = require('node:assert/strict');
const { cycle, analyze, summarize, quotient, scaleWindow, mod, gcd } = require('../math');
const fs = require('node:fs');

test('Figure 2 and the finite quotients in Figures 12 and 13', () => {
  const example = cycle(11).orbit('00001010000');
  assert.deepEqual(example, ['00001010000','10100001010','00010100001','01000010100',
    '00101000010','10000101000','01010000101']);
  const s = analyze(example);
  assert.deepEqual([s.alpha,s.beta,s.period,s.tapePeriod,s.scale,s.p,s.q], [2,6,7,7,42,14,21]);
  assert.deepEqual([s.slither.word,s.coSlither.word,s.slither.degree,s.coSlither.degree], ['EDEDED','SS',3,2]);
  assert.deepEqual(s.sums, Array(11).fill(2));
  assert.equal(s.preserving,6);
  for (const [k,A,B,d,e] of [[1,1,2,2,3],[2,2,2,1,3],[3,1,6,2,1],[6,2,6,1,1]]) {
    const q = quotient(s,k);
    assert.deepEqual([q.alpha,q.beta,q.degree,q.coDegree], [A,B,d,e]);
    assert.deepEqual(q.sums, Array(11).fill(2*k));
    assert.equal(q.preserving, k===6);
  }
  assert.deepEqual(quotient(s,2).factors,[2,22]);
  assert.deepEqual(quotient(s,1).coSwallow,[[1,5,3],[2,6,4]]);
});

test('Summary rows agree with scrolls opened at their representatives', () => {
  for(const [n,d] of [[3,1],[11,1],[8,2],[13,2],[29,3],[29,9],[29,14]]) {
    const g=cycle(n,d);
    for(const [id,{rep,size}] of g.catalogue().entries()) {
      const s=analyze(g.orbit(rep),d);
      assert.deepEqual(summarize(g,rep,id), {
        id,rep,period:size,alpha:s.coSlither.word.length,beta:s.slither.word.length,
        slither:s.slither,coSlither:s.coSlither,
        degree:s.slither.degree,coDegree:s.coSlither.degree,p:s.p,q:s.q,scale:s.scale
      });
    }
  }
});

test('Figure 1 has three different periods', () => {
  const s=analyze(cycle(12).orbit('101010001010'));
  assert.deepEqual([s.period,s.tapePeriod,s.sumPeriod],[15,45,3]);
  assert.deepEqual(s.sums,[3,4,5,3,4,5,3,4,5,3,4,5]);
});

test('The scale starts at any digit, includes exactly one of each fiber and excludes its endpoint', () => {
  const s=analyze(cycle(11).orbit('00001010000'));
  const first=scaleWindow(s,s.origin);
  assert.deepEqual([first.start+1,first.stop,first.endpoint+1],[5,46,47]);
  for (let start=0;start<s.tape.length;start++) {
    const w=scaleWindow(s,start);
    assert.equal(w.periods,start+42>=77?2:1);
    assert.ok(!w.inRemainder(start-1) && !w.inRemainder(w.endpoint));
    assert.equal(s.live(start),s.live(w.endpoint));
    const fibers=[];
    for(let i=start;i<w.endpoint;i++) {
      assert.ok(w.inRemainder(i));
      if(s.live(i)) fibers.push(s.at(i));
    }
    assert.equal(fibers.length,12);
    assert.equal(new Set(fibers).size,12);
    if(s.live(start)) {
      let a=start,b=start;
      for(let j=0;j<s.beta;j++) a=s.s(a);
      for(let j=0;j<s.alpha;j++) b=s.c(b);
      assert.equal(a,w.endpoint);
      assert.equal(b,w.endpoint);
    }
  }
});

test('Projection onto a finite table counts all visits, including complete laps', () => {
  for(const rep of ['00001010000','10010','10010010010','10010010010010010010010010010']) {
    const s=analyze(cycle(rep.length).orbit(rep));
    for(const k of [1,2,3,7]) {
      const q=quotient(s,k), length=q.rows*s.n;
      for(const start of [0,s.origin,Math.floor(length/2),length-1]) {
        const w=scaleWindow(s,start,q);
        const visits=Array(length).fill(0);
        for(let i=0;i<s.scale;i++) visits[(start+i)%length]++;
        assert.equal(w.endpoint,(start+s.scale)%length);
        assert.deepEqual(visits,visits.map((_,i)=>w.turns+Number(w.inRemainder(i))));
        if(s.live(start)) {
          assert.equal(s.at(start).a%q.alpha,s.at(w.endpoint).a%q.alpha);
          assert.equal(s.at(start).b%q.beta,s.at(w.endpoint).b%q.beta);
        }
      }
    }
  }
});

test('Every catalogue partitions the independent sets and is strictly decreasing', () => {
  let previous=3, total=4;
  let orbits=0;
  for (let n=3; n<=29; n++) {
    const graph = cycle(n), list = graph.catalogue();
    orbits+=list.length;
    assert.equal(list.reduce((sum,e)=>sum+e.size,0),total);
    assert.ok(list.every(({rep},i)=>rep[0] === '1' && graph.isIndependent(rep) && (!i || rep < list[i-1].rep)));
    for (const {rep,size} of list) {
      const rows=graph.orbit(rep);
      assert.equal(rows.length,size);
      assert.ok(rows.every(row=>row<=rep));
      const s=analyze(rows);
      assert.equal(s.p*s.slither.degree,s.scale);
      assert.equal(s.q*s.coSlither.degree,s.scale);
      assert.equal(gcd(s.p,s.q),s.tapePeriod);
      assert.equal(s.tapePeriod/gcd(s.tapePeriod,n),s.period);
      assert.equal(s.sumPeriod%2,1);
      assert.equal(s.alpha*s.beta*s.tape.length,s.count*s.scale);
      const fibers=new Set();
      for(let i=s.origin;i<s.origin+s.scale;i++) {
        if(!s.live(i)) continue;
        const {a,b}=s.at(i);
        fibers.add(a*s.beta+b);
      }
      assert.equal(fibers.size,s.alpha*s.beta);
      const q=quotient(s,1);
      assert.equal(q.relation[0]*s.alpha+q.relation[1]*s.beta,s.count);
      assert.equal(q.degree*q.coDegree,s.preserving);
    }
    [previous,total] = [total,previous+total];
  }
  assert.equal(orbits,27090);
});

test('The two lifted paths and the finite cycles agree with direct permutation traversal', () => {
  for (let n=3;n<=16;n++) {
    const g = cycle(n);
    for (const {rep} of g.catalogue()) {
      const s=analyze(g.orbit(rep));
      assert.equal(gcd(s.p,s.q),s.tapePeriod);
      assert.equal(s.count*s.scale,s.tape.length*s.alpha*s.beta);
      for(let i=-s.scale;i<s.tape.length;i++) {
        assert.equal(!!s.at(i),s.live(i));
        if (!s.live(i)) continue;
        assert.equal(s.at(i).a,s.at(s.s(i)).a);
        assert.equal(s.at(i).b,s.at(s.c(i)).b);
        assert.equal(s.s(s.c(i)),s.c(s.s(i)));
      }
      for(const k of [1,2,3,5,6,s.preserving]) {
        const q=quotient(s,k), length=k*s.tape.length;
        assert.equal(q.preserving,k%s.preserving===0);
        assert.equal(q.slither.word.repeat(q.coDegree),s.slither.word);
        assert.equal(q.coSlither.word.repeat(q.degree),s.coSlither.word);
        for(const [next,key,num] of [[s.s,'a',q.alpha],[s.c,'b',q.beta]]) {
          const seen=new Set(), ids=new Set();
          for(let i=0;i<length;i++) {
            if (!s.live(i) || seen.has(i)) continue;
            const id=s.at(i)[key]%num;
            assert.ok(!ids.has(id));
            ids.add(id);
            let j=i;
            do {
              assert.equal(s.at(j)[key]%num,id);
              seen.add(j);
              j=next(j)%length;
            } while(j!==i);
          }
          assert.equal(ids.size,num);
          assert.equal(seen.size,q.count);
        }
        const [x,y]=q.relation;
        assert.equal(s.beta*y+s.alpha*x,q.count);
        let pos=s.origin;
        for(let i=0;i<x;i++) pos=s.s(pos);
        for(let i=0;i<y;i++) pos=s.c(pos);
        assert.equal(mod(pos,length),s.origin);
      }
    }
  }
});

test('Compare every row and column sum with the supplied reference', {skip:!process.env.ORBITS_FILE}, () => {
  const data=fs.readFileSync(process.env.ORBITS_FILE,'utf8').replaceAll('\r','');
  const sizes=new Set();
  for(const block of data.split(/^n=/m).slice(1)) {
    const n=parseInt(block,10);
    if(n<3) continue;
    sizes.add(n);
    const g=cycle(n), reps=new Map(g.catalogue().map(e=>[e.rep,e.size]));
    for(const orbit of block.split(/^Orbit /m).slice(1)) {
      const rows=[...orbit.matchAll(/^\[([01 ]+)\]/gm)].map(m=>m[1].replaceAll(' ',''));
      const sums=orbit.match(/sum in orbit = \((.*)\)/)[1].split(', ').map(Number);
      const max=rows.reduce((a,b)=>a>b?a:b);
      assert.equal(reps.get(max),rows.length);
      reps.delete(max);
      assert.deepEqual(g.orbit(rows[0]),rows);
      assert.deepEqual(analyze(rows).sums,sums);
    }
    assert.equal(reps.size,0);
  }
  assert.equal(sizes.size,19);
});
