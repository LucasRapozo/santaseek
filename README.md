# SantaSeek 🎄🔍

**SantaSeek** é um jogo multiplayer de esconde-esconde natalino no navegador (estilo *"Onde Está Wally / Ache os Gatos"*), projetado para grupos grandes de **2 a 20+ jogadores** em tempo real.

A cada rodada, um jogador assume o papel de **Caçador (Seeker)** enquanto os demais **Escondidos (Hiders)** camuflam seu objeto natalino em ilustrações densas com suporte a pan & zoom precisos.

---

## Principais Funcionalidades

- **Multiplayer em Tempo Real (2–20+ jogadores):** Salas com código curto (`NOEL42`) e link de convite (`?room=NOEL42`), sem necessidade de login ou banco de dados.
- **Servidor Autoritativo em Cloudflare Durable Objects (`partyserver`):** Estado da sala isolado por sala com filtragem por jogador (bloqueio total na fase `HIDING` e anonimização dos props na fase `SEEKING`), além de detecção de acerto e cooldown de `1s` validados no servidor.
- **Coordenadas Normalizadas + Pan & Zoom Precisos:** Todo posicionamento usa o intervalo `[0, 1]` relativo à imagem, diferenciando arraste (`>= 6px`) de clique (`< 6px`) em qualquer resolução ou nível de zoom (`0.9x` a `6x`).
- **Modo Espectador Ao Vivo:** Hiders já escondidos acompanham em tempo real todos os cliques e pings do Caçador no mapa.
- **12 Props Vetoriais + 2 Mapas Ricos Out-of-the-Box:** *Vila Natalina Movimentada* e *Oficina do Papai Noel* em SVG vetorial denso, além de catálogo extensível para imagens próprias.
- **Áudio Web Audio API + Neve Opcional + i18n (PT-BR / EN):** Efeitos sonoros sintetizados sem arquivos pesados, neve em `<canvas>` desativável e troca instantânea de idioma.

---

## Stack Técnica

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, `react-zoom-pan-pinch` |
| **Realtime Backend** | Cloudflare Workers + Durable Objects (`partyserver` + `wrangler` + `partysocket`) em `party/server.ts` |
| **Protocolo Compartilhado** | `shared/types.ts` importado pelo frontend e pelo Worker/Durable Object |
| **Áudio** | Web Audio API nativa (`src/utils/sound.ts`) |
| **Deploy Target** | Frontend na **Vercel** (`VITE_PARTYKIT_HOST`) + Realtime na **Cloudflare Workers (Free Plan)** |

---

## Arquitetura em Tempo Real

```mermaid
flowchart LR
  subgraph Clients["Clientes no Navegador (React + Vite)"]
    Seeker["Cliente Caçador"]
    Hider["Clientes Escondidos / Espectadores"]
  end

  subgraph Protocol["Contrato Compartilhado"]
    Types["shared/types.ts"]
  end

  subgraph Cloudflare["Cloudflare Workers + Durable Objects (party/server.ts via partyserver)"]
    Router["routePartykitRequest (/parties/santa-seek-room/:room)"]
    State["Máquina de Estados: LOBBY -> HIDING -> SEEKING -> ROUND_RESULTS"]
    Filter["Filtro por Jogador (bloqueio no HIDING, anonimizado no SEEKING)"]
    HitCheck["Validação de Clique, Cooldown 1s & Alarms"]
  end

  Seeker -- "JOIN, SEEK_CLICK (x, y)" --> Router
  Hider -- "JOIN, SET_PLACEMENT, CONFIRM_PLACEMENT" --> Router
  Router --> State
  Router --> HitCheck
  State --> Filter
  HitCheck --> Filter
  Filter -- "ROOM_STATE (props anonimizados no SEEKING)" --> Seeker
  Filter -- "ROOM_STATE completo + SEEK_RESULT pings" --> Hider
  Types -. "tipagem compartilhada" .- Clients
  Types -. "tipagem compartilhada" .- Cloudflare
```

### Máquina de Estados (`RoomPhase`)

1. **`LOBBY`:** Escolha de apelido, prop natalino e configurações da partida pelo anfitrião (transferido automaticamente se desconectar).
2. **`HIDING`:** O Caçador vê apenas uma tela temática de espera (o mapa não é montado). Hiders posicionam seu prop, ajustam a rotação (`-45°` a `+45°`) e confirmam. Se o tempo acabar, o servidor posiciona automaticamente na margem segura `[0.06, 0.94]`.
3. **`SEEKING`:** O Caçador explora o mapa com pan/zoom e clica nos props escondidos visíveis na cena. Acertos revelam o dono para todos com toast; erros disparam ripple vermelho e cooldown de `1s`.
4. **`ROUND_RESULTS`:** Revela os sobreviventes em destaque dourado no mapa, calcula pontuação por tempo sobrevivido / velocidade de busca e exibe o placar geral.

---

## Como Rodar Localmente

### Pré-requisitos

- **Node.js 20+** e **npm**

### Passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/LucasRapozo/santaseek.git
cd santaseek

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente locais
cp .env.example .env

# 4. Inicie frontend (Vite :5173) e backend realtime (Wrangler :1999) juntos
npm run dev
```

- Acesse `http://localhost:5173` no navegador.
- **Dica para testar multiplayer localmente:** abra **duas ou mais abas** no navegador apontando para `http://localhost:5173`. Cada aba gera seu próprio `playerId` isolado em `sessionStorage`, permitindo simular uma partida completa na sua máquina.

### Scripts Disponíveis

- `npm run dev` — inicia Vite + Wrangler simultaneamente
- `npm run dev:client` — inicia apenas o frontend Vite
- `npm run dev:party` — inicia apenas o servidor Cloudflare Workers local (`wrangler dev --port 1999`)
- `npm run deploy:party` — publica o Worker e Durable Object na Cloudflare (`wrangler deploy`)
- `npm run typecheck` — executa verificação estrita de TypeScript no frontend e no Worker
- `npm run build` — gera o bundle de produção em `dist/`

---

## Como Adicionar Seus Próprios Mapas Ilustrados

Você pode adicionar qualquer ilustração (`.png`, `.webp`, `.jpg` ou `.svg` — como cenas densas estilo *"Where's Waldo"*) em apenas **2 passos**:

1. **Adicione a imagem** na pasta `public/maps/`:
   ```text
   public/maps/minha-cena-natalina.webp
   ```
2. **Registre o mapa** no array `MAPS` em [`src/data/maps.ts`](src/data/maps.ts):
   ```ts
   {
     id: "minha-cena-natalina",
     name: {
       pt: "Praça Central de Natal",
       en: "Central Christmas Square",
     },
     description: {
       pt: "Ilustração detalhada com dezenas de personagens e barracas.",
       en: "Detailed holiday crowd scene with market stalls.",
     },
     imageUrl: "/maps/minha-cena-natalina.webp",
     aspectRatio: 1.7778, // largura / altura exata da sua imagem (ex: 1920 / 1080)
     difficulty: "hard",
     author: "Seu Nome",
   }
   ```
   > **Importante:** informe o `aspectRatio` exato (`largura / altura`) da imagem para que o cálculo de hit detection no servidor permaneça perfeitamente circular em qualquer tela!

### Adicionando Novos Props (Opcional)

1. Salve o arquivo `.svg` (idealmente `64x64`) em `public/props/`.
2. Adicione a entrada correspondente em [`src/data/props.ts`](src/data/props.ts).

---

## Deploy Gratuito (Cloudflare Workers + Vercel)

O [`wrangler.jsonc`](wrangler.jsonc) já está configurado com `new_sqlite_classes: ["SantaSeekServer"]` em `migrations`, requisito obrigatório para rodar Durable Objects no **plano gratuito da Cloudflare**.

### 1. Deploy do Servidor Realtime (Cloudflare Workers)

```bash
# Autentique na sua conta Cloudflare
npx wrangler login

# Publique o Worker e o Durable Object (ou use: npm run deploy:party)
npx wrangler deploy
```

Ao finalizar, o Wrangler exibirá a URL pública do seu Worker, por exemplo:
`santaseek.<seu-subdominio>.workers.dev`

### 2. Deploy do Frontend (Vercel)

1. Acesse [vercel.com](https://vercel.com) e clique em **Add New Project**, importando este repositório do GitHub.
2. Mantenha o preset **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
3. Em **Environment Variables**, adicione:
   - **Name:** `VITE_PARTYKIT_HOST`
   - **Value:** `santaseek.<seu-subdominio>.workers.dev` *(sem `https://` — o `PartySocket` usa `wss://` automaticamente fora de localhost)*
4. Clique em **Deploy**. Pronto! Compartilhe o link gerado da Vercel com seus amigos.

---

## Estrutura do Projeto

```text
santaseek/
├── party/
│   └── server.ts              # Worker + Durable Object SantaSeekServer (partyserver)
├── shared/
│   └── types.ts               # Tipos, constantes e mensagens compartilhadas
├── public/
│   ├── maps/                  # Mapas ilustrados (.svg / .png / .webp)
│   └── props/                 # 12 props natalinos em SVG vetorial
├── scripts/
│   └── generate-maps.mjs      # Gerador determinístico dos mapas SVG iniciais
├── src/
│   ├── components/            # Telas e componentes (Home, Lobby, InteractiveMap, Hiding, Seeking, Results)
│   ├── data/                  # Catálogo extensível de mapas (maps.ts) e props (props.ts)
│   ├── hooks/                 # useRoomConnection.ts e useCountdown.ts
│   ├── i18n/                  # Dicionário PT-BR / EN e contexto React
│   ├── utils/                 # Gerador de código de sala e sintetizador Web Audio (sound.ts)
│   ├── App.tsx
│   └── index.css
├── .env.example
├── wrangler.jsonc
└── package.json
```
