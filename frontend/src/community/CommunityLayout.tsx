import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { config } from '../config';
import { trackEvent } from '../analytics';
import { navOrder, pages, venture } from '../content/communityContent';
import { useDiscussAction } from '../hooks/useDiscussAction';
import { generalEnquiryMessage, whatsappLink } from '../utils/whatsapp';
import { communityPath } from './routing';
import LangToggle from '../i18n/LangToggle';
import { fetchPage } from '../pages';
import Icon from '../components/Icon';
import ThemeToggle from '../components/ThemeToggle';
import ScrollProgress from '../components/ScrollProgress';
import MobileStickyActions from '../components/MobileStickyActions';
import WebsiteAdvisor from '../components/website-advisor/WebsiteAdvisor';

/**
 * One line under each drawer link. A bare list of six words makes the reader
 * guess; naming what is behind each one removes the guessing.
 */
const drawerHints: Record<string, string> = {
  home: 'Overview of what we do',
  about: 'How we work, and who you deal with',
  services: 'Websites, applications, redesigns, hosting',
  work: 'Projects we are permitted to show',
  plan: 'Pages, features and what decides the price',
  process: 'The six stages of a project',
  contact: 'Start a conversation',
};

/**
 * Shell for the Web Services site.
 *
 * The offer page's header carries section jump-links for a single long page,
 * which is the wrong shape here — this is six separate pages, so it needs
 * real page navigation with a current-page state. Everything below the nav
 * (tokens, buttons, theme, assistant) is shared with the rest of the site.
 */
