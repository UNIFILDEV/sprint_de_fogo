# Sprint de Fogo: Deploy ou Morra

Jogo educativo e single player, no estilo de cartas com decisões e consequências, com visual em pixel art 32 bits e toques. Uma partida leva de 5 a 10 minutos.
Disciplina: Qualidade de Software: Normas, Modelos e Melhoria Contínua.

> Você gerencia o projeto do novo app da **Casas X Digital**, uma rede de varejo fictícia. O sistema antigo caiu na última Black Friday e a diretoria prometeu um app novo em **5 semanas (30 dias úteis)**.

## Como executar

O jogo é feito em HTML, CSS e JavaScript puro, sem instalação e sem build.

- **Pelo link (recomendado):** publique a pasta no GitHub Pages (Settings → Pages → branch `main`, pasta `/root`) ou no itch.io (envie um .zip da pasta como "HTML game").
- **Localmente:** abra o `index.html` no Chrome, Edge ou Firefox. Se o navegador bloquear arquivos locais, rode um servidor simples na pasta, por exemplo `npx serve` ou a extensão *Live Server* do VS Code.
- **Modo apresentação:** o botão "🎓 Modo apresentação" usa sempre a mesma sequência de eventos (semente 2026). Também funciona pelo endereço `index.html?seed=123`.
- **Testes automatizados:** abra `tests/index.html`. São 14 verificações e cerca de 250 partidas simuladas por robôs, em menos de um segundo.

## Arquitetura

O projeto é organizado em camadas. As **regras não conhecem a tela**: elas mudam o estado e avisam o que aconteceu por um barramento de eventos. A interface escuta esses eventos e redesenha.

```
 dados/conteudo.js        núcleo/                     motor/                 ui/  +  main.js
 ───────────────────      ─────────────────────       ──────────────────     ─────────────────────────
 cartas, personagens,  →  regras.js  (Jogo)       ──► eventos.js ──►  main.js (controlador)
 fases, upgrades,         máquina de estados,         (publish/        │  escuta eventos → som, efeitos, render
 conceitos                cálculos, imprevistos       subscribe)       │  cliques/teclas → API do Jogo
                          SEM DOM, SEM SOM                             ├─ ui/hud.js    medidores, equipe, ações
                                                                       ├─ ui/palco.js  imprevisto, carta, relatório
                          motor/pixel.js  arte gerada por código       ├─ ui/telas.js  menu, loja, final, modais
                          motor/audio.js  música e sons sintetizados   └─ ui/tutor.js  dicas do Hélio
                          motor/fx.js     fala digitada, tremor, confete
```

| Pasta | Responsabilidade | Depende de |
|---|---|---|
| `js/dados/` | **Conteúdo editável:** cartas, personagens, fases, upgrades e conceitos. Para mudar o enredo, só se mexe aqui | nada |
| `js/nucleo/` | **Regras puras:** estado, etapas da semana, produção, imprevistos, loja e lançamento. Sem nenhuma referência à tela | dados |
| `js/motor/` | **Recursos audiovisuais:** pixel art, cenário animado, fogo, trilha, sons e efeitos | nada |
| `js/ui/` | **Telas:** HUD, palco central, janelas, menu e tela final. Só *lê* o estado e chama a API do núcleo | núcleo, motor |
| `js/main.js` | **Controlador:** liga eventos do núcleo à interface e entradas do jogador ao núcleo | tudo |
| `tests/` | **Testes automatizados do núcleo**, com jogadores robôs | dados, núcleo |

**Fluxo de cada semana (máquina de estados em `regras.js`):**
`intro → evento? → acoes → carta → resultado → relatorio → (loja → intro) | lancamento → fim`

Toda ação pública (`usarAcao`, `escolher`, `fecharSemana`...) valida a etapa atual, altera o estado e emite `mudou`, além de eventos específicos (`evento`, `acao`, `escolha`, `semana`, `compra`, `membro-saiu`, `fim`) usados para som e efeitos. Os parâmetros de balanceamento ficam num único lugar (`Jogo.CFG` e `Jogo.DIFICULDADES`).

### Por que isso importa para a disciplina

