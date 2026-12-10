/**
 * Gera public/og-image.jpg (1200x630, < 300 KB) a partir de um template HTML/CSS fiel
 * à identidade visual do AniMatch.
 * Usa Playwright se instalado, ou fallback automático para Chrome/Edge headless.
 *
 * Uso: node scripts/generate-og-image.mjs
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const OUTPUT_PATH = path.join(PUBLIC_DIR, 'og-image.jpg');
const JPEG_QUALITY = 88;
const MAX_OG_SIZE_BYTES = 300 * 1024;

const MIME_BY_EXT = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function toDataUri(filename) {
  const filePath = path.join(PUBLIC_DIR, filename);
  const ext = path.extname(filename).toLowerCase();
  const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
  const base64 = fs.readFileSync(filePath).toString('base64');
  return `data:${mime};base64,${base64}`;
}

function buildHtml() {
  const logoUri = toDataUri('favicon.svg');
  const frierenUri = toDataUri('frieren-sample.webp');
  const oddtaxiUri = toDataUri('oddtaxi-sample.jpg');
  const vivyUri = toDataUri('vivy-sample.jpg');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background: #0e1a2b;
      color: #e9f1f5;
      font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

    .canvas {
      position: relative;
      width: 1200px;
      height: 630px;
      background:
        radial-gradient(640px 460px at 82% 24%, rgba(6, 182, 212, 0.22), transparent 70%),
        radial-gradient(560px 420px at 72% 84%, rgba(139, 92, 246, 0.20), transparent 72%),
        radial-gradient(500px 380px at 14% 12%, rgba(77, 168, 218, 0.14), transparent 70%),
        linear-gradient(135deg, #0b1524 0%, #0e1a2b 52%, #122136 100%);
      padding: 58px 68px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 44px;
    }

    /* Grade sutil de fundo */
    .grid-bg {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(77, 168, 218, 0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(77, 168, 218, 0.045) 1px, transparent 1px);
      background-size: 48px 48px;
      mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 40%, transparent 100%);
      pointer-events: none;
    }

    /* Moldura interna discreta */
    .frame-border {
      position: absolute;
      inset: 18px;
      border-radius: 22px;
      border: 1px solid rgba(77, 168, 218, 0.18);
      pointer-events: none;
    }

    /* Coluna esquerda: marca + copy + provedores */
    .left {
      position: relative;
      z-index: 2;
      flex: 0 0 600px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 30px;
    }

    .brand-logo {
      width: 56px;
      height: 56px;
      border-radius: 14px;
      box-shadow:
        0 10px 28px rgba(6, 182, 212, 0.25),
        0 0 0 1px rgba(77, 168, 218, 0.28);
    }

    .brand-name {
      font-size: 34px;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: #e9f1f5;
    }

    .brand-name span {
      background: linear-gradient(90deg, #06b6d4 0%, #4da8da 50%, #a78bfa 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .headline {
      font-size: 56px;
      font-weight: 800;
      line-height: 1.08;
      letter-spacing: -0.035em;
      color: #f4f9fc;
      margin-bottom: 22px;
    }

    .headline .accent {
      color: #ffc83d;
    }

    .subtitle {
      font-size: 22px;
      line-height: 1.48;
      color: #9cb2c7;
      max-width: 550px;
      margin-bottom: 36px;
      font-weight: 450;
    }

    .providers {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 10px 18px;
      border-radius: 999px;
      background: rgba(22, 37, 59, 0.88);
      border: 1px solid #294162;
      font-size: 16px;
      font-weight: 600;
      color: #e9f1f5;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
    }

    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }

    .dot-anilist { background: #02a9ff; box-shadow: 0 0 8px rgba(2, 169, 255, 0.7); }
    .dot-mal { background: #4da8da; box-shadow: 0 0 8px rgba(77, 168, 218, 0.7); }
    .dot-kitsu { background: #f75239; box-shadow: 0 0 8px rgba(247, 82, 57, 0.7); }

    /* Coluna direita: pilha de cards com match */
    .right {
      position: relative;
      z-index: 2;
      flex: 1;
      height: 500px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    /* Halo hexagonal atrás dos cards */
    .radar-halo {
      position: absolute;
      width: 410px;
      height: 410px;
      opacity: 0.22;
      pointer-events: none;
    }

    .card {
      position: absolute;
      width: 215px;
      height: 315px;
      border-radius: 18px;
      overflow: hidden;
      background: #16253b;
      border: 1.5px solid rgba(77, 168, 218, 0.32);
      box-shadow: 0 24px 50px rgba(4, 10, 20, 0.65);
    }

    .card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .card::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(11, 21, 36, 0.12) 0%, rgba(11, 21, 36, 0.04) 45%, rgba(11, 21, 36, 0.92) 100%);
    }

    .card-left {
      transform: translate(-114px, 22px) rotate(-8deg) scale(0.88);
      z-index: 1;
      opacity: 0.92;
    }

    .card-left .match-badge {
      right: auto;
      left: 12px;
    }

    .card-right {
      transform: translate(116px, 28px) rotate(8deg) scale(0.88);
      z-index: 1;
      opacity: 0.92;
    }

    .card-main {
      width: 238px;
      height: 350px;
      transform: translate(0, -8px);
      z-index: 3;
      border: 2px solid rgba(16, 185, 129, 0.55);
      box-shadow:
        0 30px 65px rgba(2, 8, 18, 0.78),
        0 0 0 1px rgba(6, 182, 212, 0.25);
    }

    .match-badge {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 4;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 14px;
      font-weight: 800;
      letter-spacing: -0.01em;
      backdrop-filter: blur(8px);
    }

    .match-top {
      background: rgba(6, 40, 32, 0.9);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.6);
      box-shadow: 0 6px 16px rgba(16, 185, 129, 0.22);
    }

    .match-high {
      background: rgba(11, 34, 54, 0.9);
      color: #38bdf8;
      border: 1px solid rgba(14, 165, 233, 0.55);
    }

    .card-footer {
      position: absolute;
      left: 14px;
      right: 14px;
      bottom: 14px;
      z-index: 4;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .tag-acclaimed {
      align-self: flex-start;
      padding: 4px 10px;
      border-radius: 6px;
      background: #ffc83d;
      color: #0e1a2b;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .card-title {
      font-size: 17px;
      font-weight: 700;
      color: #f4f9fc;
      line-height: 1.2;
    }

    .card-meta {
      font-size: 12.5px;
      color: #9cb2c7;
      font-weight: 500;
    }

    .affinity-bar {
      width: 100%;
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      overflow: hidden;
    }

    .affinity-fill {
      width: 98%;
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #06b6d4 0%, #10b981 100%);
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="grid-bg"></div>
    <div class="frame-border"></div>

    <div class="left">
      <div class="brand">
        <img class="brand-logo" src="${logoUri}" alt="AniMatch" />
        <div class="brand-name">Ani<span>Match</span></div>
      </div>

      <h1 class="headline">
        Descubra o que<br />assistir <span class="accent">agora</span>
      </h1>

      <p class="subtitle">
        Recomendações personalizadas de anime baseadas no seu gosto real, não no que é popular.
      </p>

      <div class="providers">
        <div class="pill"><span class="dot dot-anilist"></span>AniList</div>
        <div class="pill"><span class="dot dot-mal"></span>MyAnimeList</div>
        <div class="pill"><span class="dot dot-kitsu"></span>Kitsu</div>
      </div>
    </div>

    <div class="right">
      <svg class="radar-halo" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <polygon points="100,10 178,55 178,145 100,190 22,145 22,55" stroke="#06B6D4" stroke-width="1.5" />
        <polygon points="100,40 152,70 152,130 100,160 48,130 48,70" stroke="#8B5CF6" stroke-width="1.2" />
        <path d="M100 10V190 M22 55L178 145 M178 55L22 145" stroke="#4DA8DA" stroke-width="1" stroke-opacity="0.5" />
      </svg>

      <div class="card card-left">
        <span class="match-badge match-high">94% Match</span>
        <img src="${oddtaxiUri}" alt="Odd Taxi" />
      </div>

      <div class="card card-right">
        <span class="match-badge match-high">92% Match</span>
        <img src="${vivyUri}" alt="Vivy" />
      </div>

      <div class="card card-main">
        <span class="match-badge match-top">98% Match</span>
        <img src="${frierenUri}" alt="Frieren" />
        <div class="card-footer">
          <span class="tag-acclaimed">Top Afinidade</span>
          <div class="card-title">Sousou no Frieren</div>
          <div class="card-meta">Fantasia · Aventura · Drama</div>
          <div class="affinity-bar"><div class="affinity-fill"></div></div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function findSystemBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

async function renderWithPlaywright(html) {
  let playwright;
  try {
    playwright = await import('@playwright/test');
  } catch {
    return false;
  }

  let browser;
  try {
    browser = await playwright.chromium.launch();
  } catch {
    return false;
  }
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({
      path: OUTPUT_PATH,
      type: 'jpeg',
      quality: JPEG_QUALITY,
      clip: { x: 0, y: 0, width: 1200, height: 630 },
    });
  } finally {
    await browser.close();
  }
  return true;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForCdpTarget(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // Ainda inicializando
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timeout aguardando Chrome DevTools Protocol.');
}

function sendCdp(ws, id, method, params = {}) {
  return new Promise((resolve, reject) => {
    const onMessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === id) {
        ws.removeEventListener('message', onMessage);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
    ws.addEventListener('message', onMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function renderWithSystemBrowser(html) {
  const browserPath = findSystemBrowser();
  if (!browserPath) {
    throw new Error(
      'Nenhum navegador headless encontrado. Instale @playwright/test ou defina CHROME_PATH.',
    );
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'animatch-og-'));
  const htmlPath = path.join(tmpDir, 'og.html');
  const profileDir = path.join(tmpDir, 'profile');
  fs.writeFileSync(htmlPath, html, 'utf8');

  const port = await getFreePort();
  const proc = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    const wsUrl = await waitForCdpTarget(port);
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    try {
      await sendCdp(ws, 1, 'Page.enable');
      await sendCdp(ws, 2, 'Emulation.setDeviceMetricsOverride', {
        width: 1200,
        height: 630,
        deviceScaleFactor: 1,
        mobile: false,
      });

      const loaded = new Promise((resolve) => {
        const onLoad = (event) => {
          const msg = JSON.parse(event.data);
          if (msg.method === 'Page.loadEventFired') {
            ws.removeEventListener('message', onLoad);
            resolve();
          }
        };
        ws.addEventListener('message', onLoad);
      });

      await sendCdp(ws, 3, 'Page.navigate', { url: pathToFileURL(htmlPath).href });
      await loaded;
      await new Promise((r) => setTimeout(r, 150));

      const { data } = await sendCdp(ws, 4, 'Page.captureScreenshot', {
        format: 'jpeg',
        quality: JPEG_QUALITY,
        clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 },
      });

      fs.writeFileSync(OUTPUT_PATH, Buffer.from(data, 'base64'));
      await sendCdp(ws, 5, 'Browser.close').catch(() => {});
    } finally {
      ws.close();
    }
  } finally {
    proc.kill();
    await new Promise((r) => setTimeout(r, 300));
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Chrome no Windows pode manter lock temporário no perfil em %TEMP%
    }
  }
}

function readJpegDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) {
    throw new Error('Arquivo gerado não é um JPEG válido.');
  }
  let offset = 2;
  let width = 0;
  let height = 0;
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    // SOF0, SOF1, SOF2
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      height = buf.readUInt16BE(offset + 5);
      width = buf.readUInt16BE(offset + 7);
      break;
    }
    const segLen = buf.readUInt16BE(offset + 2);
    offset += 2 + segLen;
  }
  return {
    width,
    height,
    bytes: buf.length,
    sizeKb: (buf.length / 1024).toFixed(1),
  };
}

async function main() {
  const html = buildHtml();
  const usedPlaywright = await renderWithPlaywright(html);
  if (!usedPlaywright) {
    await renderWithSystemBrowser(html);
  }

  const { width, height, bytes, sizeKb } = readJpegDimensions(OUTPUT_PATH);
  if (width !== 1200 || height !== 630) {
    throw new Error(`Dimensões inesperadas em og-image.jpg: ${width}x${height}`);
  }
  if (bytes >= MAX_OG_SIZE_BYTES) {
    throw new Error(`og-image.jpg excede 300 KB (${sizeKb} KB).`);
  }
  console.log(
    `Gerado ${path.relative(ROOT_DIR, OUTPUT_PATH)} (${width}x${height}, ${sizeKb} KB)`,
  );
}

await main();
