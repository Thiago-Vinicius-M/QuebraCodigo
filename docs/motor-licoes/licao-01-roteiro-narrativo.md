# Roteiro narrativo: "O Computador Não Adivinha Nada"

Primeira lição do módulo de jogos. Rascunho v1, para revisão. As pranchas de cada ato estão em
[`conceito/`](conceito/LEIAME.md).

## Premissa

Uma pessoa entra numa oficina e tropeça num robô desligado. É o Byte. Ele fala, pensa e faz piada, mas não anda:
queimou a peça que liga o processador (na cabeça) à roda. A roda agora só obedece ao terminal de emergência no
ombro dele, e obedece ao pé da letra. Para chegar à máquina de reparos, do outro lado da oficina, o Byte precisa de
alguém que digite as instruções.

A lição inteira é a mesma ideia vista de três jeitos:

| Ato | O Byte não sabe... | O aluno aprende | Conceitos |
|---|---|---|---|
| 1 | ...quanto andar | um comando precisa das informações certas | instrução, parâmetro, precisão |
| 2 | ...o caminho | a ordem importa; dá para pedir o objetivo e deixar outra parte resolver o como | sequência, abstração |
| 3 | ...qual chave | uma palavra pode significar várias coisas; é preciso dizer exatamente qual | ambiguidade, precisão, sequência |

Frase final: **o computador não adivinha o que você quer. Ele faz exatamente o que você diz.**

## Personagens

**LITO** (o protagonista): adolescente de moletom roxo, fone ciano no pescoço. Curioso, um pouco distraído, rápido no
humor. É quem digita no terminal: representa o aluno sem falar por ele.

**BYTE**: robô de cabeça-tela, antena, braços e rodas. Sabe muito, mas depende de quem digita. Fala curto, com
humor, nunca dá a resposta pronta. Expressões disponíveis: parado, feliz (interagindo), confuso, danificado.

**A RODA e O BRAÇO**: não falam. São as máquinas literais. Toda a graça vem de o Byte saber o que quer e as
máquinas fazerem só o que foi digitado.

## Convenções de encenação

- **Cena animada**: movimentos pré-programados; o aluno só avança os diálogos (clique, toque ou Espaço).
- **Momento de terminal**: a tela do ombro do Byte se abre com um brilho ciano, a cena escurece um pouco e o tempo
  "respira" (partículas desaceleram). É o único momento em que o aluno age.
- **Peças de comando**: o aluno monta os comandos clicando em peças (comando, parâmetro, valor) e aperta
  EXECUTAR. Não há digitação livre na lição 1. Na execução, a linha atual acende (com a marca "executando"),
  as já executadas apagam e o Byte age em sincronia com a linha acesa.
- **Terminal na lateral**: nos cenários pequenos, o terminal abre ao lado do Byte. No mapa grande (ato 2), ele se
  encaixa na lateral da tela e o mapa continua visível de cima enquanto o aluno monta e executa os comandos.
- **Blocos**: todo o cenário é uma grade de blocos de 32 px. Movimentos sempre de bloco em bloco; ao andar, os
  blocos percorridos acendem e são contados na tela.
- **Erro não pune**: cada erro produz uma consequência visível e engraçada, e o Byte comenta. Dicas progressivas:
  1º erro, só a reação; 2º erro, o Byte dá uma pista; 3º erro, a peça certa pisca no terminal.
- **Zona morta do terminal**: o canto superior direito da tela (cerca de 240×280 px lógicos de 640×360) é do
  terminal. Nada crucial para a história (objeto citado, alvo de comando, personagem que fala) pode ficar ali
  quando o terminal estiver aberto: posicione no mapa ou com a câmera fora dessa área.
- **Falas**: no máximo ~90 caracteres por balão, linguagem para 10 a 15 anos.
- Marcações: **[CÂMERA]**, **[FX]** (efeitos visuais), **[SOM]**, **[TERMINAL]**, **[CONCEITO]** (cartão que
  aparece rapidamente e vai para o resumo final).

