// Per-page SEO for the Web Services site.
//
// Three things have to be right on every page, and getting them right once
// here is safer than repeating them six times.

import { tr } from '../i18n/core';
import { pages, venture, type PageKey } from '../content/communityContent';
import { useDocumentMeta, type StructuredData } from '../hooks/useDocumentMeta';
import { communityCanonical, communityOrigin, onWebServicesHost } from './routing';

/** Previews and local copies must never compete with the real address. */
function robotsFor(): string | undefined {
  return import.meta.env.SSR || onWebServicesHost() ? undefined : 'noindex, nofollow';
}

export function useCommunityMeta(key: PageKey, structuredData: StructuredData[] = []) {
  const page = { ...pages[key], title: tr(pages[key].title), description: tr(pages[key].description) };
  const canonical = communityCanonical(key);
  const ogTitle = key === 'home' ? venture.branch : page.title;

  const breadcrumb: StructuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: venture.branch, item: `${communityOrigin}/` },
      ...(key === 'home'
        ? []
        : [{ '@type': 'ListItem', position: 2, name: page.nav, item: canonical }]),
    ],
  };

  useDocumentMeta({
    title: page.title,
    description: page.description,
    canonical,
    robots: robotsFor(),
    og: {
      'og:type': 'website',
      'og:site_name': venture.branch,
      'og:title': ogTitle,
      'og:description': page.description,
      'og:url': canonical,
      'og:image': `${communityOrigin}/og-image.png`,
      'og:image:width': '1200',
      'og:image:height': '630',
    },
    twitter: {
      'twitter:card': 'summary_large_image',
      'twitter:title': ogTitle,
      'twitter:description': page.description,
      'twitter:image': `${communityOrigin}/og-image.png`,
    },
    structuredData: [...structuredData, breadcrumb],
  });
}
