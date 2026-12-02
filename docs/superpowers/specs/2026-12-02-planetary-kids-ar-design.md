# PlanetarySystemGO Kids — Design

Data: 2026-12-02 · Estado: proposta para aprovação

## 1. Intenção e porquê

O jogo web atual (pasta `webview/`) é jogado por turmas do 1.º/2.º ciclo (7–12 anos) ao ar livre, enquanto a app nativa não existe. A jogabilidade falha: os planetas posicionam-se por GPS, cujo erro (5–15 m) é da ordem de grandeza do espaço de jogo (recreios de ~30 m de diâmetro), e é preciso chegar a < 5 m de um ponto que "salta". Além disso:

- As velocidades de órbita atuais são impossíveis de apanhar: `speed × 10⁶` graus/s dá 15–30 °/s, ou seja, Neptuno a 110 m de raio desloca-se a ~57 m/s. E os planetas exteriores andam mais depressa do que os interiores (ao contrário da realidade).
- Todos os planetas começam alinhados no ângulo 0.
- O tracker obriga a seguir a ordem Sol → Neptuno.
- As descrições são parágrafos de enciclopédia; a UI (modal cinzento, botões pequenos) não foi pensada para crianças.

Objetivo: um jogo infantil, com mascote, em que as crianças **andam fisicamente pelo recreio até planetas que se movem nas suas órbitas e apanham-nos**, respondendo depois à pergunta do planeta. As perguntas mantêm-se iguais às atuais.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Apanhar planetas em movimento tem de ser fiável num espaço de 20–40 m: o planeta que a criança vê é onde o apanha.
- Visual e linguagem para 7–12 anos, com uma mascote que guia todo o jogo.
- Jogável por grupos de 3–4 crianças com um telemóvel Samsung/Android por grupo, ~20–30 min.
- Sem montagem complicada: o professor marca o centro (o Sol) e escolhe o tamanho do espaço.
- Manter todas as perguntas/respostas atuais tal como estão.

**Não-objetivos (v1)**
- iPhone/Safari (não suporta WebXR AR). Mostra um ecrã amigável a explicar.
- Ranking entre equipas em tempo real / servidor / backoffice.
- Sincronizar a posição dos planetas entre equipas (cada equipa tem o seu sistema solar).
- Alterar a app React Native (continuará a funcionar com a versão antiga; ligar a nova é um passo à parte).

**Anti-objetivos (falhou mesmo que "funcione")**
- Crianças a correr de olhos no ecrã e a magoarem-se → planetas lentos, avisos da mascote, limite do espaço.
- Uma criança que erra sente-se castigada ou fica bloqueada.
- O professor precisa de mais de ~3 minutos ou de conhecimentos técnicos para preparar.

## 3. Restrições

- Web estático em GitHub Pages (HTTPS, obrigatório para câmara/WebXR). Sem build step obrigatório.
- Chrome (ou Samsung Internet) em Android com ARCore — WebXR `immersive-ar` + `hit-test` + `dom-overlay`.
- Luz solar forte: UI de alto contraste, letra grande.
- Telemóveis de gama média: poucos polígonos, texturas ≤ 512 px.

## 4. Abordagens consideradas

| Abordagem | Prós | Contras |
|---|---|---|
| **A. WebXR com rastreio do espaço (escolhida)** | Precisão ao centímetro; planeta visto = planeta apanhado, mesmo com alguma deriva | Só Android/Chrome |
| B. GPS melhorado (escala ao espaço, raio 8–10 m, filtro, radar) | Funciona em qualquer telemóvel | Erro do GPS ≈ tamanho do espaço; continua a falhar |
| C. QR codes fixos por planeta | Muito fiável, iPhone incluído | Planetas parados — perde a essência de "ir ao encontro" do planeta em órbita |
| D. App nativa ARKit/ARCore | Melhor qualidade, iPhone | É o caminho da app, que ainda não existe |

Escolhida A pelo utilizador; as escolas usam Samsungs.

## 5. Experiência (UX)

### Mascote
**Astro** — pequeno extraterrestre astronauta original (SVG desenhado de raiz, várias expressões: acenar, feliz, a pensar, a animar, festa). Fala por balões curtos (máx. ~12 palavras) com botão 🔊 que lê em voz alta (Speech Synthesis, `pt-PT`). Nome e aspeto podem ser trocados.

**História:** "Uma tempestade solar soltou os planetas! Eles estão a fugir nas órbitas. Ajuda-me a apanhá-los e a pô-los no sítio!"

