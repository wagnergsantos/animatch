import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { legalContent } from '../src/locales/legalContent.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const PRIVACY_HTML_PATH = path.join(ROOT_DIR, 'public', 'privacidade.html')
const TERMS_HTML_PATH = path.join(ROOT_DIR, 'public', 'termos.html')
const ABOUT_HTML_PATH = path.join(ROOT_DIR, 'public', 'sobre.html')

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
    links: {
      about: 'Sobre',
      privacy: 'Política de Privacidade',
      terms: 'Termos de Uso',
      home: 'Início',
    },
  },
  {
    code: 'en',
    localeKey: 'en',
    comment: 'EN',
    links: {
      about: 'About',
      privacy: 'Privacy Policy',
      terms: 'Terms of Use',
      home: 'Home',
    },
  },
  {
    code: 'ja',
    localeKey: 'ja',
    comment: 'JA',
    links: {
      about: 'AniMatchについて',
      privacy: 'プライバシーポリシー',
      terms: '利用規約',
      home: 'トップページ',
    },
  },
]

function buildFooter(pageType, links) {
  const items = []
  if (pageType !== 'about') items.push(`<a href="/sobre.html">${links.about}</a>`)
  if (pageType !== 'privacy') items.push(`<a href="/privacidade.html">${links.privacy}</a>`)
  if (pageType !== 'terms') items.push(`<a href="/termos.html">${links.terms}</a>`)
  items.push(`<a href="/">${links.home}</a>`)
  return `<p>© 2026 AniMatch • ${items.join(' • ')}</p>`
}

function renderSectionMainBlock(pageType, { code, localeKey, comment, links }) {
  const doc = legalContent[localeKey]?.[pageType]
  if (!doc) {
    throw new Error(`Missing ${pageType} content for locale: ${localeKey}`)
  }

  const sectionsHtml = doc.sections
    .map((section) => {
      const paragraphsHtml = section.paragraphs
        .map((p) => `      <p>${formatParagraph(p)}</p>`)
        .join('\n')
      return `      <h2>${escapeHtml(section.title)}</h2>\n${paragraphsHtml}`
    })
    .join('\n\n')

  const lastUpdatedHtml = doc.lastUpdated
    ? `\n      <p class="last-updated">${escapeHtml(doc.lastUpdated)}</p>`
    : ''
  const introHtml = doc.intro ? `\n\n      <p>${formatParagraph(doc.intro)}</p>` : ''
  const footer = buildFooter(pageType, links)

  return `    <!-- ${comment} -->
    <main data-lang="${code}">
      <h1>${escapeHtml(doc.title)}</h1>${lastUpdatedHtml}${introHtml}

${sectionsHtml}

      <footer>
        ${footer}
      </footer>
    </main>`
}

function wrapLegalDocument({ title, description, mains }) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <style>
    :root {
      --bg: #0e1a2b;
      --card: #16253b;
      --border: #243854;
      --text: #e9f1f5;
      --muted: #94a9be;
      --primary: #4da8da;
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
        <button type="button" data-switch="pt" class="active" aria-pressed="true">PT-BR</button>
        <button type="button" data-switch="en" aria-pressed="false">EN</button>
        <button type="button" data-switch="ja" aria-pressed="false">日本語</button>
      </nav>
    </div>

${mains}
  </div>

  <script src="/legal-lang.js" defer></script>
</body>
</html>
`
}

export function generatePrivacyHtml() {
  const mains = LANG_CONFIGS.map((cfg) => renderSectionMainBlock('privacy', cfg)).join('\n\n')
  return wrapLegalDocument({
    title: 'Política de Privacidade — AniMatch',
    description:
      'Política de Privacidade do AniMatch: minimização de dados, armazenamento local no navegador e transparência sobre integrações.',
    mains,
  })
}

export function generateTermsHtml() {
  const mains = LANG_CONFIGS.map((cfg) => renderSectionMainBlock('terms', cfg)).join('\n\n')
  return wrapLegalDocument({
    title: 'Termos de Uso — AniMatch',
    description:
      'Termos de Uso do AniMatch: condições de serviço, vínculo opcional em nuvem, idade mínima e limitações.',
    mains,
  })
}

export function generateAboutHtml() {
  const mains = LANG_CONFIGS.map((cfg) => renderSectionMainBlock('about', cfg)).join('\n\n')
  return wrapLegalDocument({
    title: 'Sobre o AniMatch — Recomendador Personalizado de Animes',
    description:
      'Conheça o AniMatch: ferramenta gratuita de análise de preferências e recomendação personalizada de animes com cálculo Bayesiano.',
    mains,
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fs.writeFileSync(PRIVACY_HTML_PATH, generatePrivacyHtml(), 'utf-8')
  fs.writeFileSync(TERMS_HTML_PATH, generateTermsHtml(), 'utf-8')
  fs.writeFileSync(ABOUT_HTML_PATH, generateAboutHtml(), 'utf-8')
  console.log(
    'Generated public/privacidade.html, public/termos.html and public/sobre.html from src/locales/legalContent.js'
  )
}