- **Verificação e Validação (12207):** como o núcleo não depende da tela, `tests/` joga cerca de 250 partidas sozinho e verifica:
  - integridade dos dados
  - invariantes (indicadores sempre entre 0 e 100, partidas sempre terminam)
  - determinismo (mesma semente gera a mesma partida)
  - balanceamento (aplicar processo vence; heroísmo e hora extra perdem)
  - dificuldade (Fácil ≥ Normal ≥ Difícil em vitórias)
- **Gerência de Configuração:** conteúdo, regras e apresentação são itens separados, que podem ser alterados e versionados de forma independente.

## Regras em 1 minuto

O projeto tem **5 semanas de 6 dias úteis (30 dias)**. Cada rodada cobre **2 dias**, então são 15 rodadas (5 por fase: dias 1–10, 11–20 e 21–30), divididas em 3 fases: **Descoberta → Construção → Go-live**. Cada semana tem quatro etapas:

1. **⚡ Imprevisto:** atestado, demissão, proposta de outra empresa, bug em produção etc. A chance depende do estresse e do moral da equipe e da qualidade do produto.
2. **🧰 2 ações:** refinar requisitos, revisão por pares, atualizar o plano, documentar, treinar substituto (você escolhe quem ensina e quem aprende — nos 2 dias as duas entregam menos), folga, **happy hour** (chopp pago com a verba: sobe o moral e derruba o estresse de todo mundo, e encarece a cada vez), hora extra, contratar ou promover. Mudou de ideia? Cada ação já feita tem um botão **Trocar** que a desfaz e devolve o ponto — só enquanto você não for para a decisão.
3. **🃏 Decisão:** um personagem pede algo. Arraste a carta ou clique nos botões. Algumas escolhas têm **efeitos escondidos** que só aparecem semanas depois.
4. **📊 Relatório:** entrega = capacidade da equipe × clareza dos requisitos × (1 − retrabalho).

Boas práticas rendem **⭐ Pontos de Maturidade (PM)**. Ao fim das fases 1 e 2, a **Loja de Maturidade** permite implantar processos que valem pelo resto do jogo. A seção **Nível G** está sempre aberta (é onde o nível G se conquista); as seções **Nível F** e **Pessoas** exigem **pelo menos 1 ponto de Medição na rodada** *e* já estar no nível G — sem dado não há como decidir onde investir o processo.

**Medição (MED) é o que te deixa enxergar.** Ações e decisões que coletam dados (atualizar o plano, revisão por pares, medir defeitos, usar dados históricos, relatório de status, auditoria…) sobem o seu nível de Medição, de 0 a 100. É ele que revela a barra de **Qualidade**:

| Nível de Medição | O que você vê na Qualidade |
|---|---|
| 0–24 | 🔒 nada: a qualidade fica invisível |
| 25–49 | palavras: "crítico", "baixo", "ok", "alto" |
| 50–74 | aproximação (≈50) |
| 75–100 | número exato, retrabalho e gráfico dia a dia |

Rodada que passa sem medir nada derruba o nível. Implantar o processo **MED** na loja dá +30 permanentes e impede a queda.

- **Vitória (Normal):** chegar à Black Friday com pelo menos 85% de entrega e qualidade efetiva de pelo menos 55. No Fácil as metas são 80 e 50; no Difícil, 90 e 60.
- **Conclusão parcial:** pelo menos 65% de entrega e qualidade 35.
- **Derrota:** moral, cliente, verba ou qualidade chegam a zero, ninguém sobra para programar, ou o app cai no dia D.

O consultor **Hélio** dá dicas na primeira vez que cada situação aparece (dá para desligar no menu ☰). Atalhos: ← e → escolhem a carta, Enter avança e Esc pausa.

## Como os conceitos viram mecânica

