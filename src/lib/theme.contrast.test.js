import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { THEMES } from './theme.js'

const INDEX_CSS_PATH = path.resolve(process.cwd(), 'src/index.css')
const cssSource = fs.readFileSync(INDEX_CSS_PATH, 'utf8')

const REQUIRED_TOKENS = [
  '--color-bg',
  '--color-surface',
  '--color-border',
  '--color-border-strong',
  '--color-ink',
  '--color-muted',
  '--color-primary',
  '--color-primary-hover',
  '--color-primary-active',
  '--color-primary-ink',
  '--color-primary-glow',
  '--color-primary-badge-bg',
  '--color-accent',
  '--color-accent-hover',
  '--color-accent-ink',
  '--color-accent-text',
  '--color-error',
  '--color-success',
  '--color-warning',
]

const CONTRAST_PAIRS = [
  ['--color-ink', '--color-bg', 4.5],
  ['--color-ink', '--color-surface', 4.5],
  ['--color-muted', '--color-bg', 4.5],
  ['--color-muted', '--color-surface', 4.5],
  ['--color-primary', '--color-bg', 4.5],
  ['--color-primary', '--color-surface', 4.5],
  ['--color-error', '--color-bg', 4.5],
  ['--color-error', '--color-surface', 4.5],
  ['--color-success', '--color-bg', 4.5],
  ['--color-success', '--color-surface', 4.5],
  ['--color-warning', '--color-bg', 4.5],
  ['--color-warning', '--color-surface', 4.5],
  ['--color-primary-ink', '--color-primary', 4.5],
  ['--color-primary-ink', '--color-primary-hover', 4.5],
  ['--color-primary-ink', '--color-primary-active', 4.5],
  ['--color-accent-ink', '--color-accent', 4.5],
  ['--color-accent-ink', '--color-accent-hover', 4.5],
  ['--color-accent-text', '--color-bg', 4.5],
  ['--color-accent-text', '--color-surface', 4.5],
  ['--color-border-strong', '--color-bg', 3.0],
  ['--color-border-strong', '--color-surface', 3.0],
]

function extractPaletteTokens(css, paletteId) {
  const escaped = paletteId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const blockRegex = new RegExp(`\\[data-palette="${escaped}"\\]\\s*\\{([^}]*)\\}`, 'm')
  const match = css.match(blockRegex)
  if (!match) return null

  const tokens = {}
  const declRegex = /(--[\w-]+)\s*:\s*([^;]+);/g
  let m
  while ((m = declRegex.exec(match[1])) !== null) {
    tokens[m[1]] = m[2].trim()
  }
  return tokens
}

function parseHex(hex) {
  const clean = hex.trim()
  const match = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(clean)
  if (!match) {
    throw new Error(`Expected hex color (#rgb or #rrggbb), got "${hex}"`)
  }
  let value = match[1]
  if (value.length === 3) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('')
  }
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  }
}

function relativeLuminance(hex) {
  const { r, g, b } = parseHex(hex)
  const toLinear = (channel) => {
    const s = channel / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex)
  const l2 = relativeLuminance(bgHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('Theme token contract & WCAG 2.2 AA contrast', () => {
  for (const [themeId, meta] of Object.entries(THEMES)) {
    describe(`theme "${themeId}" (${meta.kind})`, () => {
      const tokens = extractPaletteTokens(cssSource, themeId)

      it('declares a [data-palette] block with all required tokens', () => {
        expect(tokens).not.toBeNull()
        for (const token of REQUIRED_TOKENS) {
          expect(tokens[token], `Missing token ${token} in ${themeId}`).toBeTruthy()
        }
      })

      it('matches declared kind luminance threshold on --color-bg', () => {
        const bgLum = relativeLuminance(tokens['--color-bg'])
        if (meta.kind === 'dark') {
          expect(bgLum).toBeLessThan(0.2)
        } else {
          expect(bgLum).toBeGreaterThan(0.5)
        }
      })

      it('meets WCAG 2.2 AA contrast minimums for every required pair', () => {
        for (const [fg, bg, minRatio] of CONTRAST_PAIRS) {
          const ratio = contrastRatio(tokens[fg], tokens[bg])
          expect(
            ratio,
            `${themeId}: ${fg} (${tokens[fg]}) on ${bg} (${tokens[bg]}) = ${ratio.toFixed(2)} < ${minRatio}`
          ).toBeGreaterThanOrEqual(minRatio)
        }
      })
    })
  }
})