---

## Ato 1: o robô que não sabe quanto andar

Cenário pequeno: sala de recarga (uma tela, cerca de 20×12 blocos). Porta de saída à direita do Byte, a 4 blocos.

### Cena 1.1: abertura

[CÂMERA] Tela preta. Abre devagar na sala de recarga, luzes baixas. O Byte está apagado na estação, de costas
para a porta de entrada.
[SOM] Zumbido de máquinas, um estalo elétrico de vez em quando.
[FX] Poeira ciano flutuando; uma faísca solta do Byte a cada poucos segundos.

Lito entra pela porta de baixo olhando para cima, para as luzes, sem ver o chão.

### Cena 1.2: o esbarrão

Lito tropeça no Byte. Pulo de susto (animação "surpreso").
[FX] Faíscas; a antena do Byte acende; a tela dele liga com chiado e mostra o rosto "danificado".
[CÂMERA] Tremida curta.

> **BYTE**: SISTEMA... reiniciando... Ai. Quem estacionou um humano no meu caminho?
> **LITO**: Desculpa! Eu não te vi! ...Espera. Você fala?
> **BYTE**: Falo, penso e conto piada. Só não ando.
> **LITO**: Como assim?
> **BYTE**: Queimou a peça que liga minha cabeça à minha roda. Eu mando, a roda não escuta.
> **BYTE**: Preciso chegar na máquina de reparos, lá do outro lado da oficina.
> **BYTE**: Mas tem um jeito. Olha aqui no meu ombro.

### Cena 1.3: o terminal

[FX] O terminal do ombro se abre, crescendo da placa do ombro direito, com brilho ciano. A cena escurece.

> **BYTE**: Terminal de emergência. Ele fala direto com a roda, sem passar pela minha cabeça.
> **BYTE**: A roda faz exatamente o que estiver escrito. Nem mais, nem menos.
> **BYTE**: Primeiro passo: chegar na porta. Me faz andar!

[TERMINAL] Uma única peça disponível: `robo.andar()`. Botão EXECUTAR.

**Execução de `robo.andar()`**: a roda dá um tranco, gira no lugar meio segundo e para. Rosto "confuso", "?"
amarelo sobre a cabeça. O terminal mostra: `! andar quanto? faltou a distância`.

> **BYTE**: Eu SEI que são 4 blocos! Mas a roda não sabe... ela não lê pensamentos.
> **BYTE**: Ainda bem, aliás.
> **LITO**: Então eu tenho que dizer quanto.

### Cena 1.4: o parâmetro

[TERMINAL] A peça muda para `robo.andar( _ )`, com um espaço para o número (seletor de 1 a 6).
[FX] Os 4 blocos até a porta aparecem tracejados no chão, sem número.

| Valor | O que acontece | Fala |
|---|---|---|
| 1 a 3 | Anda e para antes da porta; os blocos andados acendem e são contados. | **BYTE**: Faltou chão. A roda fez exatamente o que você pediu. |
| 5 ou 6 | Anda 4, bate na parede ao lado da porta (som cômico), volta meio bloco. | **BYTE**: Também fez exatamente o que você pediu. Infelizmente. |
| **4** | Os blocos acendem 1, 2, 3, 4 com um "plim" cada; o Byte para na frente da porta. | **BYTE**: Na mosca! |

Depois de um erro, o Byte volta ao ponto de partida (animação de ré) e o terminal reabre.

### Cena 1.5: fechamento do ato

[FX] Explosão pequena de partículas ciano; a porta se abre com luz.

> **BYTE**: Viu? "Andar" diz o que fazer. O "4" diz quanto.
> **BYTE**: Sem o 4, a roda tem uma ordem que não dá para cumprir.

[CONCEITO] **Parâmetro**: a informação extra que um comando precisa para ser executado.

A dupla atravessa a porta. Transição.

