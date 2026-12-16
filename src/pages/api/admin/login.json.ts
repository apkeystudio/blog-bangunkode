import type { APIRoute } from 'astro';
import { prisma } from '../../../lib/prisma';
import { createSessionToken, sessionCookie } from '../../../lib/cms-auth';
import { verifyPassword } from '../../../lib/password';
import { jsonResponse, readJson, requireSameOrigin } from '../../../lib/admin-api';

export const POST: APIRoute = async ({ request }) => {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
    return jsonResponse({ error: 'Format permintaan tidak valid.' }, 400);
  }
  if (body.email.length > 160 || body.password.length > 256) {
    return jsonResponse({ error: 'Format permintaan tidak valid.' }, 400);
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: body.email.trim().toLowerCase() },
      include: { roles: true },
    });

    const passwordOk = user ? verifyPassword(body.password, user.password) : false;
    if (!user || !passwordOk) {
      return jsonResponse({ error: 'Email atau password salah.' }, 401);
    }
    if (!user.roles.some((role) => role.role === 'Admin')) {
      return jsonResponse({ error: 'Akun ini tidak memiliki akses admin.' }, 403);
    }

    const token = createSessionToken(user.uuid);
    return jsonResponse({ ok: true, user: { fullName: user.fullName, email: user.email } }, 200, {
      'Set-Cookie': sessionCookie(token, request),
    });
  } catch {
    return jsonResponse({ error: 'Tidak dapat memproses login saat ini.' }, 503);
  }
};
