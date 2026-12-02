import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { devvit } from '@devvit/start/vite';

const devvitAssetBustPlugin = (): Plugin => {
  const stamp = Date.now().toString(36);
  return {
    name: 'devvit-asset-bust',
    transformIndexHtml(html) {
      return html.replace('</head>', `  <meta name="build-stamp" content="${stamp}" />\n  </head>`);
    },
    generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === 'chunk') {
          chunk.code = `${chunk.code}\n/* build:${stamp} */`;
        } else if (chunk.type === 'asset' && typeof chunk.source === 'string') {
          if (chunk.fileName.endsWith('.css')) {
            chunk.source = `${chunk.source}\n/* build:${stamp} */`;
          } else if (chunk.fileName.endsWith('.html')) {
            chunk.source = chunk.source.replace(
              '</head>',
              `  <meta name="build-stamp" content="${stamp}" />\n  </head>`
            );
          }
        }
      }
    },
  };
};

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    devvitAssetBustPlugin(),
    devvit({
      client: {
        build: {
          sourcemap: false,
        },
      },
      server: {
        build: {
          sourcemap: false,
          minify: true,
        },
      },
    }),
  ],
});
