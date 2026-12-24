import fs from 'node:fs';
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.ktx2': 'image/ktx2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function dawnBayDevPlugin(gameDir: string): Plugin {
  const prefix = '/games/dawn-bay';
  const root = path.resolve(gameDir);

  return {
    name: 'dawn-bay-dev-static',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url?.split('?')[0];
        if (!rawUrl || (rawUrl !== prefix && !rawUrl.startsWith(`${prefix}/`))) {
          next();
          return;
        }
        if (rawUrl === prefix) {
          res.statusCode = 302;
          res.setHeader('Location', `${prefix}/`);
          res.end();
          return;
        }
        let relPath: string;
        try {
          relPath = decodeURIComponent(rawUrl.slice(prefix.length + 1));
        } catch {
          res.statusCode = 400;
          res.end('Bad Request');
          return;
        }
        if (!relPath || relPath.endsWith('/')) relPath += 'index.html';

        const filePath = path.resolve(root, relPath);
        const relative = path.relative(root, filePath);
        if (relative.startsWith('..') || path.isAbsolute(relative)) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        fs.stat(filePath, (err, stat) => {
          if (err || !stat.isFile()) {
            res.statusCode = 404;
            res.end('Not Found');
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          res.statusCode = 200;
          res.setHeader('Content-Type', MIME_TYPES[ext] ?? 'application/octet-stream');
          res.setHeader('Content-Length', stat.size);
          res.setHeader('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
          fs.createReadStream(filePath).pipe(res);
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.API_PROXY_TARGET || 'http://127.0.0.1:3000';
  const dawnBayDir = env.DAWN_BAY_DIR || path.resolve(import.meta.dirname, '../破晓海湾-部署包');

  return {
    plugins: [react(), tailwindcss(), dawnBayDevPlugin(dawnBayDir)],
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api': proxyTarget,
        '/uploads': proxyTarget,
        '/ws': {
          target: proxyTarget,
          ws: true,
        },
      },
    },
  };
});
