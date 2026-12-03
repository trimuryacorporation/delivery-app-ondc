import { SystemSetting } from '../../models/index.js';

export async function getONDCConfig() {
  const saved = await SystemSetting.findOne({ key: 'integration:ondc' }).lean();
  const config = saved?.value || {};
  return {
    enabled: false,
    environment: config.environment || process.env.ONDC_ENV || 'sandbox',
    subscriberId: config.subscriberId || process.env.ONDC_SUBSCRIBER_ID,
    uniqueKeyId: process.env.ONDC_UNIQUE_KEY_ID,
    subscriberUrl: config.subscriberUrl || process.env.ONDC_SUBSCRIBER_URL,
    registryUrl: config.registryUrl || process.env.ONDC_REGISTRY_URL,
    privateKey: process.env.ONDC_SIGNING_PRIVATE_KEY,
  };
}
