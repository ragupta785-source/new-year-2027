import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeHandler,clearExpired,MAX_BODY,DAYS} from '../netlify/lib/surprises.mjs';
const endpoint='https://example.netlify.app/api/surprise';
function mockStorage(){const map=new Map();return {map,async setJSON(key,val){map.set(key,structuredClone(val))},async get(key){return structuredClone(map.get(key)||null)},async delete(key){map.delete(key)},async *list(){yield {blobs:[...map.keys()].map(key=>({key}))}}}}
const example={to:'Gungun',from:'Raushan',wishes:['One','Two','Three'],promises:['Always','Smile','Dream'],letter:'Happy New Year ♥',final:'Love you',photos:['data:image/jpeg;base64,/9j/2Q==']};
function req(method='GET',body,id,origin=undefined){return new Request(endpoint+(id?'?id='+encodeURIComponent(id):''),{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(origin?{Origin:origin}:{})},body:body===undefined?undefined:JSON.stringify(body)})}
test('create and retrieve on a different handler with the same store; secret never returned',async()=>{
 const store=mockStorage();const create=makeHandler(()=>store),read=makeHandler(()=>store);
 const response=await create(req('POST',example));assert.equal(response.status,201);
 const data=await response.json();assert.match(data.id,/^\d{13}-[a-f0-9]{32}$/);assert.match(data.deleteToken,/^[a-f0-9]{64}$/);
 const result=await read(req('GET',undefined,data.id));assert.equal(result.status,200);assert.match(result.headers.get('cache-control'),/no-store/);
 const record=await result.json();assert.deepEqual(record.data,example);assert.equal(record.deleteToken,undefined);assert.equal(record.deleteHash,undefined);
 const invalid=await read(req('DELETE',{token:'a'.repeat(64)},data.id));assert.equal(invalid.status,403);assert.equal(store.map.size,1);
 const del=await read(req('DELETE',{token:data.deleteToken},data.id));assert.equal(del.status,200);assert.equal((await read(req('GET',undefined,data.id))).status,404);
});
test('rejects wrong origin, malformed content, too many photos, excessive size and missing ID',async()=>{
 const store=mockStorage();const f=makeHandler(()=>store);
 assert.equal((await f(req('POST',example,undefined,'https://evil.example'))).status,403);
 assert.equal((await f(req('POST',{...example,photos:['data:image/svg+xml;base64,aaa']}))).status,400);
 assert.equal((await f(req('POST',{...example,photos:Array(17).fill(example.photos[0])}))).status,400);
 assert.equal((await f(req('POST',{...example,letter:'x'.repeat(MAX_BODY)}))).status,413);
 assert.equal((await f(req('POST',{...example,to:''}))).status,400);
 assert.equal((await f(req('GET',undefined,'bad'))).status,400);
 assert.equal(store.map.size,0);
});
test('expires after 30 days; scheduled cleanup removes only expired entries',async()=>{
 const store=mockStorage();let time=Date.now();const f=makeHandler(()=>store,()=>time);
 const oldest=await (await f(req('POST',example))).json();
 const old=await (await f(req('POST',example))).json();
 time+=1000;
 const fresh=await (await f(req('POST',example))).json();
 time=old.expiresAt;
 assert.equal(time-(old.expiresAt-DAYS*86400000),DAYS*86400000);
 assert.equal((await f(req('GET',undefined,oldest.id))).status,410);
 assert.equal(await clearExpired(store,time),1);
 assert.equal(store.map.has(old.id),false);assert.equal(store.map.has(fresh.id),true);
});
