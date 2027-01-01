import { GoogleGeminiProvider } from './google.js';
import { AlibabaDashScopeProvider } from './alibaba.js';
import { VolcengineProvider } from './volcengine.js';
import { TencentCloudProvider } from './tencent.js';

const REGISTRY = {
  google: new GoogleGeminiProvider(),
  alibaba: new AlibabaDashScopeProvider(),
  volcengine: new VolcengineProvider(),
  tencent: new TencentCloudProvider(),
};

export const DEFAULT_PROVIDER_ID =
  REGISTRY[process.env.AI_DEFAULT_PROVIDER] ? process.env.AI_DEFAULT_PROVIDER : 'google';

export function getProvider(providerId) {
  const key = String(providerId || DEFAULT_PROVIDER_ID).toLowerCase();
  return REGISTRY[key] || REGISTRY[DEFAULT_PROVIDER_ID];
}

export function listProviders() {
  return Object.values(REGISTRY).map((p) => p.getStatus());
}
