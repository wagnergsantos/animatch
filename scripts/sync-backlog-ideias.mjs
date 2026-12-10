import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const OUTPUT_PATH = path.resolve(process.cwd(), 'docs/backlog_ideias.md')

function extractField(body, fieldName) {
  if (!body) return '—'
  const regex = new RegExp(`\\*\\*${fieldName}:\\*\\*\\s*(.+)`, 'i')
  const match = body.replaceAll('\\n', '\n').match(regex)
  return match ? match[1].trim() : '—'
}

function escapeCell(value) {
  return String(value || '—').replaceAll('|', '\\|').replaceAll('\r', '').replaceAll('\n', ' ')
}

function main() {
  const raw = execFileSync(
    'gh',
    ['issue', 'list', '--label', 'idea', '--state', 'open', '--limit', '100', '--json', 'number,title,url,body'],
    { encoding: 'utf-8' }
  )

  const issues = JSON.parse(raw).sort((a, b) => a.number - b.number)

  const rows = issues.map((issue) => {
    const id = `[#${issue.number}](${issue.url})`
    const title = escapeCell(issue.title.replace(/^\[IDEIA\]\s*/i, ''))
    const esforco = escapeCell(extractField(issue.body, 'Esforço'))
    const deps = escapeCell(extractField(issue.body, 'Dependências'))
    const gatilho = escapeCell(extractField(issue.body, 'Gatilho'))
    return `| ${id} | ${title} | ${esforco} | ${deps} | ${gatilho} |`
  })

  const lines = [
    '# Backlog de Ideias (`label: idea`)',
    '',
    '> [!NOTE]',
    '> Arquivo gerado automaticamente por `npm run sync:ideas` (`scripts/sync-backlog-ideias.mjs`) a partir de `gh issue list --label idea`. **Não edite à mão** — a fonte primária são as GitHub Issues.',
    '',
    '**Regra de promoção:** nenhuma `[IDEIA]` entra em sprint sem critério de aceite escrito (ver [roadmap_ordem_execucao.md](./roadmap_ordem_execucao.md)).',
    '',
    '| Issue | Ideia | Esforço | Dependências | Gatilho |',
    '|---|---|---|---|---|',
    ...rows,
    '',
  ]

  fs.writeFileSync(OUTPUT_PATH, lines.join('\n'), 'utf-8')
  console.log(`Generated ${path.relative(process.cwd(), OUTPUT_PATH)} (${issues.length} ideas).`)
}

main()
