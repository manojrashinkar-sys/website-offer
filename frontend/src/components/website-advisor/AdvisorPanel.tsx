import { useCallback, useEffect, useRef, useState } from 'react';
import { trackEvent } from '../../analytics';
import { config } from '../../config';
import { whatsappLink } from '../../utils/whatsapp';
import {
  bestFaqAnswer, faqCategories, listedFaqs, getFaq, inferBrief, recommend, searchFaqs,
  type FaqItem, type Recommendation, type RecommendationAnswers,
} from '../../lib/advisor/engine';
import { buildSummary, summaryMessage, type LeadSummary } from '../../lib/advisor/leadSummary';
import { customQuestionsRemaining, LIMITS, recordCustomQuestion } from '../../lib/advisor/session';
import roadmap from '../../data/roadmap.json';
import technologies from '../../data/technologies.json';
import LazyCardStudio from '../../card-kit/LazyCardStudio';
import { useVoice } from '../../hooks/useVoice';
import { addWords, isMarathi, tr, useLang } from '../../i18n/core';
import { englishWords, gloss } from '../../i18n/gloss';
import Icon from '../Icon';

type Block =
  | { kind: 'advisor'; text: string; id: string }
  | { kind: 'visitor'; text: string; id: string }
  | { kind: 'faq-list'; items: FaqItem[]; id: string }
  | { kind: 'recommendation'; value: Recommendation; answers: RecommendationAnswers; id: string }
  | { kind: 'card'; id: string }
  | { kind: 'summary'; value: LeadSummary; id: string };

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type NewBlock = DistributiveOmit<Block, 'id'>;

let blockId = 0;
const nextId = () => `b${(blockId += 1)}`;

const OPENING =
  'Hello, I am MIRA — the website assistant here.\n\nTell me about your business in a sentence ' +
  'or two and I will suggest what kind of website would suit it, and how it would be built. ' +
  'Or ask me anything — cost, domains, hosting, how long it takes.\n\n' +
  'I can also turn your photo into a greeting card, ready for WhatsApp.';

/** A greeting card, and not a business card or a card payment. */
const wantsCard = (text: string) =>
  (/\b(birthday|anniversary|greetings?|wish(es)?|photo ?card|invitation)\b/i.test(text)
    || (/\bcards?\b/i.test(text) && /\b(make|create|design|photo|picture|send)\b/i.test(text)))
  && !/\b(website|site|business card|visiting card|credit|debit|payments?|pay)\b/i.test(text);

// Quiet prompts, not a menu of buttons. Kept short so they read as examples of
// what you might type rather than a set of options you must choose between.
const SUGGESTIONS = [
  // First, because it is the question someone who has decided nothing yet
  // actually has. The rest assume a project already exists.
  { label: 'What is the first step?', faqId: 'start-what-first' },
  { label: 'What will it cost?', faqId: 'price-how' },
  { label: 'Who owns the domain?', faqId: 'domain-who-owns' },
  { label: 'How long does it take?', faqId: 'dev-how-long' },
  { label: 'Do I need a server?', faqId: 'server-need' },
  { label: 'Can it grow later?', faqId: 'scale-later' },
];

/**
 * Turns bare URLs in an answer into real links.
 *
 * Built as React elements rather than injected HTML: the text passing through
 * here includes model output, and dangerouslySetInnerHTML on model output is
 * how a prompt injection becomes a script tag. Only http and https are linked,
 * and a trailing full stop is left as punctuation rather than swallowed into
 * the href.
 */
