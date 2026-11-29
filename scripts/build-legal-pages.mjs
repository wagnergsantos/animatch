import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { legalContent } from '../src/locales/legalContent.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const PRIVACY_HTML_PATH = path.join(ROOT_DIR, 'public', 'privacidade.html')

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function formatParagraph(text) {
  let html = escapeHtml(text)
  html = html.replace(
    /[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    (email) => `<a href="mailto:${email}">${email}</a>`
  )
  html = html.replace(
    /github\.com\/wagnergsantos\/animatch\/issues/g,
    '<a href="https://github.com/wagnergsantos/animatch/issues" target="_blank" rel="noopener noreferrer">github.com/wagnergsantos/animatch/issues</a>'
  )
  html = html.replace(
    /myaccount\.google\.com\/permissions/g,
    '<a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">myaccount.google.com/permissions</a>'
  )
  return html
}

const LANG_CONFIGS = [
  {
    code: 'pt',
    localeKey: 'pt-BR',
    comment: 'PT-BR',
    footer: '<p>© 2026 AniMatch • <a href="/sobre.html">Sobre</a> • <a href="/termos.html">Termos de Uso</a> • <a href="/">Início</a></p>',
  },
  {
    code: 'en',
    localeKey: 'en',
    comment: 'EN',
    footer: '<p>© 2026 AniMatch • <a href="/sobre.html">About</a> • <a href="/termos.html">Terms of Use</a> • <a href="/">Home</a></p>',
  },
  {
    code: 'ja',
    localeKey: 'ja',
    comment: 'JA',
    footer: '<p>© 2026 AniMatch • <a href="/sobre.html">AniMatchについて</a> • <a href="/termos.html">利用規約</a> • <a href="/">トップページ</a></p>',
  },
]

function renderMainBlock({ code, localeKey, comment, footer }) {
  const privacy = legalContent[localeKey]?.privacy
  if (!privacy) {
    throw new Error(`Missing privacy content for locale: ${localeKey}`)
  }

  const sectionsHtml = privacy.sections
    .map((section) => {
      const paragraphsHtml = section.paragraphs
        .map((p) => `      <p>${formatParagraph(p)}</p>`)
        .join('\n')
      return `      <h2>${escapeHtml(section.title)}</h2>\n${paragraphsHtml}`
    })
    .join('\n\n')

  return `    <!-- ${comment} -->
    <main data-lang="${code}">
      <h1>${escapeHtml(privacy.title)}</h1>
      <p class="last-updated">${escapeHtml(privacy.lastUpdated)}</p>

      <p>${formatParagraph(privacy.intro)}</p>

${sectionsHtml}

      <footer>
        ${footer}
      </footer>
    </main>`
}

export function generatePrivacyHtml() {
  const mains = LANG_CONFIGS.map(renderMainBlock).join('\n\n')

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Política de Privacidade — AniMatch</title>
  <meta name="description" content="Política de Privacidade do AniMatch: minimização de dados, armazenamento local no navegador e transparência sobre integrações." />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>
    :root {
      --bg: #0e1117;
      --card: #161b22;
      --border: #30363d;
      --text: #f0f6fc;
      --muted: #8b949e;
      --primary: #58a6ff;
    }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.6;
      margin: 0;
      padding: 2rem 1rem;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2.5rem;
    }
    a { color: var(--primary); text-decoration: none; }
    a:hover { text-decoration: underline; }
    h1, h2, h3, h4 { color: #fff; margin-top: 1.5rem; }
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .back-link { font-weight: 500; }
    .last-updated { color: var(--muted); font-size: 0.9rem; margin-bottom: 1.5rem; }
    .lang-switch {
      display: inline-flex;
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 2px;
      gap: 2px;
    }
    .lang-switch button {
      background: transparent;
      border: none;
      color: var(--muted);
      padding: 4px 10px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.82rem;
      font-weight: 600;
      transition: all 0.2s ease;
    }
    .lang-switch button.active {
      background: var(--border);
      color: #fff;
    }
    [data-lang] { display: none; }
    body.lang-pt [data-lang="pt"],
    body.lang-en [data-lang="en"],
    body.lang-ja [data-lang="ja"] { display: block; }
    ul { padding-left: 1.25rem; }
    footer { margin-top: 2.5rem; border-top: 1px solid var(--border); padding-top: 1rem; color: var(--muted); font-size: 0.9rem; }
  </style>
</head>
<body class="lang-pt">
  <div class="container">
    <div class="top-bar">
      <a href="/" class="back-link">
        <span data-lang="pt">← Voltar para o AniMatch</span>
        <span data-lang="en">← Back to AniMatch</span>
        <span data-lang="ja">← AniMatchへ戻る</span>
      </a>
      <nav class="lang-switch" aria-label="Idioma / Language">
        <button type="button" data-switch="pt" class="active">PT-BR</button>
        <button type="button" data-switch="en">EN</button>
        <button type="button" data-switch="ja">日本語</button>
      </nav>
    </div>

${mains}
  </div>

  <script>
    (function() {
      var saved = localStorage.getItem('animatch_language') || (navigator.language.startsWith('ja') ? 'ja' : navigator.language.startsWith('en') ? 'en' : 'pt');
      var lang = saved.startsWith('en') ? 'en' : saved.startsWith('ja') ? 'ja' : 'pt';
      function setLang(l) {
        document.body.className = 'lang-' + l;
        document.documentElement.lang = l === 'pt' ? 'pt-BR' : l;
        document.querySelectorAll('.lang-switch button').forEach(function(b) {
          b.classList.toggle('active', b.dataset.switch === l);
        });
        localStorage.setItem('animatch_language', l === 'pt' ? 'pt-BR' : l);
      }
      setLang(lang);
      document.querySelectorAll('.lang-switch button').forEach(function(b) {
        b.addEventListener('click', function() { setLang(b.dataset.switch); });
      });
    })();
  </script>
</body>
</html>
`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = generatePrivacyHtml()
  fs.writeFileSync(PRIVACY_HTML_PATH, html, 'utf-8')
  console.log('Generated public/privacidade.html from src/locales/legalContent.js')
}
