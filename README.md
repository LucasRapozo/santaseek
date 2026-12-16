# SantaSeek 🎄🔍

Jogo multiplayer de esconde-esconde natalino no navegador (estilo *"Onde Está Wally"*), feito para grupos de 2 a 20+ jogadores em tempo real.

## Stack Técnica

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 + `lucide-react` + `react-zoom-pan-pinch`
- **Multiplayer Realtime:** PartyKit (`partykit` + `partysocket`) com servidor autoritativo em memória
- **Áudio:** Web Audio API nativa

## Como Rodar Localmente

```bash
npm install
cp .env.example .env
npm run dev
```

- Frontend Vite: `http://localhost:5173`
- Servidor PartyKit: `http://127.0.0.1:1999`

## Scripts

- `npm run dev` — inicia Vite + PartyKit simultaneamente
- `npm run dev:client` — inicia apenas o frontend
- `npm run dev:party` — inicia apenas o servidor PartyKit
- `npm run typecheck` — verifica TypeScript (`tsconfig.app.json` e `tsconfig.party.json`)
- `npm run build` — gera build de produção em `dist/`

## Arquitetura em Tempo Real (Resumo)

- **Protocolo Compartilhado (`shared/types.ts`):** Define todas as mensagens tipadas cliente ↔ servidor, constantes de hit detection e regras de pontuação.
- **Servidor Autoritativo (`party/server.ts`):** Gerencia a máquina de estados (`LOBBY → HIDING → SEEKING → ROUND_RESULTS`), timers duplos (memória + PartyKit alarm), cooldown de 1s em erros, transferência automática de host e filtragem anti-cheat por jogador (o Caçador nunca recebe coordenadas não encontradas durante `SEEKING`).

## Progresso do Desenvolvimento

- [x] Stage 0 — Bootstrap & Infraestrutura
- [x] Stage 1 — Protocolo Compartilhado & Servidor PartyKit
- [ ] Stage 2 — Catálogo de Assets (Props SVG + Mapas Iniciais)
- [ ] Stage 3 — Home, Lobby & Fluxo de Sala
- [ ] Stage 4 — Canvas Interativo & Fase `HIDING`
- [ ] Stage 5 — Fase `SEEKING`, Tempo Real & Áudio
- [ ] Stage 6 — Placar, Polimento & Documentação Final
