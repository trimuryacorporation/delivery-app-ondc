import crypto from 'node:crypto';
import { getONDCConfig } from './ondcConfig.js';
import { HttpError } from '../../utils/httpError.js';

const publicKeyPrefix = Buffer.from('302a300506032b6570032100', 'hex');
const privateKeyPrefix = Buffer.from('302e020100300506032b657004220420', 'hex');
const signingHeaders = '(created) (expires) digest';
const maxAuthorizationLifetimeSeconds = 60 * 60;
const allowedClockSkewSeconds = 300;

function bodyToString(body) {
  if (typeof body === 'string') return body;
  if (Buffer.isBuffer(body)) return body.toString('utf8');
  const serialized = JSON.stringify(body);
  if (serialized === undefined) throw new HttpError(400, 'ONDC request body is required.');
  return serialized;
}

function decodeBase64(value) {
  const normalized = value.replace(/\s/g, '');
  if (!normalized || !/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    throw new Error('Invalid base64 key material.');
  }
  const decoded = Buffer.from(normalized, 'base64');
  if (!decoded.length || decoded.toString('base64').replace(/=+$/, '') !== normalized.replace(/=+$/, '')) {
    throw new Error('Invalid base64 key material.');
  }
  return decoded;
}

function asPrivateKey(value) {
  if (value && typeof value === 'object' && value.type === 'private') return value;
  if (typeof value !== 'string' || !value.trim()) throw new Error('Private key is required.');
  const normalized = value.replace(/\\n/g, '\n').trim();
  if (normalized.includes('-----BEGIN')) return crypto.createPrivateKey(normalized);

  const decoded = decodeBase64(normalized);
  if (decoded.length === 32 || decoded.length === 64) {
    return crypto.createPrivateKey({
      key: Buffer.concat([privateKeyPrefix, decoded.subarray(0, 32)]),
      format: 'der',
      type: 'pkcs8',
    });
  }
  return crypto.createPrivateKey({ key: decoded, format: 'der', type: 'pkcs8' });
}

function asPublicKey(value) {
  if (value && typeof value === 'object' && value.type === 'public') return value;
  if (typeof value !== 'string' || !value.trim()) throw new Error('Public key is required.');
  const normalized = value.replace(/\\n/g, '\n').trim();
  if (normalized.includes('-----BEGIN')) return crypto.createPublicKey(normalized);

  const decoded = decodeBase64(normalized);
  if (decoded.length === 32) {
    return crypto.createPublicKey({
      key: Buffer.concat([publicKeyPrefix, decoded]),
      format: 'der',
      type: 'spki',
    });
  }
  return crypto.createPublicKey({ key: decoded, format: 'der', type: 'spki' });
}

export function createDigest(body) {
  return `BLAKE-512=${crypto.createHash('blake2b512').update(bodyToString(body), 'utf8').digest('base64')}`;
}

export function createSigningString(body, created, expires) {
  const bodyString = bodyToString(body);
  const createdAt = created ?? Math.floor(Date.now() / 1000);
  const expiresAt = expires ?? createdAt + maxAuthorizationLifetimeSeconds;
  return {
    created: String(createdAt),
    expires: String(expiresAt),
    signingString: `(created): ${createdAt}\n(expires): ${expiresAt}\ndigest: ${createDigest(bodyString)}`,
  };
}

export function signBytes(message, privateKey) {
  return crypto.sign(null, Buffer.from(message, 'utf8'), asPrivateKey(privateKey)).toString('base64');
}

export function verifyBytes(message, signature, publicKey) {
  const decodedSignature = Buffer.isBuffer(signature) ? signature : decodeBase64(signature);
  return decodedSignature.length === 64
    && crypto.verify(null, Buffer.from(message, 'utf8'), asPublicKey(publicKey), decodedSignature);
}

export function createAuthorizationHeader({ body, privateKey, subscriberId, uniqueKeyId, created, expires }) {
  if (!subscriberId || !uniqueKeyId) throw new Error('Subscriber ID and unique key ID are required.');
  const result = createSigningString(body, created, expires);
  const signature = signBytes(result.signingString, privateKey);
  return `Signature keyId="${subscriberId}|${uniqueKeyId}|ed25519",algorithm="ed25519",created="${result.created}",expires="${result.expires}",headers="${signingHeaders}",signature="${signature}"`;
}

function parseAuthorizationHeader(header) {
  const match = /^Signature\s+(.+)$/.exec(header || '');
  if (!match) throw new HttpError(401, 'Invalid ONDC Authorization header.');

  const fields = {};
  const parts = match[1].split(',');
  for (const part of parts) {
    const field = /^\s*([A-Za-z]+)="([^"]*)"\s*$/.exec(part);
    if (!field || Object.prototype.hasOwnProperty.call(fields, field[1])) {
      throw new HttpError(401, 'Invalid ONDC Authorization header.');
    }
    fields[field[1]] = field[2];
  }

  const keyParts = fields.keyId?.split('|');
  let signature;
  try {
    signature = decodeBase64(fields.signature || '');
  } catch {
    throw new HttpError(401, 'Invalid ONDC Authorization header.');
  }
  if (
    !keyParts || keyParts.length !== 3 || !keyParts[0] || !keyParts[1]
    || keyParts[2] !== 'ed25519' || fields.algorithm !== 'ed25519'
    || fields.headers !== signingHeaders
    || !/^\d+$/.test(fields.created || '')
    || !/^\d+$/.test(fields.expires || '')
    || signature.length !== 64
  ) {
    throw new HttpError(401, 'Invalid ONDC Authorization header.');
  }

  return {
    subscriberId: keyParts[0],
    uniqueKeyId: keyParts[1],
    created: Number(fields.created),
    expires: Number(fields.expires),
    signature,
  };
}

export function verifyAuthorizationHeader({ header, body, publicKey, nowSeconds = Math.floor(Date.now() / 1000), expectedSubscriberId }) {
  const parsed = parseAuthorizationHeader(header);
  if (
    !Number.isSafeInteger(parsed.created)
    || !Number.isSafeInteger(parsed.expires)
    || parsed.expires <= parsed.created
    || parsed.expires - parsed.created > maxAuthorizationLifetimeSeconds
    || parsed.created > nowSeconds + allowedClockSkewSeconds
    || parsed.expires < nowSeconds - allowedClockSkewSeconds
    || (expectedSubscriberId && parsed.subscriberId !== expectedSubscriberId)
  ) {
    throw new HttpError(401, 'Expired or invalid ONDC Authorization header.');
  }

  const signingString = `(created): ${parsed.created}\n(expires): ${parsed.expires}\ndigest: ${createDigest(body)}`;
  let key;
  try {
    key = asPublicKey(publicKey);
  } catch {
    throw new HttpError(503, 'Trusted ONDC verification key is invalid.');
  }
  const valid = crypto.verify(null, Buffer.from(signingString, 'utf8'), key, parsed.signature);
  if (!valid) throw new HttpError(401, 'Invalid ONDC signature.');
  return { subscriberId: parsed.subscriberId, uniqueKeyId: parsed.uniqueKeyId };
}

export async function buildAuthorization(body) {
  const config = await getONDCConfig();
  if (!config.privateKey || !config.subscriberId || !config.uniqueKeyId) {
    throw new HttpError(503, 'ONDC signing credentials are not configured.');
  }
  return createAuthorizationHeader({
    body,
    privateKey: config.privateKey,
    subscriberId: config.subscriberId,
    uniqueKeyId: config.uniqueKeyId,
  });
}
