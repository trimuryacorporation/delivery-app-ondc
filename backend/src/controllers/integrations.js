import { z } from 'zod';
import { AuditLog, SystemSetting } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getONDCConfig } from '../services/ondc/ondcConfig.js';

const GOOGLE_MAPS_KEY = 'integration:google-maps';
const ONDC_KEY = 'integration:ondc';
const providerSchema = z.enum(['google-maps', 'ondc']);
const serviceUrl = z.string().trim().max(500).refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname));
  } catch {
    return false;
  }
}, 'Use HTTPS (HTTP is allowed only for localhost).');

async function writeSetting(key, value) {
  return SystemSetting.findOneAndUpdate({ key }, { $set: { value } }, { upsert: true, new: true });
}

export const getIntegrations = asyncHandler(async (_req, res) => {
  const [mapsSetting, ondcConfig] = await Promise.all([
    SystemSetting.findOne({ key: GOOGLE_MAPS_KEY }).lean(),
    getONDCConfig(),
  ]);
  res.json({
    success: true,
    data: {
      googleMaps: {
        enabled: Boolean(mapsSetting?.value?.enabled && mapsSetting.value.apiKey),
        configured: Boolean(mapsSetting?.value?.apiKey),
      },
      ondc: {
        environment: ondcConfig.environment,
        enabled: false,
        subscriberId: ondcConfig.subscriberId || '',
        subscriberUrl: ondcConfig.subscriberUrl || '',
        registryUrl: ondcConfig.registryUrl || '',
        signingKeyConfigured: Boolean(ondcConfig.privateKey),
        activationReady: false,
      },
    },
  });
});

export const getRiderGoogleMapsKey = asyncHandler(async (_req, res) => {
  const setting = await SystemSetting.findOne({ key: GOOGLE_MAPS_KEY }).lean();
  res.json({
    success: true,
    data: {
      configured: Boolean(setting),
      apiKey: setting?.value?.enabled ? setting.value.apiKey || '' : '',
    },
  });
});

export const saveIntegration = asyncHandler(async (req, res) => {
  const provider = providerSchema.parse(req.params.provider);

  if (provider === 'google-maps') {
    const input = z.object({
      enabled: z.boolean(),
      apiKey: z.string().trim().max(512).optional(),
    }).strict().parse(req.body);
    const current = await SystemSetting.findOne({ key: GOOGLE_MAPS_KEY }).lean();
    const apiKey = input.apiKey || current?.value?.apiKey || '';
    if (apiKey && apiKey.length < 20) throw new HttpError(400, 'Google Maps API key is too short.');
    if (input.enabled && !apiKey) throw new HttpError(400, 'Add a Google Maps API key before enabling this integration.');
    await writeSetting(GOOGLE_MAPS_KEY, { enabled: input.enabled, apiKey });
    await AuditLog.create({ actor: req.user._id, action: 'INTEGRATION_UPDATED', resource: provider, metadata: { enabled: input.enabled } });
    return res.json({ success: true, data: { enabled: input.enabled, configured: Boolean(apiKey) } });
  }

  const input = z.object({
    environment: z.enum(['sandbox', 'production']),
    enabled: z.literal(false),
    subscriberId: z.string().trim().max(200).default(''),
    subscriberUrl: z.union([serviceUrl, z.literal('')]).default(''),
    registryUrl: z.union([serviceUrl, z.literal('')]).default(''),
  }).strict().parse(req.body);
  const { enabled: _enabled, ...safeConfig } = input;
  await writeSetting(ONDC_KEY, safeConfig);
  await AuditLog.create({ actor: req.user._id, action: 'INTEGRATION_UPDATED', resource: provider, metadata: { environment: input.environment, enabled: false } });
  res.json({ success: true, data: { ...safeConfig, enabled: false, activationReady: false } });
});

export const removeIntegration = asyncHandler(async (req, res) => {
  const provider = providerSchema.parse(req.params.provider);
  const key = provider === 'google-maps' ? GOOGLE_MAPS_KEY : ONDC_KEY;
  await SystemSetting.deleteOne({ key });
  await AuditLog.create({ actor: req.user._id, action: 'INTEGRATION_REMOVED', resource: provider });
  res.json({ success: true, data: { provider, removed: true } });
});
