export type OutlookRequest = {
  path: string;
  query: Record<string, string | number>;
};

/** Search only monitored senders; Graph does not support combining message $search with $filter/$orderby. */
export function outlookSearchRequest(filters: string[]): OutlookRequest {
  const terms = filters.map((filter) => `from:${filter.replace(/^@/, '')}`);
  if (!terms.length) throw new Error('At least one validated Outlook sender is required');
  return {
    path: '/me/messages',
    query: {
      '$search': `"${terms.join(' OR ')}"`,
      '$top': 50,
      '$select': 'id,subject,from,receivedDateTime,webLink',
    },
  };
}

/** Convert Graph's own next-page URL back into a read-only request through the connector gateway. */
export function outlookNextPage(nextLink: string): OutlookRequest {
  const url = new URL(nextLink);
  if (url.origin !== 'https://graph.microsoft.com' || url.pathname !== '/v1.0/me/messages') {
    throw new Error('Outlook returned an unexpected pagination link');
  }
  return {
    path: '/me/messages',
    query: Object.fromEntries(url.searchParams.entries()),
  };
}
