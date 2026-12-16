# SantaSeek 🎄🔍

**SantaSeek** é um jogo multiplayer de esconde-esconde natalino no navegador (estilo *"Onde Está Wally / Ache os Gatos"*), projetado para grupos grandes de **2 a 20+ jogadores** em tempo real.

A cada rodada, um jogador assume o papel de **Caçador (Seeker)** enquanto os demais **Escondidos (Hiders)** camuflam seu objeto natalino em ilustrações densas com suporte a pan & zoom precisos.

---

## Principais Funcionalidades

- **Multiplayer em Tempo Real (2–20+ jogadores):** Salas com código curto (`NOEL42`) e link de convite (`?room=NOEL42`), sem necessidade de login ou banco de dados.
- **Servidor Autoritativo Anti-Cheat:** Durante a fase `SEEKING`, o servidor PartyKit **nunca** envia ao cliente do Caçador as coordenadas `(x, y)` dos objetos ainda escondidos.
- **Coordenadas Normalizadas + Pan & Zoom Precisos:** Todo posicionamento usa o intervalo `[0, 1]` relativo à imagem, diferenciando arraste (`>= 6px`) de clique (`< 6px`) em qualquer resolução ou nível de zoom (`0.9x` a `6x`).
- **Cooldown Anti-Spam & Detecção Justa:** Distância euclidiana ajustada pelo `aspectRatio` do mapa no servidor, com cooldown de `1s` a cada clique errado.
- **Modo Espectador Ao Vivo:** Hiders já escondidos acompanham em tempo real todos os cliques e pings do Caçador no mapa.
- **12 Props Vetoriais + 2 Mapas Ricos Out-of-the-Box:** *Vila Natalina Movimentada* e *Oficina do Papai Noel* em SVG vetorial denso, além de catálogo extensível para imagens próprias.
- **Áudio Web Audio API + Neve Opcional + i18n (PT-BR / EN):** Efeitos sonoros sintetizados sem arquivos pesados, neve em `<canvas>` desativável e troca instantânea de idioma.

---

## Stack Técnica

| Camada | Tecnologias |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, `react-zoom-pan-pinch` |
| **Realtime Backend** | PartyKit (`partykit` + `partysocket`) em `party/server.ts` com estado em memória |
| **Protocolo Compartilhado** | `shared/types.ts` importado pelo frontend e pelo servidor PartyKit |
| **Áudio** | Web Audio API nativa (`src/utils/sound.ts`) |
| **Deploy Target** | Frontend na **Vercel** (`VITE_PARTYKIT_HOST`) + Realtime no **PartyKit Cloud** |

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

  subgraph Party["PartyKit Cloud — Sala Autoritativa (party/server.ts)"]
    State["Máquina de Estados: LOBBY -> HIDING -> SEEKING -> ROUND_RESULTS"]
    Filter["Filtro Anti-Cheat por Jogador"]
    HitCheck["Validação de Clique, Cooldown 1s & Timers"]
  end

  Seeker -- "JOIN, SEEK_CLICK (x, y)" --> HitCheck
  Hider -- "JOIN, SET_PLACEMENT, CONFIRM_PLACEMENT" --> State
  State --> Filter
  HitCheck --> Filter
  Filter -- "ROOM_STATE (apenas achados na fase SEEKING)" --> Seeker
  Filter -- "ROOM_STATE completo + SEEK_RESULT pings" --> Hider
  Types -. "tipagem compartilhada" .- Clients
  Types -. "tipagem compartilhada" .- Party
```

### Máquina de Estados (`RoomPhase`)

1. **`LOBBY`:** Escolha de apelido, prop natalino e configurações da partida pelo anfitrião (transferido automaticamente se desconectar).
2. **`HIDING`:** O Caçador vê apenas uma tela temática de espera (o mapa não é montado). Hiders posicionam seu prop, ajustam a rotação (`-45°` a `+45°`) e confirmam. Se o tempo acabar, o servidor posiciona automaticamente na margem segura `[0.06, 0.94]`.
3. **`SEEKING`:** O Caçador explora o mapa com pan/zoom e clica para encontrar os props. Acertos revelam o prop para todos com toast; erros disparam ripple vermelho e cooldown de `1s`.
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

# 4. Inicie frontend (Vite :5173) e backend realtime (PartyKit :1999) juntos
npm run dev
```

- Acesse `http://localhost:5173` no navegador.
- **Dica para testar multiplayer localmente:** abra **duas ou mais abas** no navegador apontando para `http://localhost:5173`. Cada aba gera seu próprio `playerId` isolado em `sessionStorage`, permitindo simular uma partida completa na sua máquina.

### Scripts Disponíveis

- `npm run dev` — inicia Vite + PartyKit simultaneamente
- `npm run dev:client` — inicia apenas o frontend Vite
- `npm run dev:party` — inicia apenas o servidor PartyKit (`127.0.0.1:1999`)
- `npm run typecheck` — executa verificação estrita de TypeScript no frontend e no servidor PartyKit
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
   > **Importante:** informe o `aspectRatio` exato (`largura / altura`) da imagem para que o cálculo de hit detection no servidor PartyKit permaneça perfeitamente circular em qualquer tela!

### Adicionando Novos Props (Opcional)

1. Salve o arquivo `.svg` (idealmente `64x64`) em `public/props/`.
2. Adicione a entrada correspondente em [`src/data/props.ts`](src/data/props.ts).

---

## Deploy Gratuito (PartyKit Cloud + Vercel)

### 1. Deploy do Servidor Realtime (PartyKit Cloud)

```bash
# Autentique com sua conta GitHub e publique o servidor definido em partykit.json
npx partykit deploy
```

Ao finalizar, o CLI exibirá a URL pública do seu servidor, por exemplo:
`santaseek.<seu-usuario>.partykit.dev`

### 2. Deploy do Frontend (Vercel)

1. Acesse [vercel.com](https://vercel.com) e clique em **Add New Project**, importando este repositório do GitHub.
2. Mantenha o preset **Vite** (Build Command: `npm run build`, Output Directory: `dist`).
3. Em **Environment Variables**, adicione:
   - **Name:** `VITE_PARTYKIT_HOST`
   - **Value:** `santaseek.<seu-usuario>.partykit.dev` *(sem `https://`)*
4. Clique em **Deploy**. Pronto! Compartilhe o link gerado da Vercel com seus amigos.

---

## Estrutura do Projeto

```text
santaseek/
├── party/
│   └── server.ts              # Servidor autoritativo PartyKit (estado, timers, anti-cheat)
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
├── partykit.json
└── package.json
```
