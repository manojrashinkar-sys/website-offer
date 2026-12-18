// The same runtime for the development server.
import { Fragment, jsxDEV as reactJsxDev } from 'react/jsx-dev-runtime';
import { localise } from './jsx-runtime';

type Make = (type: unknown, props: Record<string, unknown>, ...rest: unknown[]) => unknown;
export const jsxDEV: Make = (type, props, ...rest) => (reactJsxDev as Make)(type, localise(type, props), ...rest);
export { Fragment };
