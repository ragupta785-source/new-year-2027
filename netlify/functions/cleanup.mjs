import { getStore } from '@netlify/blobs';
import { clearExpired, STORE_NAME } from '../lib/surprises.mjs';
export default async ()=> {
  const removed=await clearExpired(getStore({name:STORE_NAME,consistency:'strong'}));
  return new Response(JSON.stringify({removed}),{headers:{'Content-Type':'application/json'}});
};
export const config={schedule:'15 3 * * *'};
