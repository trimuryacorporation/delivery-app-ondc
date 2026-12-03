import crypto from 'node:crypto';
import { getONDCConfig } from './ondcConfig.js';
export async function signMessage(message){const key=(await getONDCConfig()).privateKey;if(!key)throw new Error('ONDC signing key is not configured');return crypto.sign('sha256',Buffer.from(message),key).toString('base64');}
export function verifyMessage(message,signature,publicKey){if(!publicKey)throw new Error('Registry public key is required');return crypto.verify('sha256',Buffer.from(message),publicKey,Buffer.from(signature,'base64'));}