### Fluxo
1. **Início** — Astro acena, botão grande "JOGAR". Link discreto "Sou professor".
2. **Equipa** — nome da equipa (sugestões divertidas pré-preenchidas, ex.: "Os Foguetões") e cor. Escolher tamanho do espaço: Pequeno 20 m / Médio 30 m / Grande 40 m (substitui X1/X2/X3/X5).
3. **Pôr o Sol** — entra em AR; Astro: "Vai até ao centro e aponta para o chão". Aparece um alvo no chão (hit-test); a equipa toca para pôr o Sol no centro marcado pelo professor. As órbitas acendem-se no chão e os 8 planetas começam a mover-se, cada um num ângulo inicial diferente.
4. **Caça** — no ecrã:
   - topo: caderneta mini (9 bolinhas, as apanhadas a cores) + ⭐ estrelas;
   - seta à beira do ecrã a apontar para o planeta por apanhar mais próximo, com distância em **passos** ("8 passos!");
   - ao aproximar (< 4 m) o planeta brilha e cresce ligeiramente, vibração curta;
   - a < 1,5 m aparece botão grande **"APANHAR! 🫙"** (rede/frasco); ao tocar, animação de captura e o planeta pára.
   - O Sol também é "apanhável" (está no centro) e tem as suas perguntas.
5. **Facto + pergunta** — Astro diz 1 facto curto sobre o planeta e lê a pergunta. 4 respostas em botões grandes, cada um com uma cor e forma (▲ ● ■ ◆).
   - Errado → botão riscado, Astro anima ("Quase! Tenta outra vez"), a equipa tenta de novo. Estrelas 4→3→2→1 (o mesmo sistema de pontos atual).
   - Certo → confetes, som, o planeta "voa" para a caderneta como autocolante.
   - Uma pergunta por planeta (sorteada das 5 existentes).
6. **Fim** — 9/9: Astro festeja, sistema solar completo a girar, medalha (Bronze/Prata/Ouro por estrelas) e total da equipa, para mostrar ao professor. Botão "Jogar outra vez".

### Segurança e recuperação
- Planetas lentos: velocidade linear máx. ~0,4 m/s (passo calmo de criança); interiores mais rápidos que exteriores (como na realidade), mas todos apanháveis a andar.
- Se a equipa sair do raio do espaço + 2 m: Astro "Ei, volta para o recreio!" e o jogo pausa a caça.
- Rastreio perdido (WebXR `tracking lost`): Astro "Aponta o telemóvel para o chão para eu me encontrar". Botão "Pôr o Sol outra vez" se necessário (mantém o progresso).
- Mensagem inicial: "Anda, não corras! Olha à tua volta."
- O progresso (caderneta, estrelas) guarda-se em `localStorage` para sobreviver a um refresh.

### Página do professor
- 3 passos em linguagem simples: (1) marcar o centro do espaço com um cone/mochila ou o "tapete do Sol" impresso (PDF/página imprimível A4); (2) cada grupo abre o link/QR do jogo no Chrome; (3) todos põem o Sol no centro e começam.
- QR code para abrir o jogo, verificação de compatibilidade do telemóvel.

### Telemóvel não compatível
Ecrã do Astro: "Este jogo precisa de um telemóvel Android com Chrome" + botão para copiar o link.

## 6. Como é construído (decidido)

- Nova pasta `webview_kids/` no repo `PlanetarySystemV2`, ao lado da atual (a `webview/` não é tocada).
- A-Frame 1.7 (já usado pela equipa) em modo WebXR `immersive-ar` com `hit-test` e `dom-overlay` (a UI é HTML normal por cima da câmara). Sem AR.js nem GPS.
- Dados: `data/planets.json` com nome, perguntas (copiadas sem alterações de `webview/data/SystemDataX1.json`), facto curto do Astro, cor, tamanho relativo, ordem. Texturas extraídas do base64 atual para ficheiros `.jpg` (≤ 512 px).
- Escala: raios das órbitas distribuídos de forma uniforme entre ~2 m e o raio escolhido − 1 m (não à escala real, que tornaria Mercúrio impossível). Planetas com 0,25–0,6 m de raio para se verem de longe; Sol ~0,8 m.
- Sons gerados com Web Audio (sem ficheiros); vibração com `navigator.vibrate`.
- **Modo simulação no computador** (`?sim=1`): sem AR, câmara em primeira pessoa com WASD/rato num chão virtual, para desenvolver, testar e demonstrar.
- PWA (manifest + service worker) para carregar rápido no recreio com rede fraca.

## 7. Deixado a quem constrói

- Desenho concreto do Astro e da paleta, dentro de: cores vivas mas com contraste forte ao sol, letra arredondada grande (≥ 20 px corpo, ≥ 28 px botões).
- Texto exato dos factos curtos do Astro (1 frase por planeta, factos corretos, linguagem 7–12).
- Afinação de velocidades, raio de captura e tamanhos depois de testar no modo simulação e num recreio.

## 8. Chamadas feitas por mim (a confirmar)

- Nome "Astro" e a história da tempestade solar.
- Uma pergunta por planeta (não as 5).
- Sem limite de tempo.
- Cada equipa com o seu próprio sistema solar (sem sincronização).
- Descrições longas substituídas por um facto curto (as perguntas ficam iguais).