const URL_PATTERN = /(https?:\/\/[^\s<>"')\]]+)/g;

function linkify(text: string): React.ReactNode[] {
  return text.split(URL_PATTERN).map((part, index) => {
    if (!/^https?:\/\//.test(part)) return part;
    const trailing = part.match(/[.,;:!?]+$/)?.[0] ?? '';
    const href = trailing ? part.slice(0, -trailing.length) : part;
    // A link back to this same site should not spawn a tab — that is
    // navigation, not leaving. Anything external still opens separately.
    const sameSite = href.includes(window.location.host);
    return (
      <span key={index}>
        <a
          className="advisor-link"
          href={href}
          {...(sameSite ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        >
          {href.replace(/^https?:\/\//, '')}
        </a>
        {trailing}
      </span>
    );
  });
}

/** Asking for free or cheaper work. Always the same written answer, never the model's. */
const asksForFree = (text: string) =>
  /\b(free|discounts?|no cost|without (any )?(cost|charges?|fees?))\b/i.test(text)
  && !/\b(hosting|domains?|ssl|e-?mail|servers?|database|maps?)\b/i.test(text);

const FOLLOW_UP: Record<string, string> = {
  businessType: 'What kind of business is it? Even one word helps — a shop, a clinic, a manufacturer.',
  goal: 'And what should the website mainly do for you — present the business, bring in enquiries, or show products?',
};

let answersReady = false;
/** MIRA's written answers in Marathi, fetched when she is first opened in it. */
async function loadAnswers() {
  const { answers, categories } = await import('../../i18n/mr-faq');
  const entries = { ...categories };
  Object.entries(answers).forEach(([id, [question, answer]]) => {
    const item = getFaq(id);
    if (!item) return;
    entries[item.question] = question;
    entries[item.answer] = answer;
  });
  addWords(entries);
  answersReady = true;
}

export default function AdvisorPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [blocks, setBlocks] = useState<Block[]>([{ kind: 'advisor', text: OPENING, id: nextId() }]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(customQuestionsRemaining());
  const [cooldown, setCooldown] = useState(0);
  const [brief, setBrief] = useState<RecommendationAnswers>({ features: [] });
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  // Prompts collapse away on request. On a phone they occupy a third of the
  // sheet, which is space you want back once you are reading an answer.
  const [showPrompts, setShowPrompts] = useState(true);
  const [making, setMaking] = useState(false);
  const lang = useLang();
  const [, redraw] = useState(0);

  useEffect(() => {
    if (lang === 'mr' && !answersReady) loadAnswers().then(() => redraw((n) => n + 1)).catch(() => undefined);
  }, [lang]);

  const panelRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const push = useCallback((block: NewBlock) => {
    setBlocks((current) => [...current, { ...block, id: nextId() } as Block]);
  }, []);

  useEffect(() => {
    streamRef.current?.scrollTo({ top: streamRef.current.scrollHeight, behavior: 'smooth' });
  }, [blocks, busy]);

  // Once there is something to read, the prompts fold themselves away rather
  // than waiting to be dismissed. They are an opener, not a permanent menu.
  useEffect(() => {
    if (blocks.length > 2) setShowPrompts(false);
  }, [blocks.length]);

  useEffect(() => {
    if (open && !making) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open, making]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
      if (event.key !== 'Tab') return;
      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], textarea, input') ?? [],
      ).filter((element) => element.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  /**
   * Freeze the page behind the sheet while it is open, on phones.
   *
   * This is the actual reason the panel appeared to fly upward while typing.
   * Focusing an input makes the browser scroll the document to bring it into
   * view — and it will do that even though the input is inside a fixed
   * element, because it has no way to know the element is already visible.
   * The page scrolls, and on iOS fixed elements travel with it.
   *
   * Pinning the body at its current offset removes the thing there is to
   * scroll. The offset is restored on close, so the visitor comes back to
   * exactly where they were reading.
   *
   * Phones only: on desktop the panel is a small floating card beside the
   * page, and freezing the page under it would be wrong.
   */
  useEffect(() => {
    if (!open || !window.matchMedia('(max-width: 640px)').matches) return;

    const body = document.body;
    const y = window.scrollY;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow,
    };

    body.style.position = 'fixed';
    body.style.top = `-${y}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';

    return () => {
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.width = previous.width;
      body.style.overflow = previous.overflow;
      window.scrollTo(0, y);
    };
  }, [open]);

  /**
   * Keep the sheet inside the part of the screen you can actually see.
   *
   * The panel is sized in vh, and vh does not shrink when the on-screen
   * keyboard appears — the layout viewport stays the full height of the
   * device. So on a phone the sheet kept its full height, the keyboard
   * covered the bottom of it, and the whole thing rode up off the top of the
   * screen while you were typing.
   *
   * visualViewport is the only thing that reports the region left over, so
   * the height and the bottom offset are published as custom properties and
   * the stylesheet clamps against them. When there is no keyboard the visual
   * viewport is the full height, the clamp does nothing, and the panel keeps
   * its normal 86vh.
   */
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;

    const root = document.documentElement;
    const apply = () => {
      // offsetTop is non-zero when the page itself has been scrolled up to
      // reveal a focused field; without it the sheet sits below the keyboard.
      const bottomInset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      root.style.setProperty('--advisor-vp-h', `${Math.round(vv.height)}px`);
      root.style.setProperty('--advisor-vp-bottom', `${Math.round(bottomInset)}px`);
    };

    apply();
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    return () => {
      vv.removeEventListener('resize', apply);
      vv.removeEventListener('scroll', apply);
      root.style.removeProperty('--advisor-vp-h');
      root.style.removeProperty('--advisor-vp-bottom');
    };
  }, [open]);

  const clearChat = () => {
    setBlocks([{ kind: 'advisor', text: OPENING, id: nextId() }]);
    setBrief({ features: [] });
    setDraft('');
    setShowPrompts(true);
    setShowAllFaqs(false);
    trackEvent('advisor_cleared');
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const openCard = (placement: string) => {
    setMaking(true);
    trackEvent('card_studio_opened', { placement });
  };

  const answerFaq = (item: FaqItem, echo = true) => {
    if (echo) push({ kind: 'visitor', text: item.question });
    push({ kind: 'advisor', text: item.answer });
    const follows = item.followUpQuestions.map(getFaq).filter(Boolean) as FaqItem[];
    if (follows.length) push({ kind: 'faq-list', items: follows });
    trackEvent('faq_selected', { faq_id: item.id, category: item.category });
  };

  const giveRecommendation = (answers: RecommendationAnswers) => {
    const value = recommend(answers);
    push({ kind: 'recommendation', value, answers });
    trackEvent('recommendation_completed', {
      tier: value.tier, backend: value.backendRequired,
      business_type: answers.businessType ?? 'unspecified',
    });
  };

  const topicShortcut = (topic: 'process' | 'technology') => {
    if (topic === 'process') {
      push({ kind: 'visitor', text: 'How does the development process work?' });
      push({
        kind: 'advisor',
        text:
          `A project runs through ${roadmap.length} stages, from business discovery to future scaling. ` +
          'The early ones — discovery, requirements and content — decide most of the outcome; development, ' +
          'testing, domain setup and launch follow, then handover and optional support.\n\n' +
          'Every stage is broken down here, including what we do and what you provide:\n' +
          'https://webservices.manojrashinkar.com/process',
      });
    } else {
      const core = (technologies as Array<Record<string, unknown>>).filter((t) => !t.requiresPaidInfrastructure);
      push({ kind: 'visitor', text: 'Which technologies would my website use?' });
      push({
        kind: 'advisor',
        text:
          'Most business websites need only these:\n\n' +
          core.slice(0, 5).map((t) => `${t.name} — ${t.businessBenefit}`).join('\n') +
          '\n\nServers, databases and container tooling exist for projects that genuinely need them. ' +
          'We do not add paid infrastructure unless your project actually requires it.',
      });
    }
    trackEvent('advisor_quick_action', { action: topic });
  };

  /**
   * One input, three outcomes, tried in order of cost to the visitor:
   * a known answer, then a local recommendation from what they described,
   * and only then one of their five AI questions.
   */
  const send = async (raw?: string) => {
    const text = (raw ?? draft).trim();
    if (!text || busy || cooldown > 0) return;

    push({ kind: 'visitor', text });
    setDraft('');

    // The matching below is written in English; this lets it read Marathi too.
    const sense = gloss(text);

    if (wantsCard(sense)) {
      push({ kind: 'advisor', text: 'I can make that here. Choose a photo, pick a design and add the name. Your photo stays on your device.' });
      push({ kind: 'card' });
      return;
    }

    const known = (asksForFree(sense) && getFaq('start-offer')) || bestFaqAnswer(sense);
    if (known) { answerFaq(known, false); return; }

    const inferred = inferBrief(sense);
    const merged: RecommendationAnswers = {
      businessType: inferred.answers.businessType ?? brief.businessType,
      goal: inferred.answers.goal ?? brief.goal,
      features: Array.from(new Set([...brief.features, ...inferred.answers.features])),
    };
    const enough = Boolean(
      (merged.businessType && merged.goal) ||
      merged.features.some((f) => ['login', 'payments', 'admin'].includes(f)) ||
      (merged.businessType && merged.features.length > 0),
    );

    if (inferred.answers.businessType || inferred.answers.goal || inferred.answers.features.length) {
      setBrief(merged);
      if (enough) { giveRecommendation(merged); return; }
      // Exactly one follow-up, in prose — never a list of options.
      push({ kind: 'advisor', text: FOLLOW_UP[!merged.businessType ? 'businessType' : 'goal'] });
      return;
    }

    if (remaining <= 0) {
      push({
        kind: 'advisor',
        text:
          'You have used your custom questions for this visit. I can still answer any of the common ' +
          'questions below, or you can carry on with us directly — that way you get a proper answer ' +
          'rather than a general one.',
      });
      const related = searchFaqs(sense, 3).map((match) => match.item);
      if (related.length) push({ kind: 'faq-list', items: related });
      trackEvent('ai_limit_reached');
      return;
    }

    setBusy(true);
    trackEvent('custom_ai_question');
    try {
      const response = await fetch('/api/advisor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, terms: englishWords(text), lang: isMarathi() ? 'mr' : 'en' }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as { answer?: string };
      if (!data.answer) throw new Error('empty');
      push({ kind: 'advisor', text: data.answer });
      setRemaining(recordCustomQuestion());
    } catch {
      trackEvent('ai_error');
      push({
        kind: 'advisor',
        text:
          'I cannot reach my detailed guidance just now. These may cover it — or tell me about your ' +
          'business and I will suggest a setup without needing it.',
      });
      const related = searchFaqs(sense, 3).map((match) => match.item);
      if (related.length) push({ kind: 'faq-list', items: related });
    } finally {
      setBusy(false);
      setCooldown(LIMITS.cooldownSeconds);
    }
  };

  const voice = useVoice((text, done) => {
    if (done) void send(text.slice(0, LIMITS.maxQuestionLength));
    else setDraft(text.slice(0, LIMITS.maxQuestionLength));
  });

  return (
    <>
      {open && <div className="advisor-scrim" onClick={onClose} aria-hidden="true" />}
      <div
        className={`advisor-panel ${open ? 'open' : ''}`}
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="MIRA, the website assistant"
        aria-hidden={!open}
      >
        <header className="advisor-head">
          {making && (
            <button type="button" className="advisor-back" onClick={() => setMaking(false)} aria-label="Back to the chat">
              <Icon name="arrow-right" size={17} />
            </button>
          )}
          <span className="advisor-head-text">
            <strong>{making ? 'Photo card' : 'MIRA'}</strong>
            <small>{making ? 'Made on your device' : 'Website Assistant AI'}</small>
          </span>
          {!making && blocks.length > 1 && (
            <button
              type="button"
              className="advisor-clear"
              onClick={clearChat}
              title="Start a new conversation"
            >
              <Icon name="refresh" size={14} />
              Clear
            </button>
          )}
          <button type="button" className="advisor-close" onClick={onClose} aria-label="Close MIRA">
            <Icon name="close" size={16} />
          </button>
        </header>

        {making && (
          <div className="advisor-studio">
            <LazyCardStudio placement="advisor" />
          </div>
        )}

        <div className="advisor-stream" ref={streamRef} hidden={making}>
          {blocks.map((block) => {
            if (block.kind === 'visitor') {
              return <p className="advisor-msg advisor-msg-visitor" key={block.id}>{block.text}</p>;
            }
            if (block.kind === 'advisor') {
              return (
                <div className="advisor-msg advisor-msg-bot" key={block.id}>
                  {tr(block.text).split('\n\n').map((para, index) => <p key={index}>{linkify(para)}</p>)}
                </div>
              );
            }
            if (block.kind === 'faq-list') {
              return (
                <div className="advisor-related" key={block.id}>
                  {block.items.map((item) => (
                    <button type="button" key={item.id} className="advisor-related-link" onClick={() => answerFaq(item)}>
                      {item.question}
                    </button>
                  ))}
                </div>
              );
            }
            if (block.kind === 'card') {
              return (
                <button type="button" className="advisor-open-card" key={block.id} onClick={() => openCard('advisor_reply')}>
                  <Icon name="image" size={16} />
                  Open the card maker
                </button>
              );
            }
            if (block.kind === 'recommendation') {
              const value = block.value;
              return (
                <div className="advisor-note" key={block.id}>
                  <p className="advisor-note-label">Suggested for you</p>
                  <h4>{value.websiteTypeName}</h4>
                  <p className="advisor-note-reason">{value.reason}</p>
                  <dl className="advisor-note-spec">
                    <div><dt>Architecture</dt><dd>{value.architecture}</dd></div>
                    <div><dt>Backend</dt><dd>{value.backendRequired ? 'Required' : 'Not required initially'}</dd></div>
                    <div><dt>Database</dt><dd>{value.databaseRequired ? 'Required' : 'Not required initially'}</dd></div>
                  </dl>
                  <button
                    type="button"
                    className="advisor-note-action"
                    onClick={() => {
                      const summary = buildSummary(block.answers, value);
                      push({ kind: 'summary', value: summary });
                      trackEvent('lead_summary_created', { tier: value.tier });
                    }}
                  >
                    Turn this into a summary I can send →
                  </button>
                </div>
              );
            }
            const summary = block.value;
            return (
              <div className="advisor-note" key={block.id}>
                <p className="advisor-note-label">Your requirement</p>
                <dl className="advisor-note-spec">
                  <div><dt>Business</dt><dd>{summary.businessType}</dd></div>
                  <div><dt>Main goal</dt><dd>{summary.goal}</dd></div>
                  <div><dt>Features</dt><dd>{summary.features.length ? summary.features.join(', ') : 'To be discussed'}</dd></div>
                  <div><dt>Suggested</dt><dd>{summary.recommendation.websiteTypeName}</dd></div>
                </dl>
                {config.whatsappNumber && (
                  <a
                    className="advisor-send-wa"
                    href={whatsappLink(summaryMessage(summary))}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackEvent('whatsapp_clicked', { placement: 'advisor_summary' })}
                  >
                    <Icon name="chat" size={15} />
                    Send this to us
                  </a>
                )}
              </div>
            );
          })}

          {busy && (
            <p className="advisor-typing" role="status" aria-live="polite">
              <span /><span /><span /><span className="sr-only">Thinking</span>
            </p>
          )}
        </div>

        <div className="advisor-compose" hidden={making}>
          {!showAllFaqs && !showPrompts && (
            <button
              type="button"
              className="advisor-prompts-toggle"
              onClick={() => setShowPrompts(true)}
              aria-expanded={false}
            >
              Show suggested questions
            </button>
          )}

          {!showAllFaqs && showPrompts ? (
            <div className="advisor-hints">
              <button
                type="button"
                className="advisor-hint advisor-hint-hide"
                onClick={() => setShowPrompts(false)}
                aria-label="Hide suggested questions"
              >
                Hide
              </button>
              <button type="button" className="advisor-hint advisor-hint-card" onClick={() => openCard('advisor_hint')}>
                <Icon name="image" size={13} />
                Make a photo card
              </button>
              {SUGGESTIONS.map((suggestion) => {
                const item = getFaq(suggestion.faqId);
                if (!item) return null;
                return (
                  <button type="button" key={suggestion.faqId} className="advisor-hint" onClick={() => answerFaq(item)}>
                    {suggestion.label}
                  </button>
                );
              })}
              <button type="button" className="advisor-hint" onClick={() => topicShortcut('process')}>The process</button>
              <button type="button" className="advisor-hint" onClick={() => setShowAllFaqs(true)}>
                All {listedFaqs.length} questions
              </button>
            </div>
          ) : showAllFaqs ? (
            <div className="advisor-faq-browser">
              <button type="button" className="advisor-hint" onClick={() => setShowAllFaqs(false)}>← Back</button>
              {faqCategories.map((category) => (
                <div className="advisor-faq-group" key={category}>
                  <p>{category}</p>
                  {listedFaqs.filter((item) => item.category === category).map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className="advisor-faq-link"
                      onClick={() => { setShowAllFaqs(false); answerFaq(item); }}
                    >
                      {item.question}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ) : null}

          <div className="advisor-input-row">
            <label className="sr-only" htmlFor="advisor-input">Your message</label>
            <textarea
              id="advisor-input"
              ref={inputRef}
              value={draft}
              rows={1}
              maxLength={LIMITS.maxQuestionLength}
              placeholder={voice.listening ? 'Listening…' : 'Chat with MIRA…'}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); }
              }}
            />
            {voice.supported && (
              <button
                type="button"
                className={`advisor-mic ${voice.listening ? 'is-on' : ''}`}
                aria-pressed={voice.listening}
                aria-label={voice.listening ? 'Stop listening' : 'Speak your question'}
                onClick={voice.toggle}
              >
                <Icon name="mic" size={17} />
              </button>
            )}
            <button
              type="button"
              className="advisor-send"
              disabled={!draft.trim() || busy || cooldown > 0}
              onClick={() => void send()}
              aria-label="Send"
            >
              <Icon name="arrow-up" size={17} />
            </button>
          </div>
          {voice.problem && <p className="advisor-foot-note" role="alert">{voice.problem}</p>}
          <p className="advisor-foot-note">
            {cooldown > 0
              ? `One moment — ${cooldown}s`
              : 'Guidance only, and this conversation is not saved — so nothing here reaches us. For a quotation or to start a project, message on WhatsApp or call.'}
          </p>
        </div>
      </div>
    </>
  );
}
