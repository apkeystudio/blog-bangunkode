import type { APIRoute } from 'astro';
import { expiredSessionCookie } from '../../../lib/cms-auth';
import { jsonResponse, requireSameOrigin } from '../../../lib/admin-api';

export const POST: APIRoute = ({ request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': expiredSessionCookie(request) });
};
