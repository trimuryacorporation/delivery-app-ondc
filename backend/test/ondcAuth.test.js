import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  createAuthorizationHeader,
  createDigest,
  signBytes,
  verifyAuthorizationHeader,
  verifyBytes,
} from '../src/services/ondc/ondcAuth.js';

test('createDigest uses BLAKE-512 over the exact request body', () => {
  const body = '{"context":{"action":"search"}}';
  const expected = `BLAKE-512=${crypto.createHash('blake2b512').update(body, 'utf8').digest('base64')}`;

  assert.equal(createDigest(body), expected);
  assert.equal(createDigest({ context: { action: 'search' } }), createDigest(body));
});

test('authorization signs and verifies ONDC Ed25519 request headers', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const body = { context: { action: 'search' }, message: {} };
  const created = 1_700_000_000;
  const header = createAuthorizationHeader({
    body,
    privateKey,
    subscriberId: 'seller.example',
    uniqueKeyId: 'signing-key-1',
    created,
    expires: created + 300,
  });

  assert.deepEqual(verifyAuthorizationHeader({
    header,
    body,
    publicKey,
    nowSeconds: created + 1,
    expectedSubscriberId: 'seller.example',
  }), { subscriberId: 'seller.example', uniqueKeyId: 'signing-key-1' });
});

test('Ed25519 helpers accept raw ONDC public and private keys', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const privateSeed = privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32).toString('base64');
  const rawPublicKey = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64');
  const message = 'ONDC authorization signing string';
  const signature = signBytes(message, privateSeed);

  assert.equal(verifyBytes(message, signature, rawPublicKey), true);
});

test('authorization rejects modified bodies, wrong participants, and expired headers', () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
  const body = { context: { action: 'confirm' }, message: {} };
  const created = 1_700_000_000;
  const header = createAuthorizationHeader({
    body,
    privateKey,
    subscriberId: 'seller.example',
    uniqueKeyId: 'signing-key-1',
    created,
    expires: created + 300,
  });

  const verify = (options) => verifyAuthorizationHeader({
    header,
    body,
    publicKey,
    nowSeconds: created + 1,
    ...options,
  });

  assert.throws(
    () => verify({ body: { ...body, message: { changed: true } } }),
    (error) => error.status === 401,
  );
  assert.throws(
    () => verify({ expectedSubscriberId: 'another.example' }),
    (error) => error.status === 401,
  );
  assert.throws(
    () => verifyAuthorizationHeader({ header, body, publicKey, nowSeconds: created + 601 }),
    (error) => error.status === 401,
  );
});
