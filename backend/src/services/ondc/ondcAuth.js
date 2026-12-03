import crypto from 'node:crypto';
export function createDigest(body){return `BLAKE-512=${crypto.createHash('sha512').update(JSON.stringify(body)).digest('base64')}`;}
// ONDC HTTP authorization formatting is versioned. Configure only after validating against the participant's currently approved spec and keys.
export function buildAuthorization(){throw new Error('ONDC subscriber authorization is not configured. Complete participant key provisioning first.');}
