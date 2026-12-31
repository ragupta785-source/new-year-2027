import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
export const MAX_BODY = 3_000_000;
export const DAYS = 30;
export const STORE_NAME = 'midnight-wishes-v2';
const ID = /^\d{13}-[a-f0-9]{32}$/;
const SECRET = /^[a-f0-9]{64}$/;
const jpg = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;
const json=(status,body)=> new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'}});
const sha = v=>createHash('sha256').update(v).digest('hex');
export function validate(data){
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid surprise.');
  const str=(v,n,label)=>{if(typeof v!=='string'||!v.trim()||v.length>n)throw Error('Check '+label+'.');return v.trim()};
  const arr=(v,label)=>{if(!Array.isArray(v)||v.length!==3)throw Error('Enter three '+label+'.');return v.map(s=>str(s,300,label))};
  if(!Array.isArray(data.photos)||data.photos.length>16)throw Error('Add no more than 16 photos.');
  const photos=data.photos.map(v=>{
    if(typeof v!=='string'||v.length>900_000||!jpg.test(v))throw Error('Invalid photo. Please re-add it.');
    const raw=Buffer.from(v.slice(v.indexOf(',')+1),'base64');
    if(raw.length<4||raw[0]!==255||raw[1]!==216||raw[raw.length-2]!==255||raw[raw.length-1]!==217)throw Error('Invalid JPEG photo.');
    return v;
  });
  return {to:str(data.to,60,'recipient name'),from:str(data.from,60,'your name'),wishes:arr(data.wishes,'wishes'),promises:arr(data.promises,'promises'),letter:str(data.letter,1600,'letter'),final:str(data.final,500,'closing message'),photos};
}
function writeAllowed(req){
  const origin=req.headers.get('Origin');
  return (!origin||origin===new URL(req.url).origin)&&req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json');
}
async function parse(req){
  if(Number(req.headers.get('content-length'))>MAX_BODY)throw Object.assign(Error('Photos are too large. Please use fewer or smaller photos.'),{status:413});
  // Limit bytes while reading; reject invalid UTF-8/JSON.
  const reader=req.body?.getReader();if(!reader)throw Error('Missing body.');
  let total=0;const chunks=[];try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY){await reader.cancel();throw Object.assign(Error('Photos are too large. Please use fewer or smaller photos.'),{status:413})}chunks.push(value)}}finally{reader.releaseLock()}
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
}
export function makeHandler(getStorage,now=()=>Date.now()){
 return async req=>{
  try{
   const method=req.method;
   if(!['GET','POST','DELETE'].includes(method))return json(405,{error:'Method not allowed.'});
   if(method!=='GET'&&!writeAllowed(req))return json(403,{error:'Request not allowed.'});
   let store;
   if(method==='POST'){
     let data;try{data=validate(await parse(req))}catch(e){return json(e.status||400,{error:e instanceof SyntaxError?'Invalid JSON.':e.message})}
     const expiresAt=now()+DAYS*86400000;
     const id=expiresAt+'-'+randomBytes(16).toString('hex');
     const deleteToken=randomBytes(32).toString('hex');
     store=getStorage();
     await store.setJSON(id,{data,expiresAt,deleteHash:sha(deleteToken)});
     return json(201,{id,deleteToken,expiresAt});
   }
   const id=new URL(req.url).searchParams.get('id');
   if(!id||!ID.test(id))return json(400,{error:'Invalid surprise link.'});
   store=getStorage();
   const saved=await store.get(id,{type:'json',consistency:'strong'});
   if(!saved)return json(404,{error:'This surprise was not found or has been deleted.'});
   if(now()>=saved.expiresAt){await store.delete(id);return json(410,{error:'This surprise link has expired.'})}
   if(method==='GET')return json(200,{data:saved.data,expiresAt:saved.expiresAt});
   let body;try{body=await parse(req)}catch(e){return json(e.status||400,{error:'Invalid delete request.'})}
   if(typeof body?.token!=='string'||!SECRET.test(body.token)||!timingSafeEqual(Buffer.from(sha(body.token),'hex'),Buffer.from(saved.deleteHash,'hex')))return json(403,{error:'Deletion key is invalid.'});
   await store.delete(id);
   return json(200,{deleted:true});
  }catch(err){console.error('Surprise operation failed:',err?.name);return json(503,{error:'Storage is temporarily unavailable. Please try again.'})}
 };
}
export async function clearExpired(store,now=Date.now()){
  let removed=0;
  for await(const page of store.list({paginate:true})){
    for(const {key} of page.blobs){
      if(ID.test(key)&&Number(key.slice(0,13))<=now){await store.delete(key);removed++}
      if(removed>=500)return removed;
    }
  }
  return removed;
}
