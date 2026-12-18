import { lazy, type ComponentType } from 'react';

type Load = () => Promise<{ default: ComponentType }>;

/** A page in its own file. Once fetched it renders at once, with no empty frame. */
function page(load: Load) {
  let Ready: ComponentType | undefined;
  const fetchPage = () => load().then((file) => { Ready = file.default; return file; });
  const Later = lazy(fetchPage);
  const Page = () => (Ready ? <Ready /> : <Later />);
  return Object.assign(Page, { fetchPage });
}

export const routes = {
  '': page(() => import('./community/pages/HomePage')),
  services: page(() => import('./community/pages/ServicesPage')),
  work: page(() => import('./community/pages/WorkPage')),
  plan: page(() => import('./community/pages/PlanPage')),
  process: page(() => import('./community/pages/ProcessPage')),
  contact: page(() => import('./community/pages/ContactPage')),
  about: page(() => import('./community/pages/AboutPage')),
  'admin/website-leads': page(() => import('./pages/AdminLeadsPage')),
};

const ADMIN = 'admin/website-leads';

/** Fetches the page behind an address, so it can appear immediately. */
export function fetchPage(address: string): Promise<unknown> {
  const key = address.replace(/^\/|\/$/g, '') as keyof typeof routes;
  return (routes[key] ?? routes['']).fetchPage();
}

/** Fetches the other public pages once the first has settled. */
export const fetchOthers = () => Promise.all(
  Object.entries(routes).filter(([key]) => key !== ADMIN).map(([, item]) => item.fetchPage()),
).catch(() => { /* They are fetched again when opened. */ });
