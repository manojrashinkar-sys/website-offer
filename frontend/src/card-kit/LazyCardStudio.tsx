import { lazy, Suspense } from 'react';

function Unavailable() {
  return <p role="alert">The card maker could not load. Please check your connection and refresh the page.</p>;
}

/* Fetched only when someone opens it. A failed download shows a message
   instead of taking the page down with it. */
const Studio = lazy((): Promise<{ default: (props: { placement: string }) => JSX.Element }> =>
  import('./CardStudio').catch(() => ({ default: Unavailable })));

export default function LazyCardStudio({ placement }: { placement: string }) {
  return <Suspense fallback={<p role="status">Opening the card maker…</p>}><Studio placement={placement} /></Suspense>;
}
