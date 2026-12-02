# Sprint de Fogo: Deploy ou Morra

Jogo de cartas com decisões e consequências, para 1 jogador, em pixel art. Uma partida leva de 5 a 10 minutos.
Disciplina: Qualidade de Software: Normas, Modelos e Melhoria Contínua.

## Sobre o jogo

**História.** Na Black Friday passada o site da Casas X ficou 9 horas fora do ar: nada estava documentado, ninguém sabia qual versão estava no ar e tudo dependia de duas ou três pessoas. Você é o novo gerente de projetos e tem 30 dias úteis para entregar um app novo que não caia.

**Personagens.** A equipe: Ana (back-end), Diego (mobile), Bruno (júnior) e Carla (QA). Em volta: Marina (cliente), Sr. Raimundo (diretor), Hélio (consultor), Juliana (RH) e Tião (infraestrutura).

**Objetivo.** Chegar à Black Friday com o app entregue e com qualidade para aguentar o pico de acessos.

## Como jogar

O projeto passa por 3 fases, que seguem o ciclo de vida da ISO/IEC/IEEE 12207: **Descoberta** (requisitos e planejamento) → **Construção** (implementação) → **Go-live** (testes, implantação e operação). Cada rodada tem quatro etapas:

1. **⚡ Imprevisto:** atestado, pedido de demissão, proposta de outra empresa, bug em produção, versão errada no ar. Também há catástrofes com cena própria: tempestade e apagão, acidente, luto, briga e intriga. A chance depende do estresse e do moral da equipe e da qualidade do produto.
2. **🧰 2 ações:** refinar requisitos, revisão por pares, atualizar o plano, documentar, treinar substituto, folga, happy hour e promover o Bruno são boas práticas e rendem ⭐ Pontos de Maturidade. Hora extra (entrega sobe na hora, mas cansa o time) e contratar não rendem. O botão **Trocar** desfaz uma ação enquanto você não for para a decisão.
3. **🃏 Decisão:** um personagem pede algo e você escolhe entre duas opções. Cada botão mostra o que sobe e o que cai na hora. Algumas escolhas cobram a conta dias depois.
4. **📊 Relatório:** entrega = capacidade da equipe × clareza dos requisitos × (1 − retrabalho).

**Loja de Maturidade.** No fim das fases 1 e 2, os pontos de maturidade compram processos que valem até o fim do jogo:
- **Nível G:** Gerência de Projetos (GPR) + Engenharia de Requisitos (REQ).
- **Nível F:** Medição (MED), Garantia da Qualidade (GQA) e Gerência de Configuração (GCO). Só abre para quem já tem o nível G e mediu alguma coisa na rodada: sem dado, não dá para decidir onde investir.
- **Pessoas (MR-MPS-RH):** cross-training, banco de talentos e plano de carreira.

**Medição é o que deixa você enxergar.** O nível de Medição vai de 0 a 100: sobe com ações e decisões que coletam dados e cai nas rodadas em que nada é medido. Ele revela a barra de Qualidade:

| Nível de Medição | O que você vê na Qualidade |
|---|---|
| 0–24 | nada: a qualidade fica invisível |
| 25–49 | palavras: "crítico", "baixo", "ok", "alto" |
| 50–74 | aproximação (≈50) |
| 75–100 | número exato, retrabalho e gráfico dia a dia |

**Fim de jogo.**
- **Vitória:** chegar à Black Friday com pelo menos 85% de entrega e qualidade 55 (no Normal; no Fácil 80 e 50, no Difícil 90 e 60).
- **Conclusão parcial:** pelo menos 65% de entrega e qualidade 35.
- **Derrota:** moral, cliente, verba ou qualidade chegam a zero, ninguém sobra para programar, ou o app cai no dia D.

O consultor Hélio dá dicas na primeira vez que cada situação aparece.

## Como os conceitos viram mecânica

| Conceito | No jogo |
|---|---|
| **MR-MPS-SW, nível G** (GPR + REQ) | Sem processo você só vê se cada escolha faz algo subir ou cair. Com GPR aparece a força do efeito e a projeção de entrega; com REQ a clareza dos requisitos fica visível, para de cair sozinha e as consequências passam a mostrar de onde vieram. |
| **MR-MPS-SW, nível F** (MED, GQA, GCO) | MED dá +30 no nível de Medição e mostra os números exatos. GQA sobe a qualidade a cada rodada. GCO acaba com deploy de versão errada e permite rollback de bug em produção. |
| **Gerência de Projetos (GPR)** | Cartas sobre estimativa, promessa sem base, replanejamento e riscos. O cliente compara a entrega real com a planejada a cada rodada. |
| **Engenharia de Requisitos (REQ)** | A clareza dos requisitos multiplica a produção e define o retrabalho. Cartas sobre priorização, protótipo, rastreabilidade e mudança de escopo. |
| **ISO/IEC/IEEE 12207** | As 3 fases seguem o ciclo de vida, e as cartas da última fase tratam de verificação, validação e transição para operação. |
| **MR-MPS-RH / gestão de pessoas** | Cada pessoa tem estresse e rendimento. Estresse alto vira atestado e demissão. Quem sai sem documentar ou sem substituto treinado leva o conhecimento junto. |
| **Melhoria contínua** | Boas práticas viram pontos, pontos viram processos e processos mudam as regras do jogo. A tela final mostra as causas e as lições da partida. |

