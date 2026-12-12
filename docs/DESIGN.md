# DESIGN — Plataforma Custos FMP

Documento de desenho da plataforma: o que ela é, para quem, as regras que
governam cada tela, e como construir uma tela nova sem inventar nada.

Commit de partida do redesenho: `e524131`.

---

## 1 · Linha de base (Etapa 0)

Tudo rodado localmente, nunca contra produção, com banco local semeado por
`scripts/dev/semear-demo.ts`.

| Verificação | Comando | Resultado na partida |
| --- | --- | --- |
| Tipos | `npm run typecheck` | passou |
| Lint | `npm run lint` | passou |
| Unidade (216 casos) | `npm run testar` | passou |
| Build de produção | `npx next build` | passou |
| Ponta a ponta — 12 scripts | `node scripts/dev/e2e*.mjs` | passou · 338 verificações |
| Ponta a ponta — `e2e-alertas` | idem | **já falhava** |
| Console do navegador, 20 telas × 2 larguras | captura própria | **zero erro** |
| Rolagem lateral, 20 telas × 2 larguras | captura própria | **zero** |

### O que já falhava na partida (não consertar neste trabalho)

- **`scripts/dev/e2e-alertas.mjs`** quebra em `[data-alerta="CAMBIO_AUSENTE"]`.
  O teste ignora o primeiro alerta ABERTO da lista e depois espera que o alerta
  de câmbio ainda esteja lá. A lista é ordenada por urgência, e a urgência
  depende da data de hoje contra as datas da semeadura — em 12/12/2026 o
  primeiro ABERTO passou a ser justamente o de câmbio, que o próprio teste
  acabou de ignorar. É fragilidade do teste, não defeito do produto: a varredura
  gera o alerta normalmente (conferido no banco: 2 `CAMBIO_AUSENTE`).

### Condições de execução que a suíte exige hoje

Não são defeitos de produto, mas sem elas a suíte não roda:

- os 13 scripts fixam `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`;
- os padrões de `E2E_URL` apontam para cinco portas diferentes, e os que usam
  `127.0.0.1` caem no bloqueio de origem cruzada do `next dev`;
- os scripts não ressemeiam: rodados em sequência, cada um contamina o seguinte.

Para a linha de base, rodei com `E2E_URL` único em `localhost`, `dev:semear`
antes de cada script e um atalho de navegador criado fora do projeto.

### Inventário de paridade

Capturado por script, 20 telas, e guardado em
`/tmp/claude-0/-home-user-fmpcustos/05c12db5-137c-566c-b096-17d11a816f4e/scratchpad/base/inventario.json`:
botões, links, rotas, campos, formulários e rótulos de acessibilidade de cada
tela. É contra ele que a paridade é conferida no fim.

**Superfície que os testes prendem — nada aqui muda sem combinar antes:**

- 19 rótulos de botão procurados por texto (`Cadastrar custo`, `Colar da
  planilha`, `Importar`, `Salvar`, `Desfazer`, `Marcar como visto`, `Não se
  aplica`, `Reabrir`, `Descartar`, `Exportar`, `Fundir`, `Registrar`, …);
- ~80 trechos de texto conferidos com `includes` (de `Soma do que vai entrar` a
  `do total da FMP`, passando por valores formatados como `R$ 5.097,73`);
- 30 atributos `data-*` usados como seletor (`data-celula`, `data-alerta`,
  `data-status`, `data-contagem`, `data-grupo`, `data-controle`, …);
- 11 `aria-label` usados como seletor (`Ações de…`, `Situação de…`, `Total que a
  sua planilha…`, `Filtrar por situação`, `Mover para setor`, …);
- 26 nomes de campo de formulário (`name="valorPeriodo"`, `name="pct_0"`, …);
- 30 expressões regulares sobre frases da interface.

**Consequência de desenho:** o redesenho mexe em sistema visual, estados,
componentes, movimento e tema. Não mexe em texto. Onde um texto precisaria
mudar para a tela ficar melhor, isso vai para a lista de decisões em vez de ser
feito.

---

## 2 · O que é a aplicação (Etapa 1)

**Numa frase:** é onde a FMP vê quanto custa cada contrato, assinatura e compra,
quem paga por isso, e o que vence antes de renovar sozinho.

### Quem usa

| Perfil | O que faz | Frequência | Aparelho |
| --- | --- | --- | --- |
| Administrador | Enxerga tudo, cadastra, administra usuários, setores, categorias e câmbio | Diária | Computador |
| Controladoria | Enxerga tudo, consulta e confere; não lança | Semanal | Computador |
| Gestor de setor | Cadastra e corrige os custos da própria área | Semanal | Computador e celular |
| Gestor de contrato | Igual ao de setor, preso aos contratos que responde | Eventual | Computador |
| Leitor | Só consulta a própria área | Eventual | Celular |

### O que a pessoa ganha

- **Para você:** para de descobrir um reajuste pelo boleto. O que vence nos
  próximos 90 dias aparece antes de virar renovação automática.
