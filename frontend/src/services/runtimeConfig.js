function isLoopbackHost(hostname) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
}

function isLanViteOrigin() {
  return window.location.port === '5173' && !isLoopbackHost(window.location.hostname);
}

function shouldReplaceLoopbackSetting(configuredUrl) {
  if (!configuredUrl || !isLanViteOrigin()) return false;
  return isLoopbackHost(new URL(configuredUrl, window.location.origin).hostname);
}

function defaultBackendOrigin() {
  if (window.location.port === '5173') {
    return `${window.location.protocol}//${window.location.hostname}:4000`;
  }
  return window.location.origin;
}

export function getApiBaseUrl(configuredUrl) {
  if (configuredUrl && !shouldReplaceLoopbackSetting(configuredUrl)) return configuredUrl;
  return `${defaultBackendOrigin()}/api/v1`;
}

export function getSocketUrl(configuredUrl) {
  if (configuredUrl && !shouldReplaceLoopbackSetting(configuredUrl)) return configuredUrl;
  return defaultBackendOrigin();
}
