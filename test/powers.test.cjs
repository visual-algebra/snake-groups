const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {cycle,analyze,quotient,gcd}=require('../math.js');

function choose(n,k) {
  let x=1;
  for(let i=1;i<=k;i++) x=x*(n+1-i)/i;
  return x;
}

test('Distance two includes all orbits, even those missing vertex 1',()=>{
  const g=cycle(8,2);
  assert.deepEqual(g.catalogue().map(o=>o.rep[0]),['1','1','1','0','0']);
  assert.equal(g.isIndependent('10000010'),false);
  assert.equal(g.isIndependent('10000100'),true);
  assert.throws(()=>cycle(8,5),RangeError);
  const s=analyze(cycle(13,2).orbit('0000000010000'),2);
  assert.deepEqual([s.period,s.scale,s.alpha,s.beta,s.slither.word,s.coSlither.word],
    [45,45,2,4,'DDED','LM']);
});

test('Every cycle power through n=29 has all its vertices, edges and independent sets',()=>{
  for(let n=3;n<=29;n++) for(let d=1;2*d<=n;d++) {
    const g=cycle(n,d), edges=new Set();
    for(const {a,b,gap} of g.edges) {
      assert.ok(a!==b && a>=0 && b>=0 && a<n && b<n);
      assert.equal(Math.min(Math.abs(a-b),n-Math.abs(a-b)),gap);
      assert.ok(gap<=d);
      edges.add(Math.min(a,b)*n+Math.max(a,b));
    }
    assert.equal(edges.size,g.edges.length);
    assert.equal(edges.size,n*Math.min(2*d,n-1)/2);
    // Choose a distinguished live vertex, distribute the excess gaps
    // between occupied vertices, then forget which one was distinguished.
    let total=1;
    for(let k=1;k*(d+1)<=n;k++) total+=n*choose(n-d*k-1,k-1)/k;
    const list=g.catalogue();
    assert.equal(list.reduce((sum,item)=>sum+item.size,0),total);
    assert.ok(list.every(({rep},i)=>g.isIndependent(rep)&&(!i||list[i-1].rep>rep)));
  }
});

test('All higher-distance steps are unique, commute, preserve the two step types and give the predicted fibers',()=>{
  for(let n=4;n<=29;n++) for(let d=2;2*d<=n;d++) {
    const g=cycle(n,d);
    for(const {rep,size} of g.catalogue()) {
      const rows=g.orbit(rep);
      assert.ok(rows.every(row=>row<=rep && g.isIndependent(row)));
      assert.equal(rows.length,size);
      const s=analyze(rows,d);
      let start=s.origin;
      for(const letter of s.slither.word) {
        const next=s.s(start);
        assert.equal(letter,next-start===d+1 ? 'E' : 'D');
        start=next;
      }
      assert.equal(start,s.origin+s.scale);
      assert.equal(s.scale*s.count,n*size*s.alpha*s.beta);
      assert.equal(gcd(s.p,s.q),s.tapePeriod);
      assert.equal(s.tapePeriod/gcd(s.tapePeriod,n),size);
      const fibers=new Set();
      for(let i=0;i<s.tape.length;i++) {
        assert.equal(Boolean(s.at(i)),s.live(i));
        if(!s.live(i)) continue;
        assert.equal(Number(s.live(i+d+1))+Number(s.live(i+n+1)),1);
        let candidates=0;
        for(let left=d;left<=2*d;left++) candidates+=Number(s.live(i+2*n-left));
        assert.equal(candidates,1);
        const u=s.s(i),v=s.c(i);
        assert.ok(s.live(u)&&s.live(v));
        assert.equal(s.s(v)-v,u-i);
        assert.equal(s.c(u)-u,v-i);
        assert.equal(s.at(i).a,s.at(u).a);
        assert.equal(s.at(i).b,s.at(v).b);
      }
      for(let i=0;i<s.scale;i++) if(s.live(i)) fibers.add(s.at(i));
      assert.equal(fibers.size,s.alpha*s.beta);
      for(const k of [1,2,3,s.preserving]) {
        const q=quotient(s,k);
        assert.equal(q.preserving,k%s.preserving===0);
        assert.equal(s.alpha*q.relation[0]+s.beta*q.relation[1],q.count);
        for (const [next,key,count] of [[s.s,'a',q.alpha],[s.c,'b',q.beta]]) {
          const visited=new Set(), ids=new Set(), end=s.tape.length*k;
          for(let i=0;i<end;i++) {
            if(!s.live(i)||visited.has(i))continue;
            const id=s.at(i)[key]%count;
            assert.ok(!ids.has(id));
            ids.add(id);
            let j=i;
            do {
              assert.ok(!visited.has(j));
              visited.add(j);
              assert.equal(s.at(j)[key]%count,id);
              j=next(j)%end;
            } while(j!==i);
          }
          assert.equal(ids.size,count);
          assert.equal(visited.size,q.count);
        }
      }
    }
  }
});

test('Distance-2 reference rows, sums, and shortest slither blocks',{skip:!process.env.DISTANCE2_FILE},()=>{
  const data=fs.readFileSync(process.env.DISTANCE2_FILE,'utf8').replaceAll('\r','');
  let orbits=0,states=0;
  const seen=new Set();
  for(const section of data.split(/^n=(?=\d+ - Orbit)/m).slice(1)) {
    const n=parseInt(section,10), g=cycle(n,2);
    const rows=[...section.matchAll(/^\(([01, ]+)\)/gm)].map(m=>m[1].replaceAll(', ',''));
    const sums=section.match(/sum vector = \((.*?)\)/)[1].split(', ').map(Number);
    const word=section.match(/slither: (\w+)/)[1];
    assert.deepEqual(g.orbit(rows[0]),rows);
    const s=analyze(rows,2);
    assert.deepEqual(s.sums,sums);
    assert.equal(s.slither.unit,word.replaceAll('3','E'));
    seen.add(rows.reduce((a,b)=>a>b?a:b));
    orbits++;
    states+=rows.length;
  }
  assert.equal(orbits,286);
  assert.equal(states,6569);
  for(let n=4;n<=20;n++) for(const {rep} of cycle(n,2).catalogue()) assert.ok(seen.delete(rep));
  assert.equal(seen.size,0);
});
