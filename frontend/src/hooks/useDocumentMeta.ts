import { useEffect } from 'react';

// The build writes these tags into each page's HTML (scripts/prerender.mjs).
// Here they are kept right as the visitor moves between pages or changes
// language. Everything set is reverted on unmount.

export interface StructuredData {
  '@context': string;
  '@type': string;
  [key: string]: unknown;
}

export interface DocumentMeta {
  title: string;
  description: string;
  canonical: string;
  keywords?: string;
  // Set to keep a page out of search results — used for pages that are
  // reachable but not finished. Reverted on unmount like everything else.
  robots?: string;
  og?: Record<string, string>;
  twitter?: Record<string, string>;
  structuredData?: StructuredData[];
}

type Restore = () => void;

let drawn: DocumentMeta | undefined;
/** The tags of the page just rendered during the build. */
export function drawnMeta(): DocumentMeta {
  if (!drawn) throw new Error('The page set no title or description.');
  return drawn;
}

function setNamedMeta(attr: 'name' | 'property', key: string, value: string): Restore {
  const selector = `meta[${attr}="${CSS.escape(key)}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);

  if (existing) {
    const previous = existing.getAttribute('content');
    existing.setAttribute('content', value);
    return () => {
      if (previous === null) existing.removeAttribute('content');
      else existing.setAttribute('content', previous);
    };
  }

  const created = document.createElement('meta');
  created.setAttribute(attr, key);
  created.setAttribute('content', value);
  document.head.appendChild(created);
  return () => created.remove();
}

function setCanonical(href: string): Restore {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (existing) {
    const previous = existing.href;
    existing.href = href;
    return () => { existing.href = previous; };
  }
  const created = document.createElement('link');
  created.rel = 'canonical';
  created.href = href;
  document.head.appendChild(created);
  return () => created.remove();
}

export function useDocumentMeta(meta: DocumentMeta) {
  const {
    title, description, canonical, keywords, robots, og, twitter, structuredData,
  } = meta;

  if (import.meta.env.SSR) drawn = meta;

  // Serialised so a caller can pass fresh object literals without re-running
  // the effect on every render.
  const key = JSON.stringify(meta);

  useEffect(() => {
    const restores: Restore[] = [];

    const previousTitle = document.title;
    document.title = title;
    restores.push(() => { document.title = previousTitle; });

    restores.push(setNamedMeta('name', 'description', description));
    restores.push(setCanonical(canonical));
    if (keywords) restores.push(setNamedMeta('name', 'keywords', keywords));
    if (robots) restores.push(setNamedMeta('name', 'robots', robots));

    Object.entries(og ?? {}).forEach(([name, value]) => {
      restores.push(setNamedMeta('property', name, value));
    });
    Object.entries(twitter ?? {}).forEach(([name, value]) => {
      restores.push(setNamedMeta('name', name, value));
    });

    document.head.querySelectorAll('script[data-built]').forEach((node) => node.remove());
    (structuredData ?? []).forEach((data) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(data);
      document.head.appendChild(script);
      restores.push(() => script.remove());
    });

    return () => restores.forEach((restore) => restore());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
