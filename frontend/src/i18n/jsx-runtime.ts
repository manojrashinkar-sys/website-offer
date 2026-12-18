/* React's JSX runtime with one addition: while Marathi is on, text inside real
   elements is translated as the element is created. Vite is pointed at this
   file in vite.config.ts. English pages pay for one comparison per element. */

import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from 'react/jsx-runtime';
import { find, isMarathi, tr } from './core';

type Props = Record<string, unknown>;
type Make = (type: unknown, props: Props, key?: string) => unknown;

const SPOKEN = ['aria-label', 'placeholder', 'title', 'alt'];
const isText = (child: unknown): child is string | number => typeof child === 'string' || typeof child === 'number';
const isEmpty = (child: unknown) => child === null || child === undefined || typeof child === 'boolean';

/** A sentence broken up by links or bold words is looked up whole, as "Text {0} text". */
function whole(children: unknown[]): unknown[] | null {
  const held: unknown[] = [];
  const line = children.map((child) => {
    if (isEmpty(child)) return '';
    if (isText(child)) return String(child);
    held.push(child);
    return `\u0001${held.length - 1}\u0001`;
  }).join('');
  if (!/\p{L}/u.test(line)) return null;
  let found = find(line);
  if (found === null) {
    // An icon before or after the words is not part of the sentence.
    const [, before, words, after] = line.match(/^((?:\u0001\d+\u0001|\s)*)([^]*?)((?:\u0001\d+\u0001|\s)*)$/) ?? [];
    const inner = words && words !== line ? find(words) : null;
    if (inner === null) return null;
    found = `${before}${inner}${after}`;
  }
  return found.split(/\u0001(\d+)\u0001/).map((part, i) => (i % 2 ? held[Number(part)] : part));
}

export function localise(type: unknown, props: Props): Props {
  if (!isMarathi()) return props;
  if (props.lang || props.translate === 'no') return props;
  const next: Props = { ...props };
  // Components such as Link pass their words on to an element made elsewhere,
  // so their text is translated here as well. Their other props are left alone.
  (typeof type === 'string' ? SPOKEN : ['aria-label']).forEach((name) => { if (typeof next[name] === 'string') next[name] = tr(next[name] as string); });
  const { children } = props;
  if (typeof children === 'string') {
    next.children = tr(children);
    // An option without a value takes its text as one, so the English is kept.
    if (type === 'option' && next.value === undefined) next.value = children;
  } else if (Array.isArray(children) && children.some(isText)) {
    next.children = whole(children) ?? children.map((child) => (typeof child === 'string' ? tr(child) : child));
  }
  return next;
}

export const jsx: Make = (type, props, key) => (reactJsx as Make)(type, localise(type, props), key);
export const jsxs: Make = (type, props, key) => (reactJsxs as Make)(type, localise(type, props), key);
export { Fragment };
