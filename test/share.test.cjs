const test = require('node:test');
const assert = require('node:assert/strict');
const math = require('../math');
const {link,read} = require('../share');

const opening = {
  start:'00001010000', distance:1, closed:false, periods:1, k:1,
  highlight:'none', ribbons:true, fibers:false, scaleStart:null,
  selected:0, trace:null, zoom:100
};

function roundTrip(changes={}) {
  const view={...opening,...changes};
  const url=new URL(link(view));
  assert.equal(url.origin+url.pathname,'https://visual-algebra.github.io/snake-groups/');
  assert.deepEqual(read(url.hash,math),view);
  return url.hash;
}

test('Links name the actual first row and preserve defaults and different modes',()=>{
  assert.equal(roundTrip(),'#x=00001010000&d=1');
  roundTrip({start:'0000000010000',distance:2,highlight:'both',selected:43,zoom:130});
  roundTrip({start:'00000000',distance:2,closed:true,k:1});
  roundTrip({start:'1000100001000100001000',distance:3,closed:true,k:3,periods:2,
    highlight:'c',ribbons:false,fibers:true,scaleStart:0,selected:15});
  roundTrip({highlight:'s',ribbons:false,periods:4,k:6,selected:20});
});

test('Scale endpoints, wrapped intervals, repeated rows and isolated fibers survive sharing',()=>{
  roundTrip({closed:true,k:2,scaleStart:153,selected:13,fibers:true,highlight:'both'});
  roundTrip({scaleStart:76,selected:8});
  roundTrip({highlight:'both',trace:4});
  roundTrip({fibers:true,periods:2,selected:7,trace:81});
  roundTrip({start:'10010',trace:0,highlight:'c'});
  roundTrip({start:'100',closed:true,k:1000,selected:3999,zoom:180,scaleStart:11999});
});

test('Invalid or incompatible URL fields never become app state',()=>{
  for(const hash of ['#','#x=01','#x=101','#x=111000','#x=10010&d=2','#x=000&d=2',
    '#x=000&zoom=65','#x=000&k=1.5','#x=000&k=0','#x=000&periods=1001',
    '#x=100&row=4','#x=100&view=table&scale=13','#x=100&scale=-1',
    '#x=100&highlight=unknown','#x=100&view=foo','#x=100&fibers=true',
    '#x=100&trace=1','#x=100&highlight=c&trace=2','#x=100&scale=1&trace=1&fibers=1',
    '#x=000&row='+ '0'.repeat(1050)]) {
    assert.equal(read(hash,math),null,hash);
  }
});