| Conceito | Mecânica no jogo |
|---|---|
| **MR-MPS-SW, nível G** (GPR + REQ) | Upgrades da loja. Sem eles o jogador "voa às cegas": não vê o que cada escolha afeta, nem a projeção de entrega, nem a clareza dos requisitos. Os requisitos se deterioram sozinhos e as consequências tardias aparecem sem origem. |
| **MR-MPS-SW, nível F** (MED, GQA, GCO), versão simplificada | Exige o nível G **e** ter medido na rodada. **MED** dá +30 permanentes no nível de Medição (e ele para de cair), liberando números exatos, retrabalho e gráfico. **GQA** dá +qualidade por semana. **GCO** elimina deploys da versão errada, permite rollback e dá bônus no lançamento. |
| **Medição (MED)** | Um nível de 0 a 100 que sobe com ações e decisões que coletam dados e cai nas rodadas sem medir. Quanto maior, mais fina a leitura da **Qualidade** (invisível → palavras → aproximada → exata com retrabalho). É também o que destrava as seções avançadas da Loja. |
| **Gerência de Projetos (GPR)** | Cartas sobre estimativa, promessas sem base, replanejamento e riscos. O cliente compara a entrega real com o planejado toda semana. |
| **Engenharia de Requisitos (REQ)** | A clareza dos requisitos multiplica a produção e aumenta ou reduz o retrabalho. Cartas tratam de priorização, protótipo, rastreabilidade e mudança de escopo com análise de impacto. |
| **ISO/IEC/IEEE 12207** | As 3 fases seguem os processos técnicos do ciclo de vida: requisitos → arquitetura, implementação e integração → verificação, transição, validação e operação. |
| **MR-MPS-RH / gestão de pessoas** | Cada pessoa tem estresse e rendimento. Estresse alto aumenta a chance de atestado e demissão. Quem sai sem **documentação** ou sem **substituto treinado** leva conhecimento e custa entrega. Há também capacitação, promoção e plano de carreira. |
| **Melhoria contínua** | Os PM viram processos que mudam as regras. A tela final mostra o relatório de causas, o gráfico que a medição teria mostrado e as lições da partida. |

## Arte e som (tudo original, gerado por código)

- **Personagens:** 11 retratos em pixel art 32×32 desenhados por código em `motor/pixel.js`. Cada um tem tom de pele, cabelo, roupa e acessórios próprios, pisca e mexe a boca quando fala.
- **Cenário:** escritório com janela para a cidade, animado. O dia vira entardecer e depois noite com neon de Black Friday conforme a fase. Tem kanban, relógio, calendário de contagem regressiva e monitores.
- **HUD:** ícones em pixel art que "enchem" como medidores, e números flutuantes quando algo muda.
- **Toques (só visual, todo o texto em português):** pétalas de sakura no menu, cada fase apresentada como "Episódio 1, 2 e 3", linhas de impacto nos imprevistos, faixa "SEMANA FINAL" e selo "FIM" (vitória) ou "CONTINUA…" no final.
- **Falas:** efeito de máquina de escrever com "vozinha" de bipes, cada personagem num tom.
- **Trilha:** 5 músicas originais via Web Audio API. O menu e as três fases (cada vez mais tensas) têm timbre 16/32 bits, com pads desafinados, baixo filtrado, melodia com vibrato e reverb.
- **Semana final (a mais arriscada):** faixa 8 bits original no clima de abertura de J-rock: 176 BPM, Fá# menor, baixo galopante e eco de onda quadrada. Ela toca nos dias 29–30 e na contagem da Black Friday. Foi composta para o jogo e **não reproduz a melodia de nenhuma música existente**. Para usar uma música real, o grupo precisaria ter os direitos.
- **Sala de música:** no menu (ou no ☰ durante o jogo), o botão **🎵 Sala de música** toca cada uma das 5 faixas separadamente.
- **Efeitos:** tremor de tela, flash no cenário, confete na vitória e fogo animado no título e na derrota.

Por não usar nenhuma imagem ou áudio de terceiros, não há licenças de assets para citar além das fontes.

## Pontos para o grupo conferir antes de entregar

- **Versão do MR-MPS-SW:** o jogo usa a composição clássica dos níveis (G = GPR + REQ; F = + GCO, MED, GQA, e AQU e GPP ficam fora do escopo). Confira com o *Guia Geral MPS de Software* da versão usada em aula (2016 ou 2021) e ajuste `CONCEITOS` e `UPGRADES` em `js/dados/conteudo.js` se necessário.
- **MR-MPS-RH:** o jogo usa práticas gerais de gestão de pessoas (capacitação, retenção, gestão do conhecimento) sem citar siglas de processos. Se o professor usou nomes específicos, cite-os no relatório.
- **Referências sugeridas para o relatório:** SOFTEX, *Guia Geral MPS de Software* e *Guia Geral MPS de RH*; ISO/IEC/IEEE 12207:2017.

