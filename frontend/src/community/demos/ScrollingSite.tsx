import { useRef } from 'react';
import { trackEvent } from '../../analytics';
import type { WorkItem } from '../../content/communityContent';
import { clamp01, prefersCalm, useScrollFrame } from '../motion';

export function ProjectLink({ item }: { item: WorkItem }) {
  return (
    <a
      href={item.url} target="_blank" rel="noopener noreferrer"
      aria-label={`${item.status === 'preview' ? 'View the preview of' : 'Visit'} ${item.name}`}
      onClick={() => trackEvent('community_work_click', { project: item.name })}
    >
      {item.status === 'preview' ? 'View the preview' : 'Visit the site'}
    </a>
  );
}

/** A full-length capture that scrolls inside its frame as the page scrolls. */
export function ScrollingSite({ item }: { item: WorkItem }) {
  const view = useRef<HTMLDivElement>(null);

  useScrollFrame(() => {
    const frame = view.current;
    const image = frame?.firstElementChild as HTMLElement | null;
    if (!frame || !image || prefersCalm()) return;
    const box = frame.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;
    const start = window.innerHeight * 0.45;
    const t = clamp01((start - box.top) / (start + box.height * 0.6));
    image.style.transform = `translateY(${-t * Math.max(0, image.offsetHeight - box.height) * 0.75}px)`;
  });

  return (
    <div className="n-win">
      <div className="n-bar" aria-hidden="true"><i /><i /><i /></div>
      <div className="n-view" ref={view}>
        <img
          src={`/images/work/${item.key}-tall.webp`} width={1080} height={3450}
          loading="lazy" decoding="async" alt={item.alt}
        />
      </div>
    </div>
  );
}
