// Link and URL helpers for the Web Services site.
//
// Every canonical URL points at the real address whichever host is serving, so
// preview deployments never compete with it in search results.

import { config } from '../config';
import { pages, type PageKey } from '../content/communityContent';

/** True on the real address, false on previews and on localhost. */
export function onWebServicesHost(): boolean {
  return typeof window !== 'undefined'
    && window.location.hostname === config.webServicesHost;
}

/** Router path for a page. */
export function communityPath(key: PageKey): string {
  return `/${pages[key].path}`;
}

/** The one true address of a page, for <link rel="canonical">. */
export function communityCanonical(key: PageKey): string {
  return `${communityOrigin}/${pages[key].path}`;
}

/** The site root, for structured data and the logo link. */
export const communityOrigin = `https://${config.webServicesHost}`;
