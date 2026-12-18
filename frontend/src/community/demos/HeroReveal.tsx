import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { pages } from '../../content/communityContent';
import { DiscussButton } from '../Actions';
import { prefersCalm } from '../motion';

/**
 * One hero drawn twice, as a pencil sketch and as the finished site, with a
 * slider between them. The sketch traces the real screenshot underneath it, so
 * the two line up wherever the slider stops.
 */
export default function HeroReveal() {
  const hero = useRef<HTMLElement>(null);
  const grip = useRef<HTMLButtonElement>(null);
  const at = useRef(60);
  const frame = useRef(0);

  const set = (value: number) => {
    const root = hero.current;
    const handle = grip.current;
    if (!root || !handle) return;
    at.current = Math.max(0, Math.min(100, value));
    root.style.setProperty('--x', `${at.current}%`);
    handle.setAttribute('aria-valuenow', String(Math.round(at.current)));
    // Keep the handle on screen when the line itself is at an edge.
    const half = handle.offsetWidth / 2 + 8;
    const px = (at.current / 100) * root.clientWidth;
    handle.style.marginLeft = `${Math.max(half - px, Math.min(0, root.clientWidth - half - px))}px`;
  };
  const stop = () => cancelAnimationFrame(frame.current);

  useEffect(() => {
    const wide = window.innerWidth > 900;
    const rest = wide ? 68 : 56;
    const onResize = () => set(at.current);
    window.addEventListener('resize', onResize);
    set(rest);

    // Sweep once on arrival so the idea is clear before anyone touches it.
    if (!prefersCalm()) {
      const from = 96;
      const turn = wide ? 44 : 8;
      const start = performance.now() + 350;
      const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
      set(from);
      const run = (now: number) => {
        const t = (now - start) / 1000;
        if (t >= 2.6) { set(rest); return; }
        if (t >= 1.5) set(turn + (rest - turn) * ease((t - 1.5) / 1.1));
        else if (t > 0) set(from + (turn - from) * ease(t / 1.5));
        frame.current = requestAnimationFrame(run);
      };
      frame.current = requestAnimationFrame(run);
    }
    return () => { stop(); window.removeEventListener('resize', onResize); };
  }, []);

  const onDown = (event: PointerEvent<HTMLButtonElement>) => {
    stop();
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || !hero.current) return;
    const box = hero.current.getBoundingClientRect();
    set(((event.clientX - box.left) / box.width) * 100);
  };
  const onKey = (event: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4 };
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 100
      : step[event.key] ? at.current + step[event.key] : null;
    if (next === null) return;
    event.preventDefault();
    stop();
    set(next);
  };

  const { heading, lead } = pages.home;

  return (
    <section className="n-hero" ref={hero}>
      <div className="n-layer n-draft n-lite">
        <div className="n-w n-hgrid">
          <div>
            <h1>{heading}</h1>
            <p className="n-sub">{lead}</p>
            <div className="n-acts">
              <DiscussButton placement="community_home" />
              <a className="n-btn alt" href="#try">Try it yourself</a>
            </div>
          </div>
          <div className="n-mock" aria-hidden="true">
            <div className="n-bar"><i /><i /><i /></div>
            <svg viewBox="0 0 1440 900" fill="none" stroke="#12141a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M64 10h94v68H64zM64 10l94 68M158 10L64 78" />
              <path d="M453 45h88M574 45h57M663 45h37M733 45h66" />
              <rect x="1094" y="22" width="204" height="44" rx="22" />
              <rect x="1306" y="22" width="70" height="44" rx="22" />
              <rect x="64" y="116" width="224" height="29" rx="14" />
              <path strokeWidth="46" stroke="#b9bdc8" strokeLinecap="butt" d="M66 211h648M66 297h574M66 391h416M66 477h490" />
              <path d="M64 568h720M64 601h264M64 646h344" />
              <rect x="64" y="691" width="204" height="48" rx="24" />
              <rect x="280" y="691" width="228" height="48" rx="24" />
              <path stroke="#b9bdc8" d="M857 485l165 291M1022 485L857 776M1035 453l164 291M1199 453l-164 291M1211 472l165 292M1376 472l-165 292" />
              <rect x="857" y="485" width="165" height="291" rx="12" />
              <rect x="1035" y="453" width="164" height="291" rx="12" />
              <rect x="1211" y="472" width="165" height="292" rx="12" />
              <g stroke="#d41f38" strokeWidth="5">
                <path d="M44 668q240-28 486 4 12 44-4 88-250 24-480-2-16-42-2-90M300 852q-16-40 4-84M290 788l15-21 17 19" />
                <path d="M1010 330q-60 24-70 120M926 426l13 27 19-22" />
              </g>
              <g stroke="none" className="n-hand" fontSize="40">
                <text x="322" y="852">make these easy to tap</text>
                <text x="1022" y="336">show the work here</text>
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Ignores the pointer, so clicks on these look-alike buttons land on the
          real ones directly underneath. */}
      <div className="n-layer n-final" aria-hidden="true">
        <div className="n-w n-hgrid">
          <div>
            <p className="n-h1">{heading}</p>
            <p className="n-sub">{lead}</p>
            <div className="n-acts">
              <span className="n-btn">Discuss a Project</span>
              <span className="n-btn alt">Try it yourself</span>
            </div>
          </div>
          <div className="n-mock">
            <div className="n-bar"><i /><i /><i /></div>
            <img src="/images/work/rbads-desktop.webp" width={1440} height={900} alt="" />
          </div>
        </div>
      </div>

      <div className="n-split">
        <button
          ref={grip}
          type="button"
          className="n-grip"
          role="slider"
          aria-label="Reveal the finished website"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={60}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onKeyDown={onKey}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M8 6l-6 6 6 6M16 6l6 6-6 6" />
          </svg>
          Drag
        </button>
      </div>
    </section>
  );
}
