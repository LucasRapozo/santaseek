# SantaSeek 🎄🔍

**SantaSeek** é um jogo multiplayer de esconde-esconde natalino no navegador (estilo *"Onde Está Wally / Ache os Gatos"*), projetado para grupos grandes de **2 a 20+ jogadores** em tempo real no desktop e no celular.

A cada rodada, um jogador assume o papel de **Caçador (Seeker)** enquanto os demais **Escondidos (Hiders)** camuflam seu objeto natalino em ilustrações densas com suporte a pan & zoom precisos, habilidades de sabotagem e evento climático de Natal.

---

## Principais Funcionalidades

- **Mapas Procedurais por Seed & Sósias Vetoriais (`mapSeed`):** **3 cenários `16:9` (`1920x1080`)** — *Vila Natalina Movimentada*, *Oficina do Papai Noel* e *Estação do Expresso Polar* — compostos em `<canvas>` offscreen a partir de 10 layouts estruturais por mapa, Y-Sorting 2.5D (com personagens sempre acima das estruturas do cenário), iluminação dinâmica (`lightPoints`) e densidade configurável no Lobby (**7, 9 ou 11 sósias SVG** por prop jogável — `84`, `108` ou `132` no total).
- **Multiplayer em Tempo Real (2–20+ jogadores):** Salas com código curto (`NOEL42`), bloqueio de salas inexistentes, botão para copiar o código ou link de convite (`?room=NOEL42`), modo **Tela Cheia** durante a partida e zero dependência de login ou banco de dados.
- **Servidor Autoritativo em Cloudflare Durable Objects (`partyserver`):** Estado isolado por sala com filtragem por jogador (bloqueio total na fase `HIDING` e anonimização dos props na fase `SEEKING`), detecção de acerto e cooldown de `1s` validados no servidor.
- **Vidas do Caçador & Recuperação (`seekerLives`):** Configurável no Lobby (`1` a `5`, padrão `3`, ou `∞`). Cliques errados consomem `1` vida (encerrando a rodada ao chegar a `0`), enquanto cada **3 acertos** na rodada recuperam `+1` vida até o máximo configurado.
- **Habilidades dos Escondidos & Reações Ao Vivo:**
  - **Nevasca (`CAST_BLIZZARD`):** `1` uso por Hider **ainda escondido** por rodada (máximo `2` simultâneas na sala, `5s` de duração cobrindo `~8%` do mapa) com textura em múltiplas camadas rodopiantes obstruindo a visão do Caçador.
  - **Provocação `"HO! HO! HO!"` (`TRIGGER_TAUNT`):** Exclusiva para escondidos ainda não achados (cooldown `5s`), dispara risada do Papai Noel e animação `"HO!"` empilhada saindo de um ponto sorteado no servidor dentro de `8%` de raio (sem vazar a posição exata), rendendo `+25 pts` uma vez por rodada se sobreviver.
  - **Reações Ao Vivo:** Barra rápida de emojis (`😂`, `😱`, `🥶`, `👀`, `🎄`, `🔥`) com rate-limit de `1.5s` flutuando na tela para todos.
- **Apagão de Natal (`blackoutSeconds`):** Nos últimos `N` segundos da fase `SEEKING` (padrão `15s`, customizável até `60s` ou `0` para desativar), o mapa escurece com lanterna suave e pontos de luz cintilantes calculados dinamicamente para os objetos daquela rodada.
- **Música de Natal Independente & SFX Web Audio:** Player discreto no Header com `3` faixas natalinas (`preload="none"` para não baixar áudio antes do play + fallback automático em Web Audio API) separado dos efeitos sonoros.
- **Pódio Final Animado (`PODIUM`):** Ao concluir partidas com limite de rodadas (ou encerrar uma sessão livre), o anfitrião revela um pódio estilo Kahoot sincronizado com rufar de tambores, subida progressiva de 3º/2º/1º lugar, holofote dourado, troféu giratório e chuva contínua de confetes.
- **Eventos Dinâmicos & Easter Eggs (`MAP_EVENT`):** Durante a fase `SEEKING`, sorteios sincronizados no servidor disparam aparições natalinas e memes pelos 3 mapas (*Papai Noel no trenó*, *queda na chaminé apagando a lareira*, *Mariah e MC Teteu descongelando com áudio abafado estilo fundo de poço e ducking de trilha*, *caminhão iluminado*, *urso polar*, *Esqueceram de Mim na janela*, *Grinch espreitando*, *fumaça na locomotiva* e *balões de fala em sósias*) sem bloquear cliques.
- **Responsivo para Desktop & Mobile (`360px`+):** Suporte a gestos touch (pinça, arraste e tap sem falsos cliques), gaveta retrátil de alvos no mobile e botões com área mínima de toque de `44x44px`.

