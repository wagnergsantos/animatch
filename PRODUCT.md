# Product — AniMatch

**Atualizado em:** 12/12/2026

## Register

product (ferramenta web pública, gratuita e sem fins comerciais)

## Platform

Web SPA + PWA ([`index.html`](index.html), [`public/manifest.json`](public/manifest.json))

## Users

Fãs de anime que mantêm listas em **AniList**, **Kitsu** e/ou **MyAnimeList** (incluindo quem sincroniza múltiplas plataformas e deseja consolidá-las via modo Ensemble), além de visitantes curiosos que podem experimentar o app em **1 clique via Modo Demonstração** sem precisar de conta prévia.

## Product Purpose

Resolver a paralisia de escolha na lista **Plan to Watch / Planning**: o AniMatch analisa as obras concluídas e avaliadas do usuário, constrói um perfil de gosto estatístico e ordena os títulos planejados com maior compatibilidade real — explicando o motivo de cada recomendação.

### Capacidades Principais
- **Multi-Provedor + Ensemble:** consulta direta ao AniList (GraphQL) e Kitsu (REST v3) e ao MyAnimeList (via proxy Cloudflare `/api/mal-proxy`), com consolidação unificada quando há 2+ contas conectadas.
- **Motor Estatístico Determinístico ([`src/logic/recommender.js`](src/logic/recommender.js)):** Média Bayesiana ponderada, Lift/Especificidade de gêneros (filtrando demografias editoriais), combinação híbrida contínua gosto × comunidade, agrupamento por franquias e diversificação MMR — sem caixas-pretas.
- **Descoberta & Análise:** Assistente *"O que assistir hoje?"*, filtros por streaming/temporada/formato/ano, painel de Estatísticas, cartão compartilhável **Anime Wrapped** e tradução sob demanda de sinopses via Cloudflare Workers AI (`/api/translate`).
- **Privacidade & Nuvem Opcionais:** funciona 100% sem login (cache local em memória + IndexedDB), com conta opcional via Supabase Auth (e-mail/senha ou Google OAuth, RLS ativo, aceite 16+ e exclusão definitiva LGPD/GDPR).
- **Internacionalização & Temas:** 3 idiomas completos (`pt-BR`, `en`, `ja`) e 3 temas (`nautical-dark`, `abyss-dark`, `nautical-light`).

## Positioning

A lista de recomendações que os serviços de anime não te dão — baseada no que você realmente gostou, com matemática transparente, e não no que está apenas em alta.

## Brand Personality

Direto, moderno e feito por quem entende a cultura otaku — energético e expressivo nos acentos, limpo e legível na análise dos dados.

## Anti-references

Tabelas genéricas e densas de bancos de dados dos anos 2000, ou algoritmos opacos baseados apenas em popularidade global.

## Design Principles

- **Meu gosto, minhas regras** — o ranking reflete suas notas reais e explica o porquê de cada previsão.
- **Resposta imediata, zero atrito** — digite seu username (ou abra o Modo Demonstração) e veja recomendações em segundos, sem cadastro obrigatório.
- **Clareza sobre complexidade** — previsão de Match clara, badges de destaque objetivos e filtros práticos para decidir agora.
- **Privacidade por padrão** — zero cookies de rastreamento, listas públicas só sobem para a nuvem com vínculo explícito e dados locais/nuvem podem ser apagados a qualquer momento.

## Accessibility & Inclusion

Conformidade com **WCAG 2.2 Nível AA** e a **LBI (Lei Brasileira de Inclusão — Lei 13.146/2015)**:
- Contraste mínimo validado automaticamente no CI ([`src/lib/theme.contrast.test.js`](src/lib/theme.contrast.test.js): ≥ `4.5:1` texto normal/status, ≥ `3.0:1` bordas fortes) em todas as paletas.
- Navegação completa por teclado (`:focus-visible`, `radiogroup` com setas no `ThemePicker`, trap de foco e retorno de foco via [`useModalFocusTrap.js`](src/hooks/useModalFocusTrap.js)).
- Suporte a `prefers-reduced-motion`, semântica ARIA e `role="img"` + `aria-label` descritivo no canvas do Wrapped.