---

## Ato 2: o robô que não conhece o caminho

Cenário grande: a oficina inteira (40×30 blocos), com barreiras de caixas e bancadas no meio (proposta da prancha).
A máquina de reparos fica na plataforma do centro-norte.

### Cena 2.1: a oficina

[CÂMERA] Os dois entram por baixo, à esquerda. A câmera se afasta (zoom 1 → 0,5) e mostra a oficina toda.
[FX] Um farol ciano pulsa sobre a máquina de reparos.
A oficina tem vida: cientistas de jaleco trabalhando nas mesas e bancadas, um andando com uma prancheta, e robôs
de serviço (laranja e verde) circulando em rotas próprias. Eles não interagem com a lição; dão escala e movimento.

> **BYTE**: Lá está ela. A máquina de reparos.
> **LITO**: Fácil. É só ir até lá.
> **BYTE**: "Só". Conta os blocos.

[CÂMERA] Volta ao zoom normal, no Byte.

### Cena 2.2: a tentativa manual

[TERMINAL] Peças: `robo.andar( _ )` e `robo.virar( esquerda | direita )`. Até 6 linhas. Novidade: as linhas
podem ser reordenadas arrastando.

> **BYTE**: Monta o caminho comigo. Uma instrução por linha, na ordem.

Na execução, cada linha acende e o Byte faz um movimento por vez. Qualquer sequência curta termina contra uma
barreira (o caminho real exige mais de 6 linhas). Ao bater:

> **BYTE**: Ai. Até aqui estava certo. Depois... caixa.

Se a ordem das linhas estiver trocada (por exemplo, virar antes de andar), o Byte vai na direção errada:

> **BYTE**: Mesmas instruções, ordem diferente, lugar diferente. Que coisa.

[CONCEITO] **Sequência**: a ordem das instruções muda o resultado.

Depois da primeira batida (ou de um botão "pedir ajuda"):

> **BYTE**: Nesse ritmo eu chego na máquina de reparos no ano que vem.

O aluno não precisa resolver o caminho manualmente: a lição segue.

### Cena 2.3: o pen drive

O Byte abre um compartimento no peito e tira um pen drive.

> **LITO**: Pen drive?! Sério?
> **BYTE**: Nuvem é para robô mainstream. Eu sou underground.
> **BYTE**: Aqui dentro tem um algoritmo que calcula rotas. Você só diz PARA ONDE.

[FX] O pen drive entra no terminal do ombro; o terminal pisca roxo e mostra "PEN DRIVE CONECTADO".
[TERMINAL] Nova peça: `robo.irPara( _ )`, com destinos: `maquinaDeReparos`, `sofa`, `gerador`, `porta`.

| Destino | O que acontece | Fala |
|---|---|---|
| `sofa` | Rota calculada até o sofá; o Byte vai e se acomoda. | **BYTE**: Confortável. Mas não era aqui. |
| `gerador` ou `porta` | Vai até lá e para. | **BYTE**: Cheguei! ...No lugar errado. Mas cheguei. |
| **`maquinaDeReparos`** | Sequência da cena 2.4. | |

### Cena 2.4: a cascata

[CÂMERA] Zoom out até ver a oficina toda.
[TERMINAL] O terminal, encaixado na lateral, despeja o código gerado pelo algoritmo: um `robo.andar(1)` por bloco,
um `virar(...)` em cada curva e verificações de sensor. Na prancha são 53 linhas. Durante a execução, a linha atual
acende e uma linha de luz a liga ao bloco onde o Byte está; uma barra mostra o progresso ("linha 28 de 53"). Rodapé:
"1 linha escrita por você · 53 linhas executadas pelo Byte".
[FX] A rota se desenha bloco a bloco com uma linha de luz (roxo no começo, ciano no fim) desviando de todas as
barreiras. Pulsos de luz correm por ela.

O Byte percorre a rota (câmera acompanhando, zoom voltando a 1); Lito vai atrás. No caminho:

