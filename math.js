/* The dynamics use zero-based tape positions. Coordinates shown to the reader
   have zero-based rows and one-based columns, as in the paper. */
(function (root) {
  'use strict';

  const mod = (i, n) => ((i % n) + n) % n;
  function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return Math.abs(a);
  }

  const binary = (word, n) => word.toString(2).padStart(n, '0');

  // Column 1 is the high bit. Within a sweep we use the state *after*
  // all previous toggles, including the updated vertex 1 at vertex n.
  function cycle(n, distance=1) {
    if (!Number.isInteger(n) || n < 3 || n > 29) throw RangeError('Choose 3 to 29 vertices.');
    if (!Number.isInteger(distance) || distance<1 || distance>Math.floor(n/2)) throw RangeError('Invalid cycle distance.');
    const first = 1 << (n - 1);
    const neighbors = new Int32Array(n);
    const edges = [];
    for (let gap=1; gap<=distance; gap++) {
      // Opposite vertices on an even cycle give just n/2 distinct edges.
      for(let a=0; a<(2*gap===n?n/2:n); a++) {
        const b=(a+gap)%n;
        edges.push({a,b,gap});
        neighbors[a]|=first>>b;
        neighbors[b]|=first>>a;
      }
    }
    function toggle(x) {
      for(let i=0; i<n; i++) if(!(x & neighbors[i])) x^=first>>i;
      return x;
    }
    function isIndependent(str) {
      if(str.length!==n || !/^[01]+$/.test(str)) return false;
      const value=parseInt(str,2);
      return neighbors.every((mask,i)=>!(value & (first>>i)) || !(value & mask));
    }
    function orbit(str) {
      if (!isIndependent(str)) throw RangeError('Expected an independent set on this cycle.');
      const seed = parseInt(str, 2), rows = [];
      let x = seed;
      do {
        rows.push(binary(x, n));
        x = toggle(x);
      } while (x !== seed);
      return rows;
    }

    // Traverse just valid strings in descending order. The first unseen
    // element of each orbit is its maximum. Some powers have orbits that
    // miss vertex 1 altogether. Include leading zeros in the traversal.
    function catalogue() {
      const seen = new Set();
      const result = [];
      function visit(word, j) {
        if (j<n) {
          if (!(neighbors[j] & word)) visit(word | (first>>j), j+distance+1);
          visit(word, j+1);
          return;
        }
        if (seen.has(word)) return;
        let x = word, size = 0;
        do {
          seen.add(x);
          x = toggle(x);
          size++;
        } while (x !== word);
        result.push({ rep:binary(word, n), size });
      }
      visit(0,0);
      return result;
    }
    return { n, distance, edges, toggle, isIndependent, orbit, catalogue };
  }

  function primitive(word) {
    // Keep multi-digit steps atomic. The long binary tape still uses
    // the native substring search.
    const length = Array.isArray(word)
      ? 1+word.findIndex((_,k)=>word.length%(k+1)===0 && word.every((v,i)=>v===word[i%(k+1)]))
      : (word + word).indexOf(word, 1);
    return { word, unit:word.slice(0, length), degree:word.length / length };
  }

  function steps(n, live, d) {
    const horizontal = d+1;
    const labels = d===1 ? 'SL' : 'SML';
    return {
      s: i => live(i + horizontal) ? i + horizontal : i + n + 1,
      c: i => {
        for (let left=d; left<=2*d; left++) {
          const j=i+2*n-left;
          if(live(j)) return j;
        }
        throw Error('Missing co-successor');
      },
      sLetter: step => step===horizontal ? (d===1 ? 'E' : String(horizontal)) : 'D',
      cLetter: step => d<=2 ? labels[2*n-step-d] : String(2*n-step)
    };
  }

  // Find the first common positive iterate of the two strictly increasing
  // paths on the infinite tape. Closing the tape after one period here
  // would prematurely merge snakes into ouroboroi.
  function paths(rows, distance) {
    const n = rows[0].length, period = rows.length, tape = rows.join('');
    const live = i => tape[mod(i, tape.length)] === '1';
    const origin = tape.indexOf('1');
    const { s, c, sLetter, cLetter } = steps(n, live, distance);
    const sl=[], co=[];
    let u = origin, v = origin;
    do {
      const stepS = u <= v, stepC = v <= u;
      if (stepS) {
        const next = s(u);
        sl.push(sLetter(next - u));
        u = next;
      }
      if (stepC) {
        const next = c(v);
        co.push(cLetter(next - v));
        v = next;
      }
    } while (u !== v);

    const scale = u - origin, alpha = co.length, beta = sl.length;
    const slither = primitive(distance<=2 ? sl.join('') : sl);
    const coSlither = primitive(distance<=2 ? co.join('') : co);
    const p = scale / slither.degree, q = scale / coSlither.degree;
    return {n, period, tape, live, origin, s, c, alpha, beta, slither, coSlither, scale, p, q};
  }

  // Keep only the fields used in the catalogue. Even for thousands of
  // orbits we don't need to build or retain their fiber maps and tapes.
  function summarize(graph, rep, id) {
    const {period, alpha, beta, slither, coSlither, p, q, scale} = paths(graph.orbit(rep), graph.distance);
    return {id, rep, period, alpha, beta, slither, coSlither, degree:slither.degree, coDegree:coSlither.degree, p, q, scale};
  }

  function analyze(rows, distance=1) {
    const data = paths(rows, distance);
    const {n, tape, origin, s, c, alpha, beta, scale} = data;
    // A fiber is one residue modulo scale. This small lookup works at
    // negative indices as well as across arbitrarily many row periods.
    const fibers = Array(scale);
    let start = origin;
    for (let a = 0; a < alpha; a++, start = c(start)) {
      let pos = start;
      for (let b = 0; b < beta; b++, pos = s(pos)) {
        fibers[pos % scale] = { a, b, pos };
      }
    }
    const at = i => fibers[mod(i, scale)];
    const sums = Array(n).fill(0);
    for (const row of rows) for (let j = 0; j < n; j++) sums[j] += Number(row[j]);
    let sumPeriod = 1;
    while (!sums.every((x,j) => x === sums[(j+sumPeriod) % n])) sumPeriod++;
    const count = sums.reduce((x,y) => x+y, 0);
    return {
      ...data, rows, distance, tapePeriod:primitive(tape).unit.length, at, sums, sumPeriod, count,
      torsion:gcd(alpha, beta), preserving:scale / gcd(tape.length, scale)
    };
  }

  function cycles(size, shift) {
    const count = gcd(size, shift);
    return Array.from({length:count}, (_, start) => {
      const cycle = [];
      let i = start;
      do {
        cycle.push(i + 1);
        i = mod(i - shift, size);
      } while (i !== start);
      return cycle;
    });
  }

  // Translation by one entire table identifies fibers. Its two coordinates
  // determine the partitions, the swallow permutations and the group.
  function quotient(scroll, k) {
    if (!Number.isSafeInteger(k) || k < 1) throw RangeError('Use a positive integer frequency.');
    const { alpha, beta, scale, tape, origin, at } = scroll;
    const end = origin + k * tape.length;
    const { a, b, pos } = at(end);
    const A = gcd(alpha, a), B = gcd(beta, b);
    const count = scroll.count * k;
    // Relation lattice in generator coordinates (s,c) has basis
    // (beta,-alpha) and (x,y). Compute invariant factors by Smith form.
    const x = b + beta * ((end - pos) / scale), y = a;
    const d = gcd(gcd(alpha, beta), gcd(Math.abs(x), y));
    return {
      k, alpha:A, beta:B, count, rows:k * scroll.period,
      degree:alpha/A, coDegree:beta/B, length:count/A, coLength:count/B,
      slither:primitive(scroll.slither.word.slice(0, B)),
      coSlither:primitive(scroll.coSlither.word.slice(0, A)),
      swallow:cycles(alpha, a), coSwallow:cycles(beta, b),
      factors:d === 1 ? [count] : [d, count/d], relation:[x,y],
      sums:scroll.sums.map(t => t*k), preserving:A === alpha && B === beta
    };
  }

  // A scale interval is half-open. Only the finite quotient identifies
  // the end of the displayed tape with its beginning.
  function scaleWindow(s, start, q=null) {
    const length = q ? q.rows*s.n : Infinity;
    const stop = start+s.scale;
    const turns = Math.floor(s.scale/length);
    const remainder = s.scale%length;
    const distance = i => q ? mod(i-start,length) : i-start;
    return {
      start, stop, endpoint:q ? stop%length : stop,
      periods:Math.floor(stop/s.tape.length)+1,
      turns, remainder,
      inRemainder(i) {
        const d = distance(i);
        return d>=0 && d<remainder;
      }
    };
  }

  const api = { cycle, analyze, summarize, quotient, scaleWindow, primitive, mod, gcd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SnakeMath = api;
})(globalThis);
