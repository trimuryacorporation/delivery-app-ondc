import crypto from 'node:crypto';
import { ONDCWebhookLog } from '../../models/index.js';
import { HttpError } from '../../utils/httpError.js';
import { ingestOrderCallback } from './ondcOrderService.js';
export async function processWebhook(action,body){
  // Never mutate orders from an unauthenticated callback. Wire protocol-specific
  // header parsing and registry key resolution only after participant onboarding.
  const signature=body?.context?.signature;
  const digest=crypto.createHash('sha256').update(JSON.stringify(body||{})).digest('hex');
  await ONDCWebhookLog.create({action,transactionId:body?.context?.transaction_id,messageId:body?.context?.message_id,verified:false,status:'REJECTED',error:'Callback authentication is not configured',payload:{digest}});
  if(!signature)throw new HttpError(503,'ONDC callback authentication is not configured');
  // A body signature alone is not an ONDC HTTP Authorization header. It is
  // intentionally insufficient to authorize order ingestion.
  void ingestOrderCallback;
  throw new HttpError(503,'ONDC callback verification requires participant registry credentials');
}
