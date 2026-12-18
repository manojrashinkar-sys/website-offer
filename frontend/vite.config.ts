import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Runs the website-check function during local development, as Vercel does live. */
function localSiteCheck(): Plugin {
  return {
    name: 'local-site-check',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/site-check', (req, res) => {
        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', async () => {
          const { default: handler } = await server.ssrLoadModule('/api/site-check.ts');
          const reply = {
            status(code: number) { res.statusCode = code; return reply; },
            setHeader(name: string, value: string) { res.setHeader(name, value); },
            json(value: unknown) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); },
          };
          await handler({ method: req.method, headers: req.headers, body }, reply);
        });
      });
    },
  };
}

/** The React plugin asks for src/i18n to be bundled ahead of time in development.
    That copy would keep a language setting of its own, so it is left out. */
function oneLanguageState(): Plugin {
  return {
    name: 'one-language-state',
    apply: 'serve',
    configResolved(config) {
      const { optimizeDeps } = config;
      optimizeDeps.include = optimizeDeps.include?.filter((name) => !name.startsWith('@i18n'));
    },
  };
}

export default defineConfig({
  // Components are compiled against src/i18n, which adds the Marathi text.
  plugins: [react({ jsxImportSource: '@i18n' }), oneLanguageState(), localSiteCheck()],
  resolve: { alias: { '@i18n': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  optimizeDeps: { include: ['react/jsx-runtime', 'react/jsx-dev-runtime'] },
  server: {
    proxy: {
      // Local dev: forward API calls to the FastAPI backend.
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
