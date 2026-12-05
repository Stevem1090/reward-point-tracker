const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function signature(payload: string, secret: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return toBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(payload))));
}

export async function createTaskActionToken(taskId: string, userId: string, secret: string) {
  const expiresAt = Math.floor(Date.now() / 1000) + 48 * 60 * 60;
  const payload = `${taskId}.${userId}.${expiresAt}`;
  return `${userId}.${expiresAt}.${await signature(payload, secret)}`;
}

export async function verifyTaskActionToken(taskId: string, token: string, secret: string): Promise<{ userId: string } | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [userId, expiresText, supplied] = parts;
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return null;
  const expiresAt = Number(expiresText);
  if (!expiresText || !supplied || !Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) return null;
  const expected = await signature(`${taskId}.${userId}.${expiresAt}`, secret);
  if (expected.length !== supplied.length) return null;
  let different = 0;
  for (let i = 0; i < expected.length; i++) different |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
  return different === 0 ? { userId } : null;
}