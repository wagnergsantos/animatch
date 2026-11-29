import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect } from 'vitest'
import { generatePrivacyHtml } from '../../scripts/build-legal-pages.mjs'

describe('Legal pages parity', () => {
  it('public/privacidade.html matches output generated from legalContent.js', () => {
    const htmlPath = path.resolve(process.cwd(), 'public', 'privacidade.html')
    const current = fs.readFileSync(htmlPath, 'utf-8').replaceAll('\r\n', '\n')
    const generated = generatePrivacyHtml().replaceAll('\r\n', '\n')
    expect(current).toBe(generated)
  })
})
