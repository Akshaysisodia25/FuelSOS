import {Buffer} from "node:buffer";
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {nearest,history} from './records.js';
import {places} from './shared/src/places.js';
import {desk} from '../lab/v6/server.js';
import {compare} from './shared/lab/v6/logic.js';
for (const [i,[,latitude,longitude]] of places.entries()) {
  assert.equal(nearest({latitude,longitude,accuracy:20}),i);
  assert.throws(()=>nearest({latitude,longitude,accuracy:8000}));
}
assert.throws(()=>nearest({latitude:0,longitude:0}));
let log=[];
const run=desk();
for (let i=0;i<12;i++){
 const trip={service:i%9,vehicle:'Car',location:i%5,side:0,part:0};
 const o=compare(trip)[0];
 const {key,record}=run({...trip,op:'create',provider:o.id},100+i);
 assert.equal(record.offer.total,o.total);
 const approved=run({op:'approve',key,rev:0},200+i).record;
 log=history(log,approved,approved.state);
 const arrived=run({op:'read',key},30500+i).record;
 const receipt=run({op:'finish',key,rev:arrived.rev},31000+i).record;
 log=history(log,receipt,receipt.state);
 assert(!JSON.stringify(log).includes(key));
 assert.equal(log.length,Math.min(i+1,9));
 assert.equal(log[0].state,'Completed');
}
assert(Buffer.byteLength(JSON.stringify(log))<2048);
console.log('Area matching, accuracy, coverage, 12 simulated histories and privacy OK');
if(process.env.TEST_LOCAL_AUTH){
 const url='http://127.0.0.1:4207';
 const profile={email:randomUUID()+'@example.invalid',password:randomUUID(),role:'customer'};
 let cookie='';
 for(const [op,expected] of [['register',200],['state',200],['logout',200],['state',401],['login',200],['state',200],['logout',200]]){
 const reply=await fetch(url+'/api/'+op,{method:'POST',headers:{Origin:url,'X-FuelSOS':'simulation','Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(['login','register'].includes(op)?profile:{})});
 assert.equal(reply.status,expected,op);
 if(reply.headers.has('set-cookie'))cookie=reply.headers.get('set-cookie').split(';')[0];
 if(op==='state'&&expected===200)assert.equal((await reply.json()).user.email,profile.email);
 }
 console.log('Local test account + logout + session expiry + login OK');
}