## Modo apresentação

É a mesma história do jogo normal, com prólogo, cenas, catástrofes, imprevistos sorteados e epílogo, mas em 6 rodadas de 5 dias (no normal são 15 rodadas de 2). As decisões são fixas, para a demonstração passar por todos os conteúdos:

| Rodada | Decisão | Conteúdo |
|---|---|---|
| Dias 1–5 | Codar já! | REQ (escolher "Começar a codar" mostra a consequência tardia) |
| Dias 6–10 | Quanto tempo leva? | GPR |
| **Loja** | GPR + REQ | MR-MPS-SW nível G |
| Dias 11–15 | Só eu sei | RH (conhecimento concentrado numa pessoa) |
| Dias 16–20 | Achismo ou dados? | MED (medir abre o resto da loja) |
| **Loja** | MED + GCO | MR-MPS-SW nível F |
| Dias 21–25 | Teste de carga? | Verificação e validação (12207) |
| Dias 26–30 | Ensaio geral | Transição para operação (12207) |

O jogo começa com 2 pontos de maturidade a mais, para dar para mostrar uma escolha ruim e ainda comprar o nível G. Se o tempo apertar, o botão "Pular" passa qualquer cena.

**Sugestão para os 12 minutos:** 2 min apresentando a proposta e os conceitos, 6 a 7 min jogando o modo apresentação (a cada rodada, uma pessoa do grupo explica o conceito da carta) e 2 a 3 min de perguntas usando a tela final.

## Tela final

O resumo que aparece quando a partida acaba tem 7 partes:

1. **Resultado:** "O app aguentou a Black Friday!", "Lançou… aos trancos" ou "O app caiu de novo". Se perdeu antes do fim, mostra o motivo (moral zerou, verba acabou etc.). Mostra também a entrega e a qualidade no dia D comparadas com as metas.
2. **Placar:** entrega, qualidade, moral, cliente, verba, requisitos, pontos de maturidade e nível MPS alcançado.
3. **"O que a Medição teria mostrado":** gráfico dia a dia da entrega e da qualidade. Quem não mediu durante o jogo só vê esses números aqui no final.
4. **"O que esta partida ensina":** o mini feedback. São de 3 a 6 lições geradas pelo que aconteceu na partida, cada uma com a sigla do conceito:
   - **RH:** se alguém saiu sem documentar nem ter substituto treinado, e quanto isso custou. Também avisa se houve muita hora extra.
   - **REQ:** a clareza média dos requisitos e se isso gerou retrabalho.
   - **MED:** quanto do esforço virou retrabalho e se dava para enxergar a qualidade ou se o jogo foi no escuro.
   - **GPR:** quantas decisões cobraram a conta dias depois.
   - **MELHORIA:** o nível MPS alcançado, ou um aviso de que tudo dependeu de esforço individual e sorte.
5. **Relatório de causas:** cada consequência tardia com a decisão que a causou (ex.: "dias 11–15: telas refeitas, causa: dias 1–5, Codar já! → Começar a codar").
6. **Suas decisões:** tabela com cada carta, a escolha feita e o conceito. As boas práticas ficam marcadas com ⭐.
7. **Conceitos que apareceram:** os conceitos da disciplina que passaram na partida, com a referência (MR-MPS-SW, 12207, MR-MPS-RH).

## Para as perguntas do professor

- **Por que o nível sobe pela loja e não por número de acertos?** Porque no MPS.BR a maturidade sobe quando a organização implanta processos, não por pontuação. No jogo, boas práticas rendem pontos e os pontos implantam processos, que mudam as regras dali para frente.
- **Onde está o aprendizado?** Nas consequências: requisito mal levantado vira retrabalho, quem sai sem documentar leva o conhecimento, e sem medição você nem enxerga a qualidade. O relatório de causas liga cada problema à decisão que o gerou.
- **Não é um quiz?** Não. Não existe resposta certa revelada na hora: cada escolha mexe em vários indicadores ao mesmo tempo, e parte do efeito só aparece dias depois.

## Como abrir

- **No navegador:** abra o `index.html` (Chrome, Edge ou Firefox).
- **Como programa:** os executáveis para Windows, Linux e Mac ficam na pasta `build/`. Copie o executável junto com o `resources.neu`. No Linux, leve também o `jogar-linux.sh` e abra com `./jogar-linux.sh` (ele configura o WebKitGTK automaticamente e, se o sistema não tiver `libwebkit2gtk-4.1-0`, abre em janela via Chrome/Chromium ou no navegador padrão). No Mac, na primeira vez, abra com o botão direito → Abrir.

## Referências

- SOFTEX. *Guia Geral MPS de Software* (MR-MPS-SW).
- SOFTEX. *Guia Geral MPS de RH* (MR-MPS-RH).
- ISO/IEC/IEEE 12207:2017, *Systems and software engineering: Software life cycle processes*.

## Créditos

Jogo original do grupo. A empresa e os personagens são fictícios. Pixel art, música e efeitos sonoros são gerados pelo próprio jogo, sem arquivos de terceiros. Fontes Fredoka e Press Start 2P (Google Fonts, SIL Open Font License).