- **Para a instituição:** um número de custo mensal que todas as telas
  concordam, com rateio por setor aplicado — e com a honestidade de dizer
  quando está incompleto ("2 setores ainda não lançaram nenhum custo").

### A ação mais importante e a tela mais usada

- **Ação mais importante:** decidir sobre uma renovação antes do vencimento.
- **Tela mais usada:** `/custos` — a lista. É onde se procura, filtra, corrige,
  cadastra e exporta. É a tela do redesenho da fase 3.
- **Tela de entrada:** `/` — o painel. É a primeira coisa que todo perfil vê.

### Onde existe espera — medido, não suposto

Não há IA na aplicação. As operações candidatas a espera foram medidas no
servidor de produção local:

| Operação | Volume | Tempo medido |
| --- | --- | --- |
| Colar planilha e importar | 50 linhas | 146 ms |
| Colar planilha e importar | 300 linhas (o teto) | 421 ms |
| Painel com 10.041 itens | — | 265 ms |
| Lista com 10.041 itens | — | 106–150 ms |
| Varredura de alertas | 33 itens | 227–371 ms |

**Decisão:** a Etapa 5 (mostrar ao vivo o que está acontecendo, com SSE e
contrato de eventos) **não se aplica**. Não existe operação demorada o bastante
para que uma barra de etapas fosse honesta — seria encenação sobre uma operação
de 400 ms. O que entra no lugar, pela mesma intenção: retorno imediato e visível
em toda ação, estado "enviando" em todo formulário, e a prévia ao vivo que o
colador já faz enquanto a pessoa cola. Fica registrado na lista de decisões para
o dia em que entrar IA, relatório pesado ou importação de arquivo grande.

### Marca existente — preservada

- Nome: **Custos FMP**, da Fundação Escola Superior do Ministério Público.
- Fonte da verdade: `design-system/colors_and_type.css`, copiado literalmente
  para o bloco `:root` de `src/app/globals.css`.
- Paleta Pantone: vermelho `#ee2a42`, preto `#191818`, areia `#bfbaa4`, creme
  `#efeeea`.
- Tipografia: **Outfit** (interface) e **Noto Serif itálico** (gesto da marca).
  Auto-hospedadas por `next/font/google`, servidas do próprio domínio.
- Tom de voz: direto, explica o porquê, nunca pede desculpa pelo sistema.

### Idioma

Português do Brasil, texto fixo no código, sem arquivos de tradução. **Não
traduzir.**

### Stack e publicação

Next.js 16 (App Router, Server Actions), TypeScript, Prisma 7 sobre PostgreSQL,
Tailwind 4. Local: `npm run dev`. Imagem Docker multi-estágio publicada no
EasyPanel. O ramo que vai para produção é **`main`** (igual ao commit de
partida).

---

## 3 · As regras (Etapa 2)

Cada regra é conferível olhando uma tela. Elas vêm de Dieter Rams (bom design),
dos princípios de design da Apple (HIG) e do Princípio do Progresso de Teresa
Amabile — traduzidas para esta aplicação, não citadas.

### Honestidade do número

1. **Todo número declara o seu recorte.** Nenhuma cifra aparece sem dizer o que
   entrou nela (quais situações, quais naturezas, qual período).
2. **Número incompleto se declara incompleto.** Se um setor não reportou, a tela
   diz isso ao lado do total — nunca apresenta um parcial como se fosse o todo.
3. **O mesmo número em todo lugar.** Duas telas que mostram a mesma grandeza
   mostram o mesmo valor, ou explicam a diferença na própria tela onde ela
   aparece.

### Cor e significado

4. **Nenhuma cor sem significado escrito.** Toda cor usada tem papel declarado
   na tabela de cores deste documento. Cor decorativa não existe.
5. **Estado nunca só por cor.** Toda situação carrega palavra ou forma além da
   cor.
6. **O vermelho carrega marca e perigo ao mesmo tempo — então nunca sozinho.**
   O vermelho FMP é a identidade *e* a cor de erro. Como o matiz não distingue
   os dois, a distinção vem sempre de ícone e palavra. Por isso `--erro` é um
   token separado de `--accent`, ainda que hoje resolvam para a mesma cor: no
   dia em que precisarem divergir, divergem num lugar só.

### Resposta e progresso

7. **Toda ação mostra o resultado na mesma tela.** Nada mexe no banco sem que a
   tela diga o que mudou.
8. **Todo erro reversível tem como desfazer**, e o desfazer aparece junto da
   confirmação, não num menu.
9. **A tela mostra o que a pessoa já fez**, com dado que já existe — nunca o que
   falta como cobrança.
10. **Espera só aparece se existir.** Esqueleto de carregamento só na primeira
    carga; nada de animação de progresso sobre operação instantânea.

### Discrição

11. **Enfeite só quando comunica.** Movimento, sombra e cor entram quando dizem
    algo: entrou, mudou, está trabalhando, é perigoso.
12. **Densidade é respeito.** Esta é ferramenta de trabalho: 500 linhas na tela
    valem mais que respiro bonito. O respiro entra onde a leitura trava.
