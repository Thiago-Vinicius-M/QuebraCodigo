import { MAPAS } from "../constantes.js";
import { esperar } from "../sistemas/encenacao.js";
import { distanciaNaFrente, executarPrograma, mostrarVisao } from "./comandosRobo.js";

// Ato 1 de "O Computador Não Adivinha Nada": o robô que não sabe quanto andar.
// Texto e encenação seguem docs/motor-licoes/licao-01-roteiro-narrativo.md (cenas 1.1 a 1.5).

const TITULO_TERMINAL = "TERMINAL DE EMERGÊNCIA · BYTE";

function limparMarcas(ctx) {
  for (const m of ctx.marcas.splice(0)) m.destruir();
}

// Byte volta de ré até a estação depois de uma tentativa errada.
async function voltarAoInicio(ctx) {
  limparMarcas(ctx);
  const { x, y } = ctx.pontos.spawn_byte;
  await ctx.atores.byte.rodarAte(x, y, { velocidade: 90, re: true });
}

const fala = (quem, texto, extra = {}) => ({ fala: quem, texto, ...extra });

// Cena 1.3: o primeiro comando só tem robo.andar(), sem destino. O Byte está de frente para a câmera (de costas para
// a porta): a roda anda um bloco para a frente, para longe da porta, e para.
async function desafioSemDestino(ctx) {
  const programa = await ctx.ui.terminal({
    titulo: TITULO_TERMINAL,
    pecas: [{ id: "andar", rotulo: "robo.andar()" }],
    maxLinhas: 1,
    mensagem: "Toque na peça para colocar no programa e aperte EXECUTAR.",
  });
  await executarPrograma(programa, ctx);
  await esperar(ctx.cena, 700);
  ctx.ui.fecharTerminal();
}

// Cena 1.4: o holograma. O Byte volta, vira para a porta e mostra os blocos que enxerga, cada um com nome.
async function mostrarHolograma(ctx) {
  await voltarAoInicio(ctx);
  ctx.byte.virar("cima").repousar();
  await esperar(ctx.cena, 300);
  ctx.holograma = mostrarVisao(ctx, 5);
  await esperar(ctx.cena, 900);
}

// Cena 1.5: com a distância. O aluno escolhe o número ou toca num bloco da linha de visão. Repete até parar na frente da porta.
async function desafioComDestino(ctx) {
  const { byte, grade, pontos, ui } = ctx;
  limparMarcas(ctx);
  byte.repousar();
  const destino = grade.blocoDe(pontos.porta_frente.x, pontos.porta_frente.y);
  const distPorta = grade.blocoDe(byte.x, byte.y).r - destino.r;
  ctx.cliqueMapa = (alvo) => {
    const d = distanciaNaFrente(ctx, alvo);
    if (d == null) return;
    ui.blocoClicado(d);
    ctx.efeitos.cintilar(alvo.x, alvo.y);
  };

  let erros = 0;
  for (;;) {
    const programa = await ui.terminal({
      titulo: TITULO_TERMINAL,
      pecas: [{ id: "andar", rotulo: "robo.andar", parametro: { tipo: "numero", min: 1, max: 6 } }],
      maxLinhas: 1,
      programa: [{ peca: "andar", valor: null }],
      mensagem: erros === 0 ? "Quantos blocos? Escolha o número ou toque num bloco da linha de visão do Byte." : null,
      dica: erros >= 2 ? { peca: "andar", valor: distPorta } : null,
    });
    const resultado = await executarPrograma(programa, ctx);
    const chegou = grade.blocoDe(byte.x, byte.y);
    if (!resultado.erro && chegou.r === destino.r && Math.abs(chegou.c - destino.c) <= 1) break;

    erros++;
    const reacao = resultado.erro === "bateu"
      ? "Também fez exatamente o que você pediu. Infelizmente."
      : "Faltou chão. A roda fez exatamente o que você pediu.";
    const passos = [fala("byte", reacao, { expressao: "confuso" })];
    if (erros === 2) passos.push(fala("byte", "Dica: conta os blocos acesos entre mim e a porta."));
    for (const passo of passos) await ctx.executar(passo);
    ui.fecharFala();
    await voltarAoInicio(ctx);
    byte.virar("cima").repousar();
  }

  ctx.cliqueMapa = null;
  ctx.holograma?.destruir();
  ui.fecharTerminal();
  ctx.efeitos.explosao(byte.x, byte.y - 8);
  await ctx.executar(fala("byte", "Na mosca!", { expressao: "interagindo" }));
}

