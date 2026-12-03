import { getONDCConfig } from './ondcConfig.js';
import { signBytes, verifyBytes } from './ondcAuth.js';
export async function signMessage(message){const key=(await getONDCConfig()).privateKey;if(!key)throw new Error('ONDC signing key is not configured');return signBytes(String(message),key);}
export function verifyMessage(message,signature,publicKey){if(!publicKey)throw new Error('Registry public key is required');return verifyBytes(String(message),signature,publicKey);}
