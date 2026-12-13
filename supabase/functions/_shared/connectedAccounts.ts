import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

export { corsHeaders };

export type ConnectedProvider = 'outlook' | 'gmail' | 'google_calendar';

const BASE: Record<ConnectedProvider, string> = {
  outlook: 'https://connector-gateway.lovable.dev/microsoft_outlook',
  gmail: 'https://connector-gateway.lovable.dev/google_mail/gmail/v1',
  google_calendar: 'https://connector-gateway.lovable.dev/google_calendar/calendar/v3',
};
const KEY: Record<ConnectedProvider, string> = {
  outlook: 'MICROSOFT_OUTLOOK_API_KEY',
  gmail: 'GOOGLE_MAIL_API_KEY',
  google_calendar: 'GOOGLE_CALENDAR_API_KEY',
};

export class ProviderError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Paths and query values are built server-side from saved integration settings. */
export async function providerRequest<T>(
  provider: ConnectedProvider,
  path: string,
  query: Record<string, string | number | boolean | Array<string | number | boolean>> = {},
): Promise<T> {
  const projectKey = Deno.env.get('LOVABLE_API_KEY');
  const connectionKey = Deno.env.get(KEY[provider]);
  if (!projectKey || !connectionKey) throw new ProviderError(`${provider} is not connected`, 503);
  const url = new URL(`${BASE[provider]}${path}`);
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, String(item));
  }
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${projectKey}`, 'X-Connection-Api-Key': connectionKey },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const details = (await response.text()).slice(0, 2000);
    console.error(`${provider} request failed [${response.status}]: ${details}`);
    throw new ProviderError(details || `${provider} request failed`, response.status);
  }
  return await response.json() as T;
}

export async function hasInternalKey(admin: any, req: Request): Promise<boolean> {
  const supplied = req.headers.get('X-Internal-Key') ?? '';
  if (!supplied) return false;
  const { data } = await admin.from('internal_settings').select('value').eq('key', 'email_sync_internal_key').maybeSingle();
  return Boolean(data?.value) && data.value === supplied;
}

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p\s*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

export function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
