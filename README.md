# Caça aos Planetas com o Astro (webview_kids)

Versão infantil (7–12 anos) do PlanetarySystemGO para turmas, ao ar livre. As equipas andam pelo recreio até planetas que giram nas órbitas, apanham-nos e respondem à pergunta de cada um.

- **Sem GPS.** Dois modos, escolhidos automaticamente:
  - **AR completo** (WebXR/ARCore) em telemóveis compatíveis — rastreio ao centímetro.
  - **AR leve** nos restantes (ex.: Galaxy A14 4G, sem giroscópio): câmara ao fundo + bússola + contador de passos. Menos estável, mas o planeta que se vê é onde se apanha. Forçar com `?modo=leve`.
- O Sol é posto onde a equipa está ("Estou no Sol!"), no centro do recreio.
- Tamanhos: Pequeno 20 m, Médio 30 m, Grande 40 m (diâmetro).
- Perguntas iguais às de `webview/data/SystemDataX1.json`.

## Abrir

- Jogo: `index.html` (precisa de HTTPS — o GitHub Pages serve).
- Professor: `professor.html` (passos, QR code, tapete do Sol para imprimir).
- Teste dos sensores: `sensores.html` — diz se o telemóvel joga em AR completo, AR leve ou não joga.
- **No computador:** `index.html?sim=1` — recreio virtual, WASD para andar, rato para olhar.

## Estrutura

```
js/core/   regras puras: órbitas, captura, estado do jogo, gravação
js/ui/     mascote Astro (SVG), ecrãs, sons e voz
js/ar/     componentes A-Frame/WebXR e modo simulação
data/      planets.json (gerado por tools/extract_kids_data.py)
vendor/    A-Frame 1.7 e qrcode-generator (MIT)
```

Regenerar dados: `python3 tools/extract_kids_data.py <PlanetarySystemV2>/webview/data/SystemDataX1.json .` — as perguntas originais estão guardadas em `tests/fixtures/` para o teste confirmar que não mudam.

## Testes

```

node --test tests/*.test.mjs        # regras (33 testes)
python3 tests/e2e_game.py           # jogo completo em Chrome headless, modo simulação
python3 tests/e2e_lite.py           # AR leve com câmara falsa e sensores simulados
```
