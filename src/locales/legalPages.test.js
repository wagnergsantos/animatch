import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  generatePrivacyHtml,
  generateTermsHtml,
  generateAboutHtml,
} from '../../scripts/build-legal-pages.mjs'
import { legalContent } from './legalContent.js'

const LEGAL_FILES = ['privacidade.html', 'termos.html', 'sobre.html']
const LEGAL_LANG_SCRIPT_PATH = path.resolve(process.cwd(), 'public', 'legal-lang.js')

describe('Legal pages parity & CSP contract', () => {
  it('public/privacidade.html matches output generated from legalContent.js', () => {
    const htmlPath = path.resolve(process.cwd(), 'public', 'privacidade.html')
    const current = fs.readFileSync(htmlPath, 'utf-8').replaceAll('\r\n', '\n')
    const generated = generatePrivacyHtml().replaceAll('\r\n', '\n')
    expect(current).toBe(generated)
  })

  it('public/termos.html matches output generated from legalContent.js and has no premature AdSense wording', () => {
    const htmlPath = path.resolve(process.cwd(), 'public', 'termos.html')
    const current = fs.readFileSync(htmlPath, 'utf-8').replaceAll('\r\n', '\n')
    const generated = generateTermsHtml().replaceAll('\r\n', '\n')
    expect(current).toBe(generated)
    expect(current).not.toMatch(/AdSense/i)
  })

  it('public/sobre.html matches output generated from legalContent.js', () => {
    const htmlPath = path.resolve(process.cwd(), 'public', 'sobre.html')
    const current = fs.readFileSync(htmlPath, 'utf-8').replaceAll('\r\n', '\n')
    const generated = generateAboutHtml().replaceAll('\r\n', '\n')
    expect(current).toBe(generated)
  })

  it.each(LEGAL_FILES)('public/%s has zero inline scripts, zero on*= handlers, loads /legal-lang.js and sets aria-pressed', (file) => {
    const htmlPath = path.resolve(process.cwd(), 'public', file)
    const html = fs.readFileSync(htmlPath, 'utf-8')

    // Zero inline <script> tags (any <script> must have src= and empty body)
    const scriptMatches = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    expect(scriptMatches.length).toBeGreaterThan(0)
    for (const [, attrs, body] of scriptMatches) {
      expect(attrs).toMatch(/\bsrc=["']\/legal-lang\.js["']/i)
      expect(attrs).toMatch(/\bdefer\b/i)
      expect(body.trim()).toBe('')
    }

    // Zero inline event handlers (onclick=, onload=, etc.)
    expect(html).not.toMatch(/\son[a-z]+\s*=/i)

    // Language switch buttons expose initial aria-pressed
    expect(html).toMatch(/data-switch="pt"[^>]*aria-pressed="true"/)
    expect(html).toMatch(/data-switch="en"[^>]*aria-pressed="false"/)
    expect(html).toMatch(/data-switch="ja"[^>]*aria-pressed="false"/)
  })

  it('legalContent.js and public/privacidade.html disclose Cloudflare Web Analytics in all 3 locales', () => {
    for (const locale of ['pt-BR', 'en', 'ja']) {
      const section8 = legalContent[locale].privacy.sections[7]
      expect(section8.paragraphs.join(' ')).toContain('Cloudflare Web Analytics')
    }
    const privacyHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'public', 'privacidade.html'),
      'utf-8',
    )
    const matches = privacyHtml.match(/Cloudflare Web Analytics/g) || []
    expect(matches.length).toBeGreaterThanOrEqual(3)
  })

  it('legalContent.js and public/privacidade.html disclose international data transfers in all 3 locales', () => {
    for (const locale of ['pt-BR', 'en', 'ja']) {
      const section11 = legalContent[locale].privacy.sections[10]
      expect(section11).toBeTruthy()
      expect(section11.paragraphs.join(' ')).toMatch(/Cloudflare|Supabase/)
    }
    const privacyHtml = fs.readFileSync(
      path.resolve(process.cwd(), 'public', 'privacidade.html'),
      'utf-8',
    )
    expect(privacyHtml).toContain('11. Transferência internacional de dados')
    expect(privacyHtml).toContain('11. International Data Transfers')
    expect(privacyHtml).toContain('11. データの国際移転')
  })
})

describe('public/legal-lang.js runtime behavior', () => {
  const scriptSource = fs.readFileSync(LEGAL_LANG_SCRIPT_PATH, 'utf-8')

  function setupDom() {
    document.documentElement.lang = 'pt-BR'
    document.body.className = 'lang-pt'
    document.body.innerHTML = `
      <nav class="lang-switch">
        <button type="button" data-switch="pt" class="active" aria-pressed="true">PT-BR</button>
        <button type="button" data-switch="en" aria-pressed="false">EN</button>
        <button type="button" data-switch="ja" aria-pressed="false">日本語</button>
      </nav>
    `
  }

  function runScript() {
    vm.runInThisContext(scriptSource, { filename: 'public/legal-lang.js' })
  }

  beforeEach(() => {
    window.localStorage.clear()
    setupDom()
    vi.restoreAllMocks()
  })

  it('prefers animatch_lang over legacy animatch_language and normalizes pt-BR <-> pt', () => {
    window.localStorage.setItem('animatch_lang', 'en')
    window.localStorage.setItem('animatch_language', 'ja')

    runScript()

    expect(document.body.className).toBe('lang-en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.querySelector('[data-switch="en"]').getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelector('[data-switch="pt"]').getAttribute('aria-pressed')).toBe('false')
    expect(window.localStorage.getItem('animatch_lang')).toBe('en')
  })

  it('falls back to legacy animatch_language and migrates canonical value to animatch_lang', () => {
    window.localStorage.setItem('animatch_language', 'ja')

    runScript()

    expect(document.body.className).toBe('lang-ja')
    expect(document.documentElement.lang).toBe('ja')
    expect(window.localStorage.getItem('animatch_lang')).toBe('ja')
  })

  it('switches language on button click and persists canonical pt-BR when PT-BR is selected', () => {
    window.localStorage.setItem('animatch_lang', 'en')
    runScript()

    document.querySelector('[data-switch="pt"]').click()

    expect(document.body.className).toBe('lang-pt')
    expect(document.documentElement.lang).toBe('pt-BR')
    expect(document.querySelector('[data-switch="pt"]').getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelector('[data-switch="en"]').getAttribute('aria-pressed')).toBe('false')
    expect(window.localStorage.getItem('animatch_lang')).toBe('pt-BR')
  })

  it('does not throw when localStorage.getItem or setItem throws SecurityError', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    expect(() => runScript()).not.toThrow()
    expect(() => document.querySelector('[data-switch="en"]').click()).not.toThrow()
    expect(document.body.className).toBe('lang-en')
    expect(document.documentElement.lang).toBe('en')
  })
})