Reações dos figurantes no caminho:

> **CIENTISTA** (de costas, na mesa de terminal): O Byte andando de novo?!
> **ROBÔ DE SERVIÇO**: BIP? BIP-BIP!
> **BYTE**: Nem precisei contar um bloco!

> **LITO**: Quem escreveu esse algoritmo?
> **BYTE**: Alguém que teve paciência uma vez, para ninguém precisar ter de novo.
> **BYTE**: Você ficaria surpreso com quantas vezes a gente usa o que outro já fez.

[CONCEITO] **Abstração**: você diz o objetivo; outra parte resolve o como.

O Byte para na frente da plataforma. Transição.

---

## Ato 3: o robô que não adivinha qual chave

Cenário pequeno: baia de reparos (uma tela). Plataforma com braço mecânico no centro, bancada de ferramentas à
esquerda (chave de fenda, chave inglesa), gancho com a chave da porta perto do braço, gerador à direita com a
alavanca da chave geral na parede, bancada de peças com três conectores (azul, vermelho, amarelo).

### Cena 3.1: a baia

O Byte sobe na plataforma. A peça queimada aparece num close-up: um conector azul, preto de fuligem.

> **BYTE**: Daqui eu não alcanço as minhas costas. Quem troca a peça é o braço da oficina.
> **BYTE**: Vou ligar meu terminal nele.

[FX] Um cabo de luz sai do ombro do Byte e entra no braço; o braço acorda com um rangido.

> **BYTE**: Aviso: esse braço é ainda mais literal que a minha roda.

### Cena 3.2: "a chave"

> **BYTE**: Primeiro de tudo: a chave!

[TERMINAL] Peças: `braco.pegar( _ )` com o valor `chave` (único disponível).

**Execução**: o braço vai direto no gancho e pega a chave da porta, dourada, toda orgulhosa.
[FX] Brilho estelar na chave.

> **BYTE**: Essa é a chave da PORTA!
> **BYTE**: Eu falei chave GERAL... a de energia!
> **LITO**: Você só disse "chave".
> **BYTE**: ...Justo.

[TERMINAL] O valor `chave` se abre em opções: `chaveDeFenda`, `chaveInglesa`, `chaveDaPorta`, `chaveGeral`. Uma
peça nova aparece: `desligar( _ )`.

Se o aluno tentar `braco.pegar(chaveGeral)`: o braço puxa a alavanca da parede e não sai do lugar.

> **BYTE**: A chave geral não se pega. Se DESLIGA.

[CONCEITO] **Ambiguidade**: a mesma palavra pode significar coisas diferentes; diga exatamente qual.

### Cena 3.3: a sequência de reparo

[TERMINAL] Quatro peças embaralhadas para ordenar: `desligar(chaveGeral)`, `remover(pecaQuebrada)`,
`encaixar( _ )` e `ligar(chaveGeral)`. O `encaixar` pede qual conector: `conectorAzul`, `conectorVermelho` ou
`conectorAmarelo`.

| Erro | O que acontece | Fala |
|---|---|---|
| `remover` com a energia ligada | Faíscas grandes, a antena do Byte fica arrepiada, a tela pisca. Nada quebra. | **BYTE**: PISCA-PISCA! Eu avisei! Energia primeiro. |
| `encaixar` antes de `remover` | O braço bate a peça nova na velha, "clonc". | **BYTE**: Já tem uma peça aí. Queimada, mas tem. |
| Conector vermelho ou amarelo | A peça não encaixa; o braço tenta girar e desiste. | **BYTE**: Parecido não é igual. A que queimou era azul. |
| `ligar` antes de `encaixar` | A luz volta e cai na hora; o Byte treme. | **BYTE**: Ligar sem peça é só... um susto caro. |

Após cada erro, o braço desfaz o que fez e o terminal reabre com a sequência que o aluno montou.

### Cena 3.4: o reparo

