import type { ReactNode } from 'react';
import { trackEvent } from '../analytics';
import { config } from '../config';
import { useDiscussAction } from '../hooks/useDiscussAction';
import { whatsappLink } from '../utils/whatsapp';
import { intro } from './messages';

export function DiscussButton({ placement }: { placement: string }) {
  const discuss = useDiscussAction(placement);
  return <button type="button" className="n-btn" onClick={discuss}>Discuss a Project</button>;
}

interface WhatsAppProps {
  page: string;
  placement: string;
  /** Replaces the blank prompts in the message, e.g. with a visitor's choices. */
  details?: string[];
  children?: ReactNode;
}

/** Renders nothing until a WhatsApp number is configured. */
export function WhatsAppButton({ page, placement, details, children = 'WhatsApp' }: WhatsAppProps) {
  if (!config.whatsappNumber) return null;
  return (
    <a
      className="n-btn alt"
      href={whatsappLink(intro(page, details))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('promo_whatsapp_click', { placement })}
    >
      {children}
    </a>
  );
}

/** The red band that ends every page except Contact. */
export function ClosingBand({ page, heading, body }: { page: string; heading: string; body: string }) {
  return (
    <section className="n-end">
      <div className="n-w">
        <h2>{heading}</h2>
        <div>
          <p>{body}</p>
          <div className="n-acts">
            <DiscussButton placement={`community_${page}`} />
            <WhatsAppButton page={page} placement={`community_${page}_cta`} />
          </div>
        </div>
      </div>
    </section>
  );
}

/** Heading block for the inner pages. The red line draws itself in. */
export function PageTop({ heading, lead, children }: { heading: string; lead: string; children?: ReactNode }) {
  return (
    <section className="n-top">
      <div className="n-w">
        <h1>{heading}</h1>
        <svg className="n-scribble" viewBox="0 0 420 26" fill="none" aria-hidden="true">
          <path pathLength={1} d="M4 16C90 4 190 4 300 9c44 2 84 5 112 3-70 0-150 3-214 11" />
        </svg>
        <p>{lead}</p>
        {children}
      </div>
    </section>
  );
}
