export async function proxyToDjango({ request, env }) {
  const configuredOrigin = env.API_ORIGIN;
  if (!configuredOrigin) {
    return Response.json({ detail: 'The API_ORIGIN Pages setting is not configured.' }, { status: 503 });
  }

  let origin;
  try {
    const parsed = new URL(configuredOrigin);
    if (!['https:', 'http:'].includes(parsed.protocol) || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      throw new Error('API_ORIGIN must be an HTTP(S) origin without a path.');
    }
    origin = parsed.origin;
  } catch {
    return Response.json({ detail: 'API_ORIGIN must be a valid HTTP(S) origin without a path.' }, { status: 500 });
  }

  const incomingUrl = new URL(request.url);
  const upstreamUrl = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, origin);
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('content-length');
  headers.set('X-Forwarded-Host', incomingUrl.host);
  headers.set('X-Forwarded-Proto', incomingUrl.protocol.slice(0, -1));

  const response = await fetch(new Request(upstreamUrl, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
    redirect: 'manual',
  }));

  return new Response(response.body, response);
}
