import { proxyToDjango } from '../_shared/proxy.js';

export async function onRequest(context) {
  return proxyToDjango(context);
}