## Créditos

Jogo original do grupo. A empresa e os personagens são fictícios. Pixel art, música e efeitos sonoros são gerados por código (Canvas e Web Audio API). As fontes Press Start 2P, Fredoka e Inter vêm do Google Fonts (SIL Open Font License).

## Dificuldade e variedade

No menu, o botão **⚖️ Dificuldade** alterna entre três níveis, e a escolha fica salva no navegador:

| Nível | Ritmo da equipe | Imprevistos | Verba inicial | Metas (entrega / qualidade) |
|---|---|---|---|---|
| Fácil | mais rápido | 40% menos | +10 | 80% / 50 |
| Normal | padrão | padrão | 80 | 85% / 55 |
| Difícil | mais lento | 35% mais | −10 | 90% / 60 |

Resultado medido pelos testes automáticos (% de vitórias):

| Nível | Aplica processo | Só nível G | Só hora extra e atalhos |
|---|---|---|---|
| Fácil | 100% | 95% | 0% |
| Normal | 95% | 35% | 0% |
| Difícil | 55% | 5% | 0% |

São **45 cartas de situação** (15 na fase 1, 26 na fase 2 e 16 na fase 3, contando as que aparecem em mais de uma fase). Como cada partida usa só 15, duas partidas raramente se repetem. Entre as situações novas estão LGPD, acessibilidade, cliente sem agenda para validar, uso de dados históricos nas estimativas, mentoria, onboarding, auditoria de qualidade, estratégia de versionamento, relatório de status, desenho de arquitetura, retrospectiva, fornecedor que muda a API, falha de segurança, checklist de liberação e medição de defeitos.

Dica para a apresentação: use **Normal + Modo apresentação** para a demo ensaiada, e **Fácil** quando um colega for jogar pela primeira vez.

## Cenas e diálogos (prólogo, sprint e epílogo)

Sistema de diálogo no estilo RPG, com visual próprio do jogo, em `js/ui/dialogo.js`. O roteiro fica em `js/dados/cenas.js`.

- **Caixa de diálogo:** retrato do personagem, nome e texto que aparece letra por letra com a "vozinha" de cada um. Clique, Enter, Espaço ou Z avançam. O primeiro toque completa a frase, e **Esc** pula a cena.
- **Escolhas com cursor:** setas ↑ ↓ e Enter, ou clique. Elas aplicam pequenos efeitos nos indicadores pelo núcleo (`Jogo.escolherNaCena`) e ficam registradas no diário.
- **Prólogo:** a queda do sistema na última Black Friday ("ERRO 503"), a promessa do Sr. Raimundo e o Hélio apresentando o desafio.
- **Cenas da sprint:** aparecem no início de algumas semanas, no máximo uma por semana.
  - **Roteiro fixo:** reunião de abertura (sem. 1), café com o Bruno com escolha (sem. 3), cobrança da diretoria (sem. 5), reação ao nível G ou à falta de processo (sem. 6), clima da equipe com escolha (sem. 8), sala de guerra (sem. 11) e véspera do lançamento com escolha (sem. 15).
  - **Cenas que reagem à partida:** a primeira pessoa que sai da equipe, a primeira consequência tardia (com ou sem rastreabilidade) e alguém no limite do estresse (com escolha).
- **Epílogo:** algumas falas antes da tela final, diferentes para vitória, conclusão parcial e derrota.
- **Desligar:** pelo menu ☰, em "🎬 Cenas e diálogos". A escolha fica salva.

Para escrever novas cenas, basta adicionar um item em `CENAS` com `quando` (condição), `falas` e, se quiser, `escolha`. O teste "Roteiro" em `tests/` verifica se os personagens e as opções estão corretos.

### Cutscenes ilustradas e transições

- **Quadros ilustrados** (`js/motor/ilustracoes.js`): pixel art 192×108 animada, desenhada por código com os próprios personagens do jogo. O prólogo mostra os fatos em sequência:
  1. a cidade à meia-noite, com o relógio virando 00:00;
  2. a multidão correndo para o app;
  3. a sala de servidores pegando fogo, com "ERRO 503";
  4. a manchete do jornal;
  5. a reunião de emergência com o Sr. Raimundo;
  6. a equipe no escritório;
  7. o calendário com "30 dias".

  O epílogo também é ilustrado: festa com gráfico de vendas subindo, app remendado ou servidor caindo de novo.