// Cena 1.2: o tropeço religa o Byte. Luzes voltam piscando, a tela dele acende com chiado.
async function religarByte(ctx) {
  const { byte, efeitos, cena } = ctx;
  efeitos.tremer(0.01, 260);
  byte.clearTint();
  byte.setDanificado(true).repousar();
  ctx.faiscas = efeitos.faiscas(byte, 5, 9);
  await efeitos.ambiente(0.5, { tremular: true });
  await esperar(cena, 300);
}

export const ATO1 = {
  id: "ato1",
  proximo: "ato2",
  mapa: MAPAS.salaRecarga,
  // Estado inicial: sala na penumbra, Byte desligado (olhos fechados, escurecido), Lito fora de cena.
  preparar(ctx) {
    const { byte, lito } = ctx.atores;
    byte.emCena = true;
    byte.virar("baixo");
    byte.setFrame(3); // olhos fechados
    byte.anims.stop();
    byte.setTint(0x7080a0);
    lito.setVisible(false);
    ctx.efeitos.ambiente(0.3, { duracao: 0 });
  },
  passos: [
    { tituloAto: { ato: "ATO 1 · COMANDOS E PARÂMETROS", nome: "O robô que não sabe quanto andar" } },

    // 1.1 abertura
    { posicionar: "lito", em: "lito_entrada", direcao: "baixo" },
    { esperar: 400 },
    { mover: "lito", ate: "lito_tropeco", velocidade: 52 },

    // 1.2 o esbarrão
    { paralelo: [{ encenar: "lito", estado: "surpreso" }, { efeito: religarByte }] },
    fala("byte", "SISTEMA... reiniciando... Ai. Quem estacionou um humano no meu caminho?"),
    fala("lito", "Desculpa! Eu não te vi! ...Espera. Você fala?", { expressao: "surpreso" }),
    fala("byte", "Falo, penso e conto piada. Só não ando."),
    fala("lito", "Como assim?"),
    fala("byte", "Queimou a peça que liga minha cabeça à minha roda. Eu mando, a roda não escuta."),
    fala("byte", "Preciso chegar na máquina de reparos, lá do outro lado da oficina."),
    fala("byte", "Mas tem um jeito. Olha aqui no meu ombro."),

    // 1.3 o terminal (o Byte continua de frente para a câmera, de costas para a porta)
    { mover: "lito", ate: "lito_terminal", velocidade: 60 },
    { virar: "lito", direcao: "lado" },
    fala("byte", "Terminal de emergência. Ele fala direto com a roda, sem passar pela minha cabeça."),
    fala("byte", "A roda faz exatamente o que estiver escrito. Nem mais, nem menos."),
    fala("byte", "Primeiro passo: chegar na porta. Me faz andar!"),
    { desafio: desafioSemDestino },
    fala("byte", "...Você disse O QUE fazer. Não disse PARA ONDE ir.", { expressao: "confuso" }),
    fala("byte", "\"Andar\" para a roda é andar para a frente. E a minha frente era... o lado contrário da porta."),
    fala("lito", "Mas você sabe onde fica a porta!"),
    fala("byte", "Sei. Eu sei exatamente. Olha o que eu enxergo:"),

    // 1.4 o holograma: o campo de visão do Byte, com o nome de cada bloco
    { efeito: mostrarHolograma },
    fala("byte", "Meus olhos medem a linha na minha frente, bloco por bloco."),
    fala("lito", "Quatro blocos até a porta!"),
    fala("byte", "Eu SEI que são 4. Mas a roda não sabe... ela não lê pensamentos.", { expressao: "confuso" }),
    fala("byte", "Ainda bem, aliás."),
    fala("lito", "Então eu tenho que dizer quanto."),

    // 1.5 o parâmetro
    { desafio: desafioComDestino },

    // 1.6 fechamento
    fala("byte", "Viu? \"Andar\" diz o que fazer. O \"4\" diz quanto."),
    fala("byte", "Sem ele, a roda anda... e para em qualquer lugar."),
    { conceito: "Parâmetro", texto: "A informação extra que um comando precisa para ser executado. Em robo.andar(4), o 4 diz quantos blocos andar." },
  ],
};