**Execução correta**, linha por linha:
1. `desligar(chaveGeral)`: [FX] as luzes da baia apagam em onda; só fica a luz ciano de emergência.
2. `remover(pecaQuebrada)`: o braço tira o conector queimado; fumaça.
3. `encaixar(conectorAzul)`: clique metálico; anel de luz azul.
4. `ligar(chaveGeral)`: [FX] as luzes voltam em onda, o gerador gira, um pulso de energia sobe pelo Byte até a
   antena.

[FX] A tela do Byte reinicia, a roda gira sozinha pela primeira vez, ele dá uma volta na plataforma soltando
partículas e para de frente para o Lito. É o momento de maior "show de luzes" da lição.

### Cena 3.5: epílogo

> **BYTE**: Minha roda me escuta de novo!
> **LITO**: E agora? Você entende tudo sozinho?
> **BYTE**: Agora eu me mexo sozinho. Adivinhar o que você quer continua fora do meu alcance.
> **BYTE**: Toma. (entrega o pen drive) Um dia eu te explico como alguém escreve uma coisa dessas.

[CÂMERA] Abre devagar. Resumo na tela com os cartões de conceito coletados.

> **NARRAÇÃO**: O computador não adivinha o que você quer. Ele faz exatamente o que você diz.
> Se a instrução estiver incompleta, ambígua ou fora de ordem, o resultado também vai estar.

Fim da lição.

---

## O que o formato de roteiro precisa ganhar

O esquema versão 1 ([roteiro.md](roteiro.md)) cobre falas (`DIALOGUE`), narração (`NARRATION`) e fim (`END`), mas
não cobre:

- **Cenas animadas**: sequência de ações com tempo (mover personagem até um bloco, tocar animação, mover câmera,
  zoom, disparar efeito, esperar).
- **Momentos de terminal**: quais peças ficam disponíveis, valores possíveis e como validar a sequência.
- **Ramificação por resultado**: cada erro do terminal leva a uma reação diferente e volta ao mesmo terminal.

O esquema v1 proíbe gabaritos no roteiro (a resposta fica no exercício). O terminal deve seguir a mesma regra: o
roteiro diz quais peças existem; a sequência correta e o mapeamento erro → reação ficam no lado do exercício.

## Pendências

- Narração em áudio ou só texto.
- Número de tentativas antes de o Byte oferecer a solução em cada terminal.
- Aprovar as barreiras no mapa do ato 2 e a criação dos mapas pequenos dos atos 1 e 3 no Tiled.
- Duração alvo. Estimativa deste rascunho: 8 a 12 minutos.

## Revisão (23/11): campo de visão e blocos com nome

- **Campo de visão do Byte:** um holograma revela os blocos à frente dele, cada um com nome de planilha (letra da coluna + número da linha, ex.: J5).
- **`robo.andar(BLOCO)`:** anda para a frente até o bloco indicado. O aluno digita o nome ou toca no bloco no mapa. Se o bloco não estiver na linha da frente, dá erro. Isso prepara caminho relativo × absoluto.
- **Ato 1:** o Byte começa de frente para a câmera, de costas para a porta. `robo.andar()` dá um passo para longe da porta: "Você disse O QUE fazer. Não disse PARA ONDE ir." Depois ele vira, mostra o holograma, e o desafio é `robo.andar(J5)`.
- **Ato 2:** a máquina de reparos saiu do meio da oficina. O destino é a porta de cima, com uma placa de chave inglesa (a baia do ato 3). O gerador desceu para o canto inferior direito.
  - Na tentativa manual, o terminal oferece `andar(BLOCO)` + `virar`.
  - Com o pen drive, a câmera fica afastada e o mapa inteiro aparece à esquerda do terminal. Tocar em qualquer coisa (chão, móvel, cientista, robô) vira `robo.irPara(alvo)` na hora, e cada alvo tem a sua reação. A cena termina na porta da oficina.
