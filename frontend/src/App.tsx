import { Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import CommunityLayout from './community/CommunityLayout';
import { useLang } from './i18n/core';
import { routes } from './pages';

// React Router keeps the scroll position across route changes, which lands
// visitors halfway down a page they have never seen. Navigations that ask to
// be scrolled somewhere specific (see useDiscussAction) opt out via state.
function ScrollToTopOnNavigate() {
  const { pathname, state } = useLocation();

  useEffect(() => {
    if (state && typeof state === 'object' && 'scrollTo' in state) return;
    // left: 0 as well as top. Anything that scrolls an element into view can
    // drag the document sideways with it, and overflow-x: hidden does not
    // prevent that — it only hides the scrollbar, so the page sits shifted
    // with nothing on screen to explain why. Resetting both on every
    // navigation means a stray horizontal offset can never outlive one page.
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, state]);

  return null;
}

/** Every address on the site. The router around it differs between the
    browser (main.tsx) and the build (entry-server.tsx). */
export default function App() {
  // Switching language redraws from here down, keeping what people have typed.
  useLang();
  const { '': Home, 'admin/website-leads': Admin, ...inner } = routes;

  return (
    <>
      <ScrollToTopOnNavigate />
      <Routes>
        <Route path="/" element={<CommunityLayout />}>
          <Route index element={<Home />} />
          {Object.entries(inner).map(([path, Page]) => <Route key={path} path={path} element={<Page />} />)}
        </Route>
        <Route path="/admin/website-leads" element={<Suspense fallback={null}><Admin /></Suspense>} />
        {/* Addresses that were shared before the sites were joined. */}
        <Route path="/development-roadmap" element={<Navigate to="/process" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
