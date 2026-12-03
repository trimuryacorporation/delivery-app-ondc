import { isIP } from 'node:net';

function isPrivateIPv4(hostname) {
  if (isIP(hostname) !== 4) return false;
  const [first, second] = hostname.split('.').map(Number);
  return first === 10
    || (first === 192 && second === 168)
    || (first === 172 && second >= 16 && second <= 31)
    || (first === 169 && second === 254);
}

function isDevelopmentFrontendOrigin(origin) {
  if (process.env.NODE_ENV === 'production') return false;
  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' || url.port !== '5173') return false;
  return ['localhost', '127.0.0.1'].includes(url.hostname) || isPrivateIPv4(url.hostname);
}

export function isAllowedFrontendOrigin(origin) {
  if (!origin) return true;
  const projectOrigins = [
    'http://localhost:5173',
    'https://api.trimuryacorporation.in',
    'https://delivery-app-ondc.vercel.app',
  ];
  const configuredOrigins = (process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map(value => value.trim());
  return projectOrigins.includes(origin)
    || configuredOrigins.includes(origin)
    || isDevelopmentFrontendOrigin(origin);
}

export function frontendOriginCallback(origin, callback) {
  callback(null, isAllowedFrontendOrigin(origin));
}