13. **A plataforma não fala de si.** Nenhuma tela gasta um sexto da altura
    dizendo o próprio nome.

### Alcance

14. **Toda função alcançável por teclado**, com foco visível em todo lugar.
15. **Contraste mínimo:** 4,5:1 em texto; 3:1 em ícone, contorno e texto grande.
    Conferido por `npm run testar:contraste`.
16. **Alvo de toque de 44px** no celular; campo com 16px de fonte.
17. **Aviso nunca cobre informação.**

---

## 4 · Identidade (Etapa 3)

**A marca existente vence.** A FMP já tem paleta Pantone, tipografia e um gesto
visual próprio. O redesenho não inventa identidade: formaliza a que existe e a
aplica com rigor onde ela ainda não chegou.

### Personalidade

Cinco adjetivos, tirados do domínio (fundação de ensino ligada ao Ministério
Público, dinheiro público, prestação de contas) e de quem usa (gestor que
precisa decidir rápido):

**Sóbria · Precisa · Densa · Explicativa · Institucional**

Usar como critério: um elemento que não sirva a um destes cinco sai.

### O gesto da marca

O número em **serifa itálica vermelha**. É o que está no logotipo e no site da
FMP, e é a assinatura da plataforma: o total é manchete, a tabela é dado. Nunca
na célula — 500 linhas em itálico não são ênfase, são uma tabela ilegível.

### O que esta plataforma não é

Deliberadamente evitado: degradê roxo-azul, vidro fosco, ícone dentro de círculo
colorido, emoji em título, *hero* genérico, sombra pesada, canto arredondado
demais, e o par de fonte e ícones que todo projeto gerado repete.

*(As seções 5 a 8 — sistema de cores, tipografia, componentes, estados e como
criar uma tela nova — são escritas junto com a fundação técnica, na fase
seguinte.)*

---

## 9 · Lista de decisões (o que precisa do seu ok)

| # | Decisão | Por que está parada | Estado |
| --- | --- | --- | --- |
| D1 | Etapa 5 (streaming de etapas ao vivo, SSE) foi **pulada** | Nenhuma operação passa de 421 ms; barra de etapas sobre 400 ms seria encenação, e a própria Etapa 5 manda pular quando não há espera. Proposta guardada para quando entrar IA, relatório pesado ou importação de arquivo. | Pulada, com medição |
| D2 | Textos da interface ficam como estão | ~80 trechos, 19 rótulos de botão e 30 expressões regulares estão presos pelos testes. Reescrever texto quebraria a suíte, e o prompt proíbe mexer no que teste procura. | Aguardando ok |
| D3 | `scripts/testar-contraste.ts` terá os pares de cor atualizados | O teste fixa hexadecimais. Quando os tokens mudarem de valor, ele precisa acompanhar, senão passa a conferir cor que não existe mais. É fixture de desenho, não regra de negócio. | Aguardando ok |
| D4 | `e2e-alertas` continua falhando | Já falhava na partida, por fragilidade de data no próprio teste. O prompt manda não consertar o que já falhava. | Registrado |
| D5 | **Esqueleto de carregamento existe no kit, mas não está montado em nenhuma rota** | Pus um `loading.tsx` em `/custos` e ele quebrou 4 verificações do `e2e-navegacao`: a rota passou a ser transmitida em fluxo e o teste contava as linhas antes de o React trocar o esqueleto pelo conteúdo. Removi. O motivo de fundo é que a espera não existe — a lista responde em 106–150 ms, e a própria regra 10 deste documento diz que espera só aparece se existir. `Esqueleto` e `EsqueletoDeLista` ficam prontos no kit para a primeira tela que realmente demore. | Removido, com medição |
| D6 | O seletor "Agrupar" foi **consertado**, não redesenhado | Não é mudança de desenho: o controle não funcionava quando se chegava à lista pelo menu, que é o caminho mais usado. Era uma `<script>` dentro de componente cliente, que o React não executa ao renderizar no navegador. Virou `useEffect`. Comportamento idêntico ao que a tela sempre prometeu. | Feito |
| D7 | `color-scheme` passou a ser declarado | No escuro, caixa de seleção e lista do `<select>` continuavam brancas: são pintadas pelo navegador, não pelo CSS. Uma linha em `:root`. Sem isso o tema escuro fica pela metade. | Feito |

---

## 10 · Estado do trabalho

| Fase | O que entrou | Situação |
| --- | --- | --- |
| 0 · Linha de base | medições, inventário, prints de 20 telas | fechada |
| 1 · Entender | este documento, seções 1 a 3 | fechada |
| 2 · Fundação | `tokens.css`, cores de estado, `estados.tsx`, `tema.tsx` | fechada |
| 3 · Tela mais usada (`/custos`) | controle consertado, estado vazio, alvos de toque, `color-scheme` | **aguardando sua conferência** |
| 4 · Demais telas, em lotes | — | não começou |

O seletor de tema (`src/components/tema.tsx`) está escrito e **não montado**: entra
quando todas as telas estiverem conferidas no escuro, no fim da fase 4.

