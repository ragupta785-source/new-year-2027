import { getStore } from '@netlify/blobs';
import { makeHandler, STORE_NAME } from '../lib/surprises.mjs';
export default makeHandler(()=>getStore({name:STORE_NAME,consistency:'strong'}));
export const config = {path:'/api/surprise',rateLimit:{windowLimit:25,windowSize:60,aggregateBy:['ip','domain']}};
