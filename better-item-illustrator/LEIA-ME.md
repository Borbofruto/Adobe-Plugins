# Better Item para Illustrator 0.5.2

Painel de alinhamento e distribuição para o Adobe Illustrator, adaptado do add-on
[Better Item](https://github.com/Borbofruto/Blender-Plugins/tree/main/src/better_item) do Blender.
Funciona com **objetos**, **pontos de ancoragem** e **segmentos**, com referências de
**chave**, **prancheta** e **limites da seleção**, e distribui por **centro de massa** e **até contato**
com a geometria real. Inclui um painel **Transformar** (dimensões e rotação de objetos; âncora e
alças de pontos, como coordenada ou vetor) e o **ajuste de alças** por listas ordenadas de ângulos e
magnitudes.

Versão inicial, ainda não validada dentro do Illustrator. Veja "Suposições a confirmar".

## Por que CEP + ExtendScript

O UXP do Illustrator ainda não está aberto a desenvolvedores de fora da Adobe (2026): não há API
pública nem documentação. O caminho público para um painel persistente é o CEP, com ExtendScript
acessando o modelo de objetos (inclusive `pathPoints` e o estado de seleção de cada ponto).
Toda a matemática fica em `host/core.jsx`, em JavaScript puro e sem depender do Illustrator, para
poder migrar para UXP quando ele for liberado.

## Instalar (Windows)

1. Feche o Illustrator.
2. No PowerShell, dentro desta pasta:
   `powershell -ExecutionPolicy Bypass -File install\instalar-windows.ps1`
   (use `-Link` para apontar direto para esta pasta e ver as edições sem reinstalar).
3. Abra o Illustrator e vá em **Janela > Extensões > Better Item**.

O script liga o `PlayerDebugMode` do CEP (necessário para extensões sem assinatura) e copia o
painel para `%APPDATA%\Adobe\CEP\extensions`. No macOS use `sh install/instalar-macos.sh`.
Para depurar o painel, abra `http://localhost:8088` no Chrome com o painel aberto.

## Como usar

O painel tem três abas: **Alinhar**, **Transformar** e **Alças**. A unidade (pt, mm, px) fica no rodapé.

**Ícones:** as opções que existem no Illustrator usam ícones com a mesma leitura dos painéis dele
(Alinhar, Transformar, Controle), desenhados para o plugin. Todo ícone tem uma dica com o nome da
opção ao parar o mouse em cima. Opções que só existem no Better Item têm ícone e texto.

### Alinhar

**Alvo** define o que se move junto:

| Alvo | Seleção no Illustrator | Unidade |
|---|---|---|
| Objetos | Seleção (V) | cada objeto ou grupo de nível superior |
| Pontos | Seleção Direta (A) | cada ponto de ancoragem selecionado, com as alças |
| Segmentos | Seleção Direta (A) sobre as linhas | cada cadeia contínua de segmentos selecionados |

**Chave**: selecione um objeto, um ponto ou um segmento (conforme o alvo) e clique em
*Definir da seleção*. A chave fica gravada no documento, numa etiqueta invisível do item, e nunca
se move. No alinhamento ela é a referência; na distribuição com espaçamento fixo, ela fica parada
e o resto se arranja em volta dela, como no Better Item.

O Illustrator não deixa plugins lerem o objeto-chave nativo dele (o clique extra num item já
selecionado), então a chave do Better Item é definida pelo painel, num fluxo quase igual: com
vários objetos selecionados, clique em *Definir chave* (o botão pulsa), depois clique no objeto que
será a chave. A seleção volta sozinha. Clicar no botão de novo, Esc no painel ou 30 s sem clique
cancelam. Com um único item selecionado, ele vira a chave na hora. Com *Alinhar a objeto-chave*,
o botão *Definir chave* aparece logo abaixo.

**Orientação**: os eixos X e Y. *Global* é horizontal/vertical. *Ângulo* gira os eixos.
*Segmento-chave* usa a direção do segmento (ou linha) definido como chave. Com isso dá para,
por exemplo, alinhar pontos **sobre a linha** de um segmento: Alvo Pontos, Orientação
Segmento, Alinhar a objeto-chave, botão de alinhar ao centro em Y.

#### Alinhar

- Sete botões com os ícones do painel Alinhar do Illustrator: esquerda, centro e direita em X;
  topo, centro e base em Y (na orientação escolhida); e centralizar nos dois eixos de uma vez.
- **Alinhar a**: **seleção**, **prancheta ativa** ou **objeto-chave**, com os mesmos ícones do
  Illustrator.
- **Medir por**: **limites** (Mín/Centro/Máx na direção do eixo, com as curvas medidas exatamente,
  sem o traço) ou **centro de massa** (o símbolo de quadrantes).

#### Distribuir

**Direção** escolhe X ou Y, e **Medir por** escolhe a base (os ícones giram junto com a direção):

| Base | O que fica igual |
|---|---|
| Centros dos limites | a distância entre os centros das caixas |
| Centro de massa (superfície) | a distância entre os centroides das áreas preenchidas |
| Vão entre limites | o vão entre as caixas projetadas na direção |
| Até contato (geometria real) | o vão entre os contornos de verdade, medido na direção |

- **Espaçamento fixo**: intervalo ou vão com o valor dado (pt, mm ou px). Com 0 e *Até contato*,
  os itens se encostam pelos contornos reais. A chave, se selecionada, fica parada; sem chave,
  o primeiro item na direção fica parado.
- **Entre extremos**: as pontas ficam no lugar (ou encostam nas bordas da prancheta) e os vãos
  ficam iguais.
- **Entre** (só em Entre extremos): itens das pontas ou bordas da prancheta.
- **Medir vãos** mostra o espaçamento atual, uniforme ou misto, sem mover nada.

A ordem é a posição ao longo da direção. Itens empatados são recusados com uma mensagem, em vez de
uma ordem inventada.


### Transformar

Acompanha a seleção sozinho (lê a cada 0,3 s enquanto a aba está aberta, sem mexer no documento).

**Tudo em tempo real, sem botão de aplicar:** digitar, as flechinhas do campo, as setas do teclado
e a roda do mouse (com o campo focado) mudam o objeto na hora. Shift multiplica o passo por 10 e
Alt divide por 10. O mesmo vale para o valor de **Espaçamento fixo** na aba Alinhar, que
redistribui a seleção a cada mudança, mantendo a ordem dos itens enquanto o campo estiver em uso
(valores negativos cruzam os itens sem embaralhar). Digitando, o valor é aplicado após uma pausa
curta, para "100" não passar por 1 e 10. Cada passo vira um passo de Ctrl+Z, como nos painéis do
Illustrator.

**Contas nos campos:** todo campo numérico do painel aceita expressões, como `272-50` ou
`34 * ((14-50)/3)`. Valem `+ - * /`, `^` (potência), parênteses, sinal negativo e vírgula ou ponto
decimal (`×`, `x`, `÷` e `:` também funcionam). Um número sozinho vai para o documento enquanto você
digita; uma conta é resolvida ao apertar Enter ou sair do campo, e o resultado fica no lugar dela.
Se a conta não fizer sentido, o campo volta ao valor anterior e a mensagem aparece no rodapé. As
contas são lidas por um interpretador próprio (client/calc.js), nunca executadas como código.

- **Objeto**: X e Y do ponto de referência escolhido, largura (L) e altura (A) da geometria (sem o
  traço), com opção de manter a proporção, e rotação. O campo de rotação é **absoluto**: o painel
  gira a seleção só pela diferença entre o valor novo e o mostrado. A rotação vem de:
  1. a rotação que o Illustrator guarda (`BBAccumRotation`), quando todos os itens têm a mesma;
  2. senão, é **inferida pela geometria**: o eixo principal de inércia da área (exato, pelas
     Béziers) quando a forma é alongada; para formas sem eixo dominante (quadrado, estrela
     regular), o ângulo do retângulo de menor área que envolve a seleção; para formas sem
     orientação (círculo), 0°. A inferência é módulo 90°, em (-45°, 45°].
  Ao girar pelo painel, cada item passa a guardar a rotação, então o valor continua o mesmo ao
  clicar fora e voltar. L e A são medidas nesses eixos girados, e o ponto de referência fica parado.
- **Ponto** (seleção parcial com a Seleção Direta): a âncora e as duas alças, na aba
  **Coordenadas** (X/Y) ou **Vetor** (comprimento e ângulo em relação à âncora). Mover a âncora
  leva as alças junto, a menos que a opção seja desligada. Com vários pontos, mostra o primeiro e
  a edição pede um único ponto.

Coordenadas relativas à prancheta ativa, com Y para baixo, como no painel Transformar do
Illustrator. Ângulos em graus, anti-horários a partir da direita.

### Alças

Duas listas ordenadas, uma de **ângulos** e outra de **magnitudes**; a ordem é a prioridade.
*Ajustar alças* leva cada alça, sempre, ao valor mais próximo de cada lista marcada e, se dois
valores ficarem à mesma distância, vale o que estiver mais acima. Adicionar um valor marca a lista.
Cada item é um campo editável (digitar, flechinhas, setas e roda; Shift x10, Alt x0,1), e as setas
de subir e descer mudam a prioridade; a lixeira remove o item.

- Ângulos contam como **direção** (180° = 0°), a não ser que *Considerar o sentido* esteja ligado.
- **Manter pontos suaves**: num ponto suave, as duas alças giram juntas pelo ajuste da alça mais
  próxima de um ângulo da lista. A magnitude muda o comprimento sem mudar a direção, então a
  suavidade se mantém.
- Alças recolhidas ficam como estão.
- Com pontos selecionados pela Seleção Direta, só eles mudam; com objetos inteiros, todos os pontos.


### Tipos de alça

Como no Blender, cada ponto tem um tipo, guardado no caminho:

| Tipo | Comportamento | No Illustrator |
|---|---|---|
| Livre | alças independentes | ponto de canto |
| Alinhada | alças sempre opostas, cada uma com seu comprimento; editar uma pelo painel gira a outra | ponto suave |
| Vetor | cada alça aponta para o vizinho, a 1/3 da distância (segmentos retos) | ponto de canto |
| Automática | alças calculadas pelos vizinhos com curvatura de arco: quatro pontos formam um círculo | ponto suave |

O tipo aparece e muda no **Transformar** (vale para todos os pontos selecionados) e na aba
**Alças** (pontos selecionados ou todos do objeto). Editar uma alça Automática a torna Alinhada, e
editar uma Vetor a torna Livre, inclusive pelo ajuste de alças. Quando o plugin move pontos
(Transformar ou Alinhar), as alças Vetor e Automática deles e dos vizinhos são recalculadas. O
Illustrator não deixa scripts rodarem durante um arraste com as ferramentas nativas; depois de
mexer assim, use **Recalcular Vetor/Automática**. Se o número de pontos do caminho mudar (adicionar
ou apagar pontos), os tipos voltam a vir do Illustrator (suave = Alinhada, canto = Livre). O
*Auto Clamped* do Blender ficou de fora: ele serve para curvas de animação, não para desenho.

## Como a geometria é calculada

- **Limites**: extensão exata das Béziers cúbicas projetadas no eixo (raízes da derivada), em
  qualquer ângulo. Não é a caixa do Illustrator girada.
- **Centro de massa**: teorema de Green com quadratura de Gauss-Legendre de 5 pontos, exato para
  cúbicas. Caminhos compostos usam par-ímpar (furos descontam área). Grupos somam as áreas das
  partes. Grupos com máscara usam só o caminho de recorte. Textos são convertidos em contornos
  temporários para medir os glifos. Sem área preenchida, vale o centroide do traço e, por último,
  o centro dos limites. Imagens e outros itens usam o retângulo dos limites.
- **Até contato**: os contornos viram polilinhas com desvio de no máximo 0,02 pt. O vão é a
  menor distância que o item de trás percorre na direção até tocar o da frente (raios de cada
  vértice contra os segmentos do outro, nos dois sentidos). Como os itens só se movem nessa
  direção, o vão muda exatamente pelo deslocamento, então a distribuição sai em uma passada, sem
  iteração. Se dois itens nunca se tocariam naquela direção, o par usa o vão entre limites e o
  painel avisa.

## Testes

`npm test` roda o núcleo geométrico (círculos, formas em L, furos, contato entre círculos e
triângulos, chave, prancheta, direção girada) e a ponte `host.jsx` contra um DOM simulado do
Illustrator. Os dois arquivos `.jsx` também passam por um parser ES3, como o ExtendScript exige.

## Suposições a confirmar no Illustrator

1. **Segmentos selecionados**: o script não informa segmentos diretamente. Um segmento conta
   como selecionado quando os seus dois pontos têm algum estado de seleção (âncora ou alça).
2. **Desfazer**: espero que cada clique vire um único passo de Ctrl+Z, mas isso depende de como o
   Illustrator agrupa o `evalScript`.
3. **Traço**: limites e contato usam o caminho, sem a espessura do traço. Dá para adicionar a
   opção "limites visíveis" depois.
4. **Regra de preenchimento**: compostos com regra diferente de zero e furos no mesmo sentido
   ficam como par-ímpar.
5. **Rotação guardada**: leio e atualizo a etiqueta `BBAccumRotation`, que o Illustrator usa para
   a caixa delimitadora girada. O evento `afterSelectionChanged` pode não existir; por isso há
   também a leitura periódica.
6. Movimento de objetos via `position` e de pontos via `anchor`/alças, no sistema de coordenadas
   do documento (Y para cima), restaurado depois de cada ação.

## Estrutura

```
CSXS/manifest.xml     manifesto CEP (Illustrator 26+)
client/               painel (HTML/CSS/JS)
host/core.jsx         geometria pura (ES3, testável em Node)
host/host.jsx         ponte com o DOM do Illustrator
install/              scripts de instalação para Windows e macOS
tests/                testes do núcleo e da ponte
```

Licença GPL-3.0-or-later, a mesma do Better Item.