- **Modo palco** nas cenas da sprint: retratos grandes entram deslizando pelos lados. Quem fala fica em destaque e o outro escurece, com uma faixa animada ao fundo.
- **Transições de tela** (`js/motor/transicao.js`):
  - dissolução em blocos de pixel com borda de fogo: menu → prólogo e Black Friday → tela final;
  - íris: abertura de cada episódio e volta ao menu;
  - cortina: Loja de Maturidade.
- Na troca de quadro há um "flash" em degraus. Na queda do servidor, o painel treme.

### Trilha sonora narrativa (prólogo e epílogo)

A música acompanha a história como num filme. Cada fala do roteiro pode trocar a faixa (`trilha`) e disparar um efeito de cena (`sfx`). A troca é feita com **crossfade**, sem cortes.

| Momento | Faixa | Clima |
|---|---|---|
| Meia-noite na cidade | `noite` | piano elétrico solto, cordas ao fundo, tique-taque do relógio |
| A multidão entra no site | `agitacao` | pulso grave que vai abrindo, batida de coração, relógio acelerando, riser + murmúrio da multidão |
| O sistema cai | `queda` | **impacto** grave, drone dissonante, sirene distante, sem batida |
| A reunião com o Sr. Raimundo | `tensao` | ostinato de cordas graves em Ré menor |
| O Hélio apresenta o desafio | `esperanca` | cordas quentes e melodia suave de piano |
| "30 dias" | `titulo` | tambores crescendo, metais e cordas épicas |

- **Mixagem:** a música ficou mais baixa por padrão e **abaixa sozinha enquanto alguém fala** (ducking), para o texto ficar em primeiro plano.
- **Volume:** controles deslizantes de música e efeitos no menu ☰. Os valores ficam salvos no navegador.
- **Variação:** as músicas das fases variam entre ciclos (uma seção sem melodia, com piano improvisado, e uma quebra sem bumbo), para não cansar.
- **Faixas pretas de cinema** aparecem durante as cutscenes ilustradas.
- **Sala de música:** todas as 11 faixas podem ser ouvidas separadamente.

## Dramas da sprint (cutscenes de imprevistos)

Além das cartas, a vida acontece. Cada drama aparece **no máximo uma vez por partida** (a partir do dia 5), tem cutscene ilustrada com trilha própria e termina numa decisão com consequência:

| Drama | O que acontece | Conceito |
|---|---|---|
| ⛈️ Tempestade e apagão | O El Niño (anunciado no jornal do dia 3) derruba a energia. Sem GCO, o código não versionado se perde. | GCO / GPR (riscos) |
| 🚑 Acidente na volta para casa | Alguém da equipe fica 4 dias fora; quem foi treinado para cobrir segura parte do trabalho. | RH / GPR |
| 🕯️ Luto na Casas X | Seu Osvaldo, o porteiro de 31 anos de casa, falece. Liberar a equipe ou manter o ritmo? | MR-MPS-RH |
| 🥊 Briga no escritório | Estresse alto vira briga com o Sr. Raimundo ou com um colega. Mediar, advertir ou demitir. | MR-MPS-RH |
| 🗣️ Intriga na equipe | Fofoca sobre crédito do trabalho. Ignorar derruba moral e qualidade. | RH / comunicação |

A ação **Happy hour** também tem cutscene própria (`HAPPY_HOUR_CENA` em `js/dados/cenas.js`): ela toca no instante em que o jogador paga a rodada de chopp, com o escritório virando bar — luzinhas no teto, barril, caixa de som pulsando e metade da equipe dançando com a caneca na mão.

Os imprevistos que já existiam (atestado, pedido de demissão, proposta de outra empresa, bug em produção) também ganharam cutscene. O roteiro fica em `js/dados/cenas.js` (`DRAMAS_CENA`), as regras em `js/nucleo/regras.js` (`DRAMAS`), as ilustrações em `js/motor/ilustracoes.js` e as trilhas **Melancolia**, **Tempestade** e **Conflito** em `js/motor/audio.js` (também na Sala de música).
