import { useEffect, useId, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import { trackEvent } from '../analytics';
import { getLang } from '../i18n/core';
import {
  canShareFiles, cardFileName, decodeImageFile, DESIGNS, downloadCard, renderCard, shareCard, STORY, type Crop,
} from './card.js';
import { brandFor, COLOURS, FESTIVALS, festivalGreeting, OCCASIONS, type Lang } from './presets';
import './card-studio.css';

const LANGS: [Lang, string][] = [['en', 'English'], ['mr', 'मराठी'], ['hi', 'हिन्दी']];
const START: Crop = { zoom: 1, x: 0, y: 0 };

/** Stands in until a photo is chosen, so every design can be tried first. */
function placeholder(): HTMLCanvasElement {
  const node = document.createElement('canvas');
  node.width = 1080;
  node.height = 1080;
  const ctx = node.getContext('2d');
  if (!ctx) return node;
  const ground = ctx.createLinearGradient(0, 0, 900, 1080);
  ground.addColorStop(0, '#8b93a6');
  ground.addColorStop(1, '#4b5164');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.fillStyle = '#c5cad6';
  ctx.beginPath();
  ctx.arc(540, 430, 150, 0, Math.PI * 2);
  ctx.ellipse(540, 900, 290, 265, 0, 0, Math.PI * 2);
  ctx.fill();
  return node;
}

/** Photo in, finished card out. Everything happens on the visitor's device. */
export default function CardStudio({ placement }: { placement: string }) {
  const [photo, setPhoto] = useState<CanvasImageSource | null>(null);
  const [occasion, setOccasion] = useState(OCCASIONS[0].id);
  const [festival, setFestival] = useState('');
  const [otherFestival, setOtherFestival] = useState('');
  const [lang, setLang] = useState<Lang>(getLang);
  const [design, setDesign] = useState(DESIGNS[0].id);
  const [colour, setColour] = useState(0);
  const [name, setName] = useState('');
  const [from, setFrom] = useState('');
  const [crop, setCrop] = useState(START);
  const [error, setError] = useState('');
  const [canShare] = useState(canShareFiles);
  const canvas = useRef<HTMLCanvasElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const blank = useRef<HTMLCanvasElement | null>(null);
  const drag = useRef<null | { x: number; y: number }>(null);
  const latest = useRef(0);
  const id = useId();

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    latest.current += 1;
    const mine = latest.current;
    blank.current ??= placeholder();
    // Drawn aside first: a slow first draw must never land on top of a newer one.
    const aside = document.createElement('canvas');
    const brand = brandFor(colour, DESIGNS.some((item) => item.id === design && item.light));
    const line = { ...brand.occasions.festival[lang], greet: festivalGreeting(otherFestival, festival, lang) };
    renderCard({
      photo: photo ?? blank.current, canvas: aside,
      brand: { ...brand, occasions: { ...brand.occasions, festival: { ...brand.occasions.festival, [lang]: line } } },
      occasion, lang, name, from, design, transform: crop, size: STORY,
    }).then(() => {
      if (mine !== latest.current) return;
      target.getContext('2d')?.drawImage(aside, 0, 0);
    }).catch(() => { if (mine === latest.current) setError('The card could not be drawn. Please try again.'); });
  }, [photo, occasion, festival, otherFestival, lang, design, colour, name, from, crop]);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    setError('');
    try {
      setPhoto(await decodeImageFile(chosen));
      setCrop(START);
      trackEvent('card_photo_chosen', { placement });
    } catch {
      setError('That picture could not be read. Please try another photo.');
    }
  };

  const onMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const was = drag.current;
    if (!was) return;
    const scale = event.currentTarget.width / event.currentTarget.getBoundingClientRect().width;
    const hold = (value: number) => Math.max(-900, Math.min(900, value));
    const [dx, dy] = [(event.clientX - was.x) * scale, (event.clientY - was.y) * scale];
    drag.current = { x: event.clientX, y: event.clientY };
    setCrop((now) => ({ ...now, x: hold(now.x + dx), y: hold(now.y + dy) }));
  };
  const drop = () => { drag.current = null; };

  const save = (how: 'download' | 'share') => {
    if (!canvas.current) return;
    const title = cardFileName('card', name);
    trackEvent(how === 'share' ? 'card_shared' : 'card_downloaded', { placement, occasion, design });
    if (how === 'share') void shareCard(canvas.current, title);
    else void downloadCard(canvas.current, title);
  };

  const choices = (label: string, list: [string, string][], value: string, choose: (v: string) => void) => (
    <div role="group" aria-label={label}>
      <p>{label}</p>
      <div className="ck-opts">
        {list.map(([key, text]) => (
          <button key={key} type="button" aria-pressed={key === value} onClick={() => choose(key)}>{text}</button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="ck">
      <div className="ck-grid">
        <div className="ck-view">
          <canvas
            ref={canvas} width={STORY.w} height={STORY.h} role="img" aria-label="Preview of your card"
            className={photo ? 'has-photo' : ''}
            onPointerDown={(e) => { if (photo) { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY }; } }}
            onPointerMove={onMove} onPointerUp={drop} onPointerCancel={drop}
          />
          <input ref={file} type="file" accept="image/*" hidden onChange={pick} aria-label="Photo for the card" />
          {photo && (
            <label className="ck-zoom">
              <span>Zoom. Drag the photo to move it.</span>
              <input type="range" min="1" max="3" step="0.01" value={crop.zoom} onChange={(e) => setCrop((now) => ({ ...now, zoom: Number(e.target.value) }))} />
            </label>
          )}
          <button type="button" className={photo ? 'ck-btn alt' : 'ck-btn'} onClick={() => file.current?.click()}>{photo ? 'Change photo' : 'Choose a photo'}</button>
        </div>

        <div className="ck-form">
          {choices('Occasion', OCCASIONS.map((item) => [item.id, item.label]), occasion, setOccasion)}
          {occasion === 'festival' && (
            <>
              {choices('Which festival?', FESTIVALS.map((item) => [item.id, item.label]), otherFestival.trim() ? '' : festival, (value) => { setFestival(value); setOtherFestival(''); })}
              <label htmlFor={`${id}-festival`}>Another festival</label>
              <input id={`${id}-festival`} type="text" maxLength={36} placeholder="Type its name, such as Navratri" value={otherFestival} onChange={(e) => setOtherFestival(e.target.value)} />
            </>
          )}
          {choices('Language', LANGS, lang, (value) => setLang(value as Lang))}
          {choices('Design', DESIGNS.map((item) => [item.id, item.label]), design, setDesign)}
          <div role="group" aria-label="Colour">
            <p>Colour</p>
            <div className="ck-opts ck-dots">
              {COLOURS.map((item, i) => (
                <button key={item.id} type="button" aria-label={item.label} aria-pressed={i === colour} onClick={() => setColour(i)}><i style={{ background: item.dot }} /></button>
              ))}
            </div>
          </div>
          <label htmlFor={`${id}-name`}>Name on the card</label>
          <input id={`${id}-name`} type="text" maxLength={22} value={name} onChange={(e) => setName(e.target.value)} />
          <label htmlFor={`${id}-from`}>From (your name or business)</label>
          <input id={`${id}-from`} type="text" maxLength={28} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
      </div>

      {error && <p className="ck-error" role="alert">{error}</p>}
      <div className="ck-foot">
        <div>
          <button type="button" className="ck-btn" disabled={!photo} onClick={() => save('download')}>Download card</button>
          {canShare && <button type="button" className="ck-btn alt" disabled={!photo} onClick={() => save('share')}>Share</button>}
        </div>
        <p>Your photo stays on this device. Nothing is uploaded.</p>
      </div>
    </div>
  );
}