---

## Stack Técnica

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, `react-zoom-pan-pinch` |
| **Realtime Backend** | Cloudflare Workers + Durable Objects (`partyserver` + `wrangler` + `partysocket`) em `party/server.ts` |
| **Protocolo Compartilhado** | `shared/types.ts` importado pelo frontend e pelo Worker/Durable Object |
| **Áudio & Música** | Web Audio API nativa (`src/utils/sound.ts`) + `<audio preload="none">` (`src/utils/music.ts`) |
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
    HitCheck["Hitbox, Vidas, Cooldown 1s, Nevasca, Taunt Aleatório & Alarms"]
  end

  Seeker -- "JOIN, SEEK_CLICK (x, y)" --> Router
  Hider -- "SET_PLACEMENT, CAST_BLIZZARD, TRIGGER_TAUNT, SEND_REACTION" --> Router
  Router --> State
  Router --> HitCheck
  State --> Filter
  HitCheck --> Filter
  Filter -- "ROOM_STATE (props anonimizados) + TAUNT_TRIGGERED" --> Seeker
  Filter -- "ROOM_STATE completo + SEEK_RESULT + REACTION_BROADCAST" --> Hider
  Types -. "tipagem compartilhada" .- Clients
  Types -. "tipagem compartilhada" .- Cloudflare
```

### Máquina de Estados (`RoomPhase`)

1. **`LOBBY`:** Escolha de apelido, prop natalino e configurações da partida pelo anfitrião (mapa, tempos, modo do caçador, rodadas, vidas do caçador e duração do apagão).
2. **`HIDING`:** O Caçador vê apenas uma tela temática de espera (o mapa não é montado). Hiders posicionam seu prop, ajustam a rotação (`-45°` a `+45°`) e confirmam. Se o tempo acabar, o servidor posiciona automaticamente na margem segura `[0.06, 0.94]`.
3. **`SEEKING`:** O Caçador explora o mapa com pan/zoom e clica nos props escondidos visíveis na cena. Acertos revelam o dono; erros disparam cooldown de `1s` e consomem `1` vida. Hiders usam Nevasca, Provocação `"HO! HO! HO!"` e Reações enquanto o evento de Apagão entra nos segundos finais.
4. **`ROUND_RESULTS`:** Revela os sobreviventes em destaque dourado no mapa, calcula pontuação (incluindo bônus de sobrevivência e provocação) e exibe o placar geral.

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
- **Dica para testar multiplayer localmente:** abra **duas ou mais abas** no navegador apontando para `http://localhost:5173`. Cada aba gera seu próprio `playerId` isolado em `sessionStorage`.

### Scripts Disponíveis

- `npm run dev` — inicia Vite + Wrangler simultaneamente
- `npm run dev:client` — inicia apenas o frontend Vite
- `npm run dev:party` — inicia apenas o servidor Cloudflare Workers local (`wrangler dev --port 1999`)
- `npm run deploy:party` — publica o Worker e Durable Object na Cloudflare (`wrangler deploy`)
- `npm run typecheck` — executa verificação estrita de TypeScript no frontend e no Worker
- `npm run build` — gera o bundle de produção em `dist/`

---

## Personalizando Mapas, Props e Músicas

### 1. Como Adicionar Seus Próprios Mapas Ilustrados

Você pode adicionar qualquer ilustração (`.png`, `.webp`, `.jpg` ou `.svg`) em apenas **2 passos**:

1. **Adicione a imagem** na pasta `public/maps/`:
   ```text
   public/maps/minha-cena-natalina.webp
   ```