export default function CommunityLayout() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const discuss = useDiscussAction('community_header');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Never carry an open drawer across a page change.
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  // The first page was already on screen as HTML, so only later ones animate in.
  const landed = useRef(location.pathname);
  useEffect(() => {
    if (location.pathname !== landed.current) delete document.documentElement.dataset.ready;
  }, [location.pathname]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    toggleRef.current?.focus();
  }, []);

  // Lock the page behind the drawer, close on Escape, and keep Tab inside it.
  useEffect(() => {
    if (!menuOpen) return;

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const focusables = () =>
      Array.from(
        drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
      ).filter((element) => element.offsetParent !== null);

    focusables()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== 'Tab') return;

      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [menuOpen, closeMenu]);

  /**
   * Navigate through the View Transitions API where the browser has it.
   *
   * The browser takes a snapshot of the old page and the new one and
   * interpolates between them, so the change is a genuine transition rather
   * than one thing disappearing while another appears. flushSync is required:
   * the callback has to leave the DOM in its final state before it returns,
   * and React would otherwise batch the update until afterwards.
   *
   * Where the API is missing the handler does nothing at all and the link
   * behaves normally, falling back to the CSS fade.
   */
  const withViewTransition = (to: string) => (event: React.MouseEvent) => {
    const start = (document as Document & {
      startViewTransition?: (cb: () => void) => void;
    }).startViewTransition;
    // Never hijack a modified click — that is the visitor asking for a new tab.
    if (!start || event.defaultPrevented || event.button !== 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (to === location.pathname) return;
    event.preventDefault();
    const go = () => { start.call(document, () => { flushSync(() => navigate(to)); }); };
    fetchPage(to).then(go, go);
  };

  const year = new Date().getFullYear();

  return (
    <div className="offer-page nx">
      <ScrollProgress />
      <a className="skip-link" href="#main">Skip to content</a>

      <header className={`n-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="n-w">
          <NavLink className="n-logo" to={communityPath('home')} aria-label={`${venture.branch} — home`}>
            <i aria-hidden="true" />
            {venture.branch}
          </NavLink>

          <nav className="n-nav" aria-label="Site pages">
            {navOrder.map((key) => (
              <NavLink
                key={key}
                to={communityPath(key)}
                end={key === 'home'}
                onClick={withViewTransition(communityPath(key))}
                className={({ isActive }) => (isActive ? 'active' : '')}
              >
                {pages[key].nav}
              </NavLink>
            ))}
          </nav>

          <div className="n-headacts">
            <LangToggle />
            <ThemeToggle />
            <button type="button" className="n-btn" onClick={discuss}>
              Discuss a Project
            </button>

            <button
              ref={toggleRef}
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="community-mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className={`menu-bars ${menuOpen ? 'open' : ''}`} aria-hidden="true">
                <span /><span /><span />
              </span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && <div className="mobile-nav-backdrop" onClick={closeMenu} aria-hidden="true" />}

      <div
        id="community-mobile-nav"
        className={`mobile-nav ${menuOpen ? 'open' : ''}`}
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!menuOpen}
      >
        <div className="mobile-nav-head">
          <span className="community-brand-text">
            <strong>{venture.branch}</strong>
          </span>
          <button type="button" className="mobile-nav-close" onClick={closeMenu} aria-label="Close menu">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="mobile-nav-body">
          <p className="mobile-nav-label">Pages</p>
          <div className="mobile-nav-group">
            {navOrder.map((key) => (
              <NavLink
                key={key}
                to={communityPath(key)}
                end={key === 'home'}
                className={({ isActive }) => `mobile-nav-link community-drawer-link ${isActive ? 'active' : ''}`}
              >
                <span className="community-drawer-text">
                  <strong>{pages[key].nav}</strong>
                  <small>{drawerHints[key]}</small>
                </span>
                <span className="mobile-nav-arrow" aria-hidden="true">→</span>
              </NavLink>
            ))}
          </div>

          <p className="mobile-nav-label">Language</p>
          <LangToggle variant="row" />
          <p className="mobile-nav-label">Appearance</p>
          <ThemeToggle variant="row" />
        </div>

        <div className="mobile-nav-foot">
          <button className="btn btn-primary" onClick={() => { setMenuOpen(false); discuss(); }}>
            Discuss a Project
          </button>

          <div className="mobile-nav-contact">
            {config.whatsappNumber && (
              <a
                className="mobile-nav-contact-link"
                href={whatsappLink(generalEnquiryMessage())}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  setMenuOpen(false);
                  trackEvent('promo_whatsapp_click', { placement: 'community_drawer' });
                }}
              >
                <Icon name="chat" size={16} />
                WhatsApp
              </a>
            )}
            {config.contactPhone && (
              <a
                className="mobile-nav-contact-link"
                href={`tel:${config.contactPhone}`}
                onClick={() => trackEvent('phone_click', { placement: 'community_drawer' })}
              >
                <Icon name="phone" size={16} />
                Call
              </a>
            )}
            {config.contactEmail && (
              <a className="mobile-nav-contact-link" href={`mailto:${config.contactEmail}`}>
                <Icon name="mail" size={16} />
                Email
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Keyed on the path so React remounts on navigation and the entrance
          animation runs again. Without the key the six pages would swap
          instantly, which on a site this fast reads as a flicker rather than
          a change of page. */}
      <main id="main">
        <div className="community-page-in" key={location.pathname}>
          <Suspense fallback={<div className="n-loading" />}><Outlet /></Suspense>
        </div>
      </main>

      <footer className="n-footer">
        <div className="n-w">
          <div className="n-footgrid">
            <div>
              <p className="n-logo"><i aria-hidden="true" />{venture.branch}</p>
              <p>{venture.tagline}.</p>
              {config.businessLocation && <p>{config.businessLocation}</p>}
            </div>

            <div>
              <h2>Pages</h2>
              <ul>
                {navOrder.map((key) => (
                  <li key={key}>
                    <NavLink to={communityPath(key)} end={key === 'home'}>{pages[key].nav}</NavLink>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2>Contact</h2>
              <ul>
                {config.contactEmail && (
                  <li><a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a></li>
                )}
                {config.contactPhone && (
                  <li><a href={`tel:${config.contactPhone}`}>{config.contactPhone}</a></li>
                )}
                {config.whatsappNumber && (
                  <li>
                    <a href={whatsappLink(generalEnquiryMessage())} target="_blank" rel="noopener noreferrer">
                      Chat on WhatsApp
                    </a>
                  </li>
                )}
              </ul>
            </div>

            <div>
              <h2>Elsewhere</h2>
              <ul>
                {/* Another venture, not a web-services offering. It is named
                    plainly and its status is stated on the face of the link:
                    a paid product still in development should say so before
                    someone clicks, not after. */}
                <li>
                  <a
                    href="https://quantdesk.manojrashinkar.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('quantdesk_link_click', { placement: 'community_footer' })}
                  >
                    QuantDesk
                    <small>
                      Derivatives paper trading &amp; analytics
                      <br />
                      Paid subscription · In development
                    </small>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <p className="n-copy">
            © {year} {venture.branch}. All rights reserved.
          </p>
        </div>
      </footer>

      <MobileStickyActions />
      <WebsiteAdvisor />
    </div>
  );
}