2. **Registre o mapa** no array `MAPS` em [`src/data/maps.ts`](src/data/maps.ts):
   ```ts
   {
     id: "minha-cena-natalina",
     name: { pt: "Praça Central de Natal", en: "Central Christmas Square" },
     description: {
       pt: "Ilustração detalhada com dezenas de personagens e barracas.",
       en: "Detailed holiday crowd scene with market stalls.",
     },
     imageUrl: "/maps/minha-cena-natalina.webp",
     aspectRatio: 1.7778, // largura / altura exata da imagem (ex: 1920 / 1080)
     difficulty: "hard",
     author: "Seu Nome",
     // Opcional: pontos de luz normalizados [0..1] para cintilar no modo Apagão
     lightPoints: [
       { x: 0.25, y: 0.32, color: "#fef08a", radius: 1.3 },
       { x: 0.72, y: 0.45, color: "#fbbf24", radius: 1.2 },
     ],
   }
   ```
   > **Importante:** informe o `aspectRatio` exato (`largura / altura`) da imagem para que a detecção de acerto e o raio das nevascas permaneçam proporcionais. Caso não informe `lightPoints`, o jogo aplica um conjunto de luzes sutis padrão automaticamente.

### 2. Como Substituir as Músicas de Fundo (`public/audio/`)

O player de música em [`src/utils/music.ts`](src/utils/music.ts) carrega as faixas sob demanda (`preload="none"`) a partir de `public/audio/`:

- `public/audio/jingle-bells-cozy.mp3`
- `public/audio/deck-the-halls-upbeat.mp3`
- `public/audio/wish-background-musicbox.mp3`

Para usar outras faixas natalinas, basta substituir os arquivos `.mp3` mantendo os mesmos nomes (ou ajustar os caminhos e títulos em `MUSIC_TRACKS` dentro de [`src/utils/music.ts`](src/utils/music.ts)). Caso um `.mp3` falhe ao carregar, o sintetizador Web Audio API entra automaticamente como fallback. O mesmo vale para efeitos sonoros opcionais em `public/audio/sfx/` (`seek-hit.mp3`, `life-lost.mp3`, `life-gain.mp3`, `ho-ho-ho.mp3`, `blizzard-wind.mp3` e `scene-switch.mp3`), todos com fallback nativo em [`src/utils/sound.ts`](src/utils/sound.ts).

### 3. Adicionando Novos Props (Opcional)

1. Salve o arquivo `.svg` (idealmente `64x64`) em `public/props/`.
2. Adicione a entrada correspondente em [`src/data/props.ts`](src/data/props.ts).

### 4. Textura Customizada da Nevasca (Opcional)

- O efeito visual da habilidade **Nevasca** usa automaticamente `/effects/blizzard-cloud.webp` (com fallback para `/effects/blizzard-cloud.png` ou CSS/SVG) renderizado em camadas concêntricas girando suavemente em sentidos opostos.
- Para personalizar a arte do vórtice, basta substituir os arquivos em `public/effects/blizzard-cloud.webp` ou `public/effects/blizzard-cloud.png` mantendo fundo transparente.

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
│   ├── audio/                 # Faixas natalinas, SFX e easter-eggs em .mp3 (carregadas sob demanda)
│   ├── effects/               # Texturas da nevasca (/effects/blizzard-cloud.webp / .png)
│   ├── events/                # Sprites dos eventos animados e troféu do Pódio Final
│   ├── maps/
│   │   ├── bases/             # Fundos base 16:9 (village, workshop, polar-station)
│   │   └── objects/           # Sprites modulares recortados por cenário
│   └── props/                 # 12 props natalinos em SVG vetorial (base para até 132 sósias)
├── src/
│   ├── components/            # Telas e overlays (Home, Lobby, InteractiveMap, MapEventsLayer, Hiding, Seeking, Results, PodiumPhase, MusicPopover, FloatingReactions)
│   ├── data/                  # Catálogo extensível de mapas (maps.ts) e props (props.ts)
│   ├── hooks/                 # useRoomConnection.ts, useCountdown.ts e useProceduralMap.ts
│   ├── i18n/                  # Dicionário PT-BR / EN e contexto React
│   ├── utils/                 # decoys, layouts/renderer procedural, código de sala e áudio
│   ├── App.tsx
│   └── index.css
├── .env.example
├── wrangler.jsonc
└── package.json
```
