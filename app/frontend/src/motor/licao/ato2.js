import { MAPAS } from "../constantes.js";
import { UI, eventos } from "../eventos.js";
import { esperar } from "../sistemas/encenacao.js";
import { distanciaNaFrente, executarPrograma, mostrarVisao } from "./comandosRobo.js";
import { criarFigurante } from "./figurantes.js";
import { montarCenarioAto2 } from "./cenarioAto2.js";

// Ato 2 de "O Computador Não Adivinha Nada": o robô que não conhece o caminho.
// Texto e encenação seguem docs/motor-licoes/licao-01-roteiro-narrativo.md (cenas 2.1 a 2.4).

const TITULO_TERMINAL = "TERMINAL DE EMERGÊNCIA · BYTE";
const fala = (quem, texto, extra = {}) => ({ fala: quem, texto, ...extra });

async function dizer(ctx, ...passos) {
  for (const passo of passos) await ctx.executar(passo);
  ctx.ui.fecharFala();
}

function limparMarcas(ctx) {
  for (const m of ctx.marcas.splice(0)) m.destruir();
}

// Zoom da câmera com transição (0,5 = câmera afastada, o mapa quase inteiro na tela).
function zoom(ctx, valor, duracao = 900) {
  const camera = ctx.cena.cameras.main;
  return new Promise((resolve) => camera.zoomTo(valor, duracao, "Sine.easeInOut", false, (_c, t) => t === 1 && resolve()));
}

// Câmera afastada (zoom 0,5): o mapa preenche a largura da tela e segue o Byte; o terminal fica por cima, à direita.
// Câmera vai mostrar um ponto (porta, Tybe) no zoom normal e destaca; depois volta a seguir o Byte.
function mostrar(ctx, x, y, duracao = 1100) {
  const camera = ctx.cena.cameras.main;
  camera.stopFollow();
  return new Promise((resolve) => camera.pan(x, y, duracao, "Sine.easeInOut", false, (_c, t) => t === 1 && resolve()));
}
function destacar(ctx, x, y) {
  ctx.efeitos.explosao(x, y, [0x30f8f8, 0xffffff]);
  ctx.efeitos.cintilar(x, y - 10);
  const luz = ctx.efeitos.luz(x, y, 70, 0x30f8f8, 0.7);
  ctx.cena.tweens.add({ targets: luz, alpha: 0, delay: 1800, duration: 800, onComplete: () => luz.destroy() });
}
function enquadrarMapa(ctx, duracao = 900) {
  return aproximar(ctx, duracao);
}

async function aproximar(ctx, duracao = 900) {
  const camera = ctx.cena.cameras.main;
  await new Promise((resolve) => camera.pan(ctx.byte.x, ctx.byte.y, duracao, "Sine.easeInOut", false, (_c, t) => t === 1 && resolve()));
  camera.startFollow(ctx.byte, true, 0.08, 0.08);
}

// Volta o Byte (e o Lito) ao início, sem mostrar no terminal (é o roteiro reposicionando a cena).
async function voltarAoInicio(ctx) {
  limparMarcas(ctx);
  const { x, y } = ctx.pontos.spawn_byte;
  ctx.byte.setPosition(x, y).virar("cima").repousar();
  ctx.lito.colocarPes(ctx.pontos.lito_inicio.x, ctx.pontos.lito_inicio.y).virar("lado", true).repousar();
  ctx.efeitos.explosao(x, y, [0x30f8f8]);
  await esperar(ctx.cena, 300);
}

// Cena 2.2: até o Tybe, no fim do corredor, com robo.andar(BLOCO). Basta parar colado nele.
async function desafioAteTybe(ctx) {
  const { byte, grade, ui } = ctx;
  const tybe = grade.blocoDe(ctx.tybe.x, ctx.tybe.y);
  ctx.cliqueMapa = (a) => {
    const d = distanciaNaFrente(ctx, a);
    if (d != null) ui.blocoClicado(d);
  };
  let erros = 0;
  for (;;) {
    const visao = mostrarVisao(ctx);
    const programa = await ui.terminal({
      titulo: TITULO_TERMINAL,
      pecas: [
        { id: "andar", rotulo: "robo.andar", parametro: { tipo: "numero", min: 1, max: 14 } },
        { id: "virar", rotulo: "robo.virar", parametro: { tipo: "opcao", opcoes: ["esquerda", "direita"] } },
      ],
      maxLinhas: 6,
      mensagem: erros === 0 ? "Monte o caminho INTEIRO antes de executar: várias linhas, andar e virar em sequência. Toque na linha de visão para medir." : null,
    });
    visao.destruir();
    const resultado = await executarPrograma(programa, ctx);
    const em = grade.blocoDe(byte.x, byte.y);
    if (Math.abs(em.r - tybe.r) + Math.abs(em.c - tybe.c) === 1) break;
    erros++;
    // Parou no meio do caminho sem erro: nenhuma fala, só segue montando. Batida ainda comenta.
    if (resultado.erro === "bateu") await dizer(ctx, fala("byte", "Ai. Bati. Exatamente onde você mandou passar.", { expressao: "confuso" }));
    limparMarcas(ctx);
    // Nunca volta ao início: fica onde parou e o aluno manda o próximo comando dali.
  }
  ctx.cliqueMapa = null;
  ui.fecharTerminal();
  limparMarcas(ctx);
}

// Cena 2.3/2.4: o pen drive. A câmera fica afastada; tocar em QUALQUER coisa do mapa vira robo.irPara(alvo) e o Byte
// vai na hora. Cada coisa tem a sua reação. Termina quando ele chega na porta da oficina (lá em cima).
const REACOES = {
  sofa: ["Confortável. Mas não era aqui.", "Cinco minutinhos... não! Foco."],
  planta: ["Oi, planta. Você também não anda, né? Somos dois.", "Ela não me disse nada. Educada."],
  armarioDuplo: ["Armário. Trancado. Como a minha roda antes de você aparecer."],
  mesaTerminal: ["Um terminal! ...Que não fala com a minha roda. Próximo."],
  mesaTerminal_desligada: ["Desligado. Sei como é."],
  terminalPedestal: ["Esse terminal só mostra o clima. Lá fora: sol. Aqui dentro: eu, perdido."],
  terminalPedestal_desligado: ["Tela preta. Igual a minha quando você tropeçou em mim."],
  caixaLaranja: ["Caixa laranja. Dentro? Mais caixas, aposto."],
  caixaAzul: ["Caixa azul. A laranja é mais simpática."],
  caixaGrande: ["Uma caixa gigante. Ótimo lugar para não ser consertado."],
  luminariaParede: ["Luz! Bonita. Mas eu não escalo paredes."],
  prateleira: ["Prateleira de peças. Nenhuma é a minha. Já olhei."],
  extintor: ["Extintor. Espero não precisar dele hoje."],
  exaustorDuplo: ["Exaustor. Faz vento. Não conserta robô."],
  painelLuz: ["Painel de luz. Se eu mexer, apaga a oficina inteira. Não vou mexer."],
  bancadaFerramentas: ["Ferramentas! Mas quem usa é o braço da máquina de reparos, não eu."],
  gaveteiroVermelho: ["Gaveteiro vermelho. Tem parafuso aí dentro. Muito parafuso."],
  banqueta: ["Banqueta. Eu não sento. Eu estaciono."],
  ventiladorCanto: ["Ventilador. Refrescante. Inútil para a minha roda."],
  carrinhoFerramentas: ["Carrinho de ferramentas. Ele tem rodas que funcionam. Que inveja."],
  mesaCentro: ["Mesa. Alguém deixou café aqui. Robôs não tomam café. Infelizmente."],
  bancadaPecas: ["Peças avulsas. Nenhuma diz \"ligação cabeça-roda\"."],
  maquinaGerador: ["Tem um post-it aqui: \"NÃO MEXA!\". Assinado: todo mundo.", "Gerador. Muita energia, pouca conversa.", "Cheguei! ...No lugar errado. Mas cheguei."],
  indicadorStatus: ["Status: tudo verde. Menos eu."],
};
const REACOES_CIENTISTA = ["Oi, doutora! Não, eu não vim pedir café.", "Nem olhou. Deve estar no meio de um código.", "Bom dia! Digitando com dois dedos. Respeito."];
const REACOES_ROBO = ["BIP? ...Eu também não sei falar BIP direito.", "Ele tem rodas boas. Eu tenho um pen drive. Empate.", "Colega! Ele está ocupado. Eu também, teoricamente."];
const REACOES_VAZIO = ["Tá. Lugar nenhum. E agora?", "Você perdeu alguma coisa aqui?", "Chão. Muito bonito. Muito chão.", "Cheguei no meio do nada. Missão cumprida?"];

const sortear = (lista, n) => lista[n % lista.length];

// Vista geral para escolher o destino: a sala INTEIRA na tela e o terminal recolhido no canto (só a linha do comando).
function vistaGeral(ctx, ligar) {
  const camera = ctx.cena.cameras.main;
  eventos.emit(UI.terminalRecolher, ligar);
  if (ligar) {
    const { largura, altura } = ctx.sala;
    camera.stopFollow();
    camera.removeBounds();
    camera.pan(largura / 2, altura / 2, 600, "Sine.easeInOut");
    zoom(ctx, Math.min(camera.width / largura, camera.height / altura), 600); // tamanho real da tela (no retrato não é 640×360)
  } else {
    camera.setBounds(0, 0, ctx.sala.largura, ctx.sala.altura);
    camera.startFollow(ctx.byte, true, 0.08, 0.08);
    zoom(ctx, 1, 700);
  }
}

// Missão secundária (opcional): a Dra. Íris perdeu o celular. Um robô de serviço "engraçado demais" (treinado com um
// modelo de IA de humor) esconde o celular e espalha bilhetes com charadas. Se o aluno aceitar ajudar, a porta da
// oficina só abre depois de achar o celular; se recusar, a porta já leva ao ato 3. Dá para aceitar depois, tocando nela.
// `onde` = nome do objeto no mapa; `charada` = a pista que leva até ele; `achado` = fala ao chegar.
const CIENTISTA = "cientista_loiro";
const NOME_CIENTISTA = "DRA. ÍRIS";
const CACA = [
  {
    onde: "sofa",
    charada: "\"Comece onde ninguém trabalha: ali se senta, se cochila e se esquece da hora.\"",
    achado: "Tinha um bilhete entre as almofadas!",
  },
  {
    onde: "planta",
    charada: "\"Agora procure quem bebe luz e nunca sente sede. Verde, de folhas, mora num vaso.\"",
    achado: "Debaixo do vaso! Outro bilhete.",
  },
  {
    onde: "ventiladorCanto",
    charada: "\"Quem gira o dia inteiro sem sair do lugar, e só serve para espantar o calor?\"",
    achado: "Preso na grade do ventilador... mais um!",
  },
  {
    onde: "extintor",
    charada: "\"Último: sou vermelho, fico de pé no meio da oficina, perto do carrinho de ferramentas, e só me chamam na emergência.\"",
    achado: "Atrás do extintor... O CELULAR DA DOUTORA!",
  },
];
const TITULO_PEN = "TERMINAL · PEN DRIVE CONECTADO";
const AVISO_MAPA = "Toque em qualquer ponto do mapa: o Byte vai até lá";

// Distância (px) em que o Byte, passando com o Lito, "esbarra" na Dra. Íris e ela pede ajuda.
const RAIO_CIENTISTA = 80;

// Primeiro encontro com a Dra. Íris: ela reclama do celular e oferece a missão secundária.
async function encontrarCientista(ctx) {
  ctx.cientistaEncontrada = true;
  const c = ctx.cientista;
  await mostrar(ctx, c.x, c.y);
  destacar(ctx, c.x, c.y + 10);
  await dizer(
    ctx,
    fala("cientista", "De novo não! CADÊ O MEU CELULAR?!", { nome: NOME_CIENTISTA }),
    fala("lito", "Tudo bem com a senhora?"),
    fala("cientista", "Aquele robô laranja vive escondendo o meu celular. E ainda espalha bilhetes com dicas pela oficina para eu achar.", { nome: NOME_CIENTISTA }),
    fala("lito", "Por que ele faz isso?", { expressao: "surpreso" }),
    fala("cientista", "Estávamos treinando um modelo de IA para deixar ele mais engraçado, mas acho que saiu um pouco do controle.", { nome: NOME_CIENTISTA }),
    fala("cientista", "Se encontrar meu celular, eu te dou tokens infinitos desse modelo de IA.", { nome: NOME_CIENTISTA }),
    fala("byte", "Tokens infinitos... Tentador.", { expressao: "interagindo" }),
  );
  await oferecerMissao(ctx);
  await enquadrarMapa(ctx);
}

// Executa a viagem e avisa se o Byte passou perto da cientista em algum momento do caminho.
async function viajarVigiandoCientista(ctx, programa) {
  const { cena, byte, cientista } = ctx;
  let perto = false;
  const vigiar = () => {
    if (!perto && Math.hypot(byte.x - cientista.x, byte.y - cientista.y) <= RAIO_CIENTISTA) perto = true;
  };
  cena.events.on("update", vigiar);
  try {
    await executarPrograma(programa, ctx);
  } finally {
    cena.events.off("update", vigiar);
  }
  vigiar();
  return perto;
}

// Pergunta se o aluno quer a missão secundária. Devolve true se aceitou.
async function oferecerMissao(ctx) {
  ctx.ui.fecharFala();
  const i = await ctx.ui.escolha({
    rotulo: "MISSÃO SECUNDÁRIA",
    titulo: "Achar o celular da Dra. Íris?",
    texto: "Opcional. Se aceitar, a porta da oficina só abre depois que o celular aparecer. Se não, é só ir até a porta.",
    opcoes: [{ rotulo: "Ajudar a cientista" }, { rotulo: "Agora não, vou para a porta", secundaria: true }],
  });
  ctx.missaoCelular = i === 0 ? "aceita" : "recusada";
  if (ctx.missaoCelular === "aceita") {
    ctx.caca = 0;
    await dizer(
      ctx,
      fala("cientista", "Obrigada! O bilhete de hoje estava grudado no meu monitor:", { nome: NOME_CIENTISTA }),
      fala("cientista", CACA[0].charada, { nome: NOME_CIENTISTA }),
      fala("byte", "Charadas. Eu adoro charadas. Mentira. Mas vamos lá."),
    );
  } else {
    await dizer(ctx, fala("cientista", "Tudo bem. Se mudar de ideia, é só vir falar comigo.", { nome: NOME_CIENTISTA }));
  }
  return ctx.missaoCelular === "aceita";
}

// Celular desenhado (sem imagem): corpo escuro, tela ciano acesa.
function criarCelular(cena, x, y) {
  const g = cena.add.graphics({ x, y }).setDepth(2000);
  g.fillStyle(0x141a33, 1).fillRoundedRect(-6, -10, 12, 20, 2);
  g.fillStyle(0x30f8f8, 1).fillRect(-4, -7, 8, 12);
  g.fillStyle(0xffffff, 1).fillCircle(0, 7.5, 1);
  return g;
}

function textoDaPista(ctx) {
  if (ctx.missaoCelular !== "aceita" || ctx.celularAchado) return null;
  return `Missão secundária · pista ${ctx.caca + 1}/${CACA.length}: ${CACA[ctx.caca].charada}`;
}

async function desafioPenDrive(ctx) {
  const { ui, efeitos, grade } = ctx;
  const porta = ctx.pontos.destino_portaOficina;
  const blocoPorta = grade.blocoDe(porta.x, porta.y);
  const pecas = [{ id: "irPara", rotulo: "robo.irPara", parametro: { tipo: "opcao", opcoes: [] } }];
  const mensagem = "1) Toque em robo.irPara.  2) Toque em QUALQUER lugar do mapa: chão, móvel, pessoa, robô. O pen drive traça a rota na hora.";
  for (;;) {
    // Toca na peça robo.irPara → câmera se afasta e o aviso pede um ponto do mapa; toca no destino → o Byte vai.
    const enviado = ui.terminal({
      titulo: TITULO_PEN,
      pecas,
      maxLinhas: 1,
      mensagem: textoDaPista(ctx) ?? mensagem,
      dica: ctx.viagensTotal ? undefined : { peca: "irPara" },
    });
    await new Promise((resolve) => eventos.once(UI.terminalPeca, resolve));
    vistaGeral(ctx, true);
    ui.aviso(AVISO_MAPA);
    const alvo = await new Promise((resolve) => (ctx.cliqueMapa = resolve));
    ctx.cliqueMapa = null;
    ui.aviso(null);
    vistaGeral(ctx, false);
    ctx.viagensTotal = (ctx.viagensTotal ?? 0) + 1;
    // Objetivo: a porta de cima (a porta, os pilares dela ou o bloco na frente).
    const naPorta = ["porta", "pilarLuz"].includes(alvo.nome) || (alvo.c === blocoPorta.c && alvo.r === blocoPorta.r);
    const nome = naPorta ? "portaOficina" : alvo.tipo === "bloco" ? "chao" : alvo.nome;
    ctx.destinos[nome] = naPorta
      ? porta
      : alvo.tipo === "bloco"
        ? { x: alvo.x, y: alvo.y }
        : { x: alvo.sprite.x, y: alvo.sprite.y + alvo.sprite.displayHeight * (1 - alvo.sprite.originY) - 8 };
    efeitos.cintilar(alvo.x, alvo.y);
    limparMarcas(ctx);
    eventos.emit(UI.terminalExecutar, [{ peca: "irPara", valor: nome }]);
    await enviado;
    ui.painel({ titulo: TITULO_PEN, pecas, programa: [{ peca: "irPara", valor: nome }] });
    await esperar(ctx.cena, 250);
    const passouPerto = await viajarVigiandoCientista(ctx, [{ peca: "irPara", valor: nome }]);

    // Passou perto da Dra. Íris pela primeira vez: ela pede ajuda (só agora, nunca sozinha).
    if (passouPerto && !ctx.cientistaEncontrada) {
      await encontrarCientista(ctx);
      if (!naPorta) continue;
    }

    // Porta: abre, a não ser que o aluno tenha aceitado a missão e o celular ainda não tenha aparecido.
    if (naPorta) {
      if (ctx.missaoCelular !== "aceita" || ctx.celularAchado) return;
      await dizer(ctx, fala("byte", "Trancada. Promessa é promessa: primeiro o celular da doutora. A pista era: " + CACA[ctx.caca].charada, { expressao: "confuso" }));
      continue;
    }

    // A Dra. Íris: oferece a missão (se ainda não aceitou), repete a pista ou agradece.
    if (alvo.nome === CIENTISTA) {
      if (!ctx.cientistaEncontrada) await encontrarCientista(ctx);
      else if (ctx.missaoCelular !== "aceita") await oferecerMissao(ctx);
      else if (!ctx.celularAchado) await dizer(ctx, fala("cientista", "Achou? A pista era: " + CACA[ctx.caca].charada, { nome: NOME_CIENTISTA }));
      else await dizer(ctx, fala("cientista", "Obrigada de novo! Aproveitem os tokens.", { nome: NOME_CIENTISTA }));
      continue;
    }

    // Pista certa: próximo bilhete (ou o celular).
    const etapa = ctx.missaoCelular === "aceita" && !ctx.celularAchado ? CACA[ctx.caca] : null;
    if (etapa && alvo.nome === etapa.onde) {
      efeitos.explosao(alvo.sprite.x, alvo.sprite.y, [0xffb45a, 0xffffff]);
      ctx.caca++;
      if (ctx.caca >= CACA.length) {
        ctx.celularAchado = true;
        const celular = criarCelular(ctx.cena, alvo.sprite.x, alvo.sprite.y);
        await efeitos.flutuar(celular, ctx.byte.x, ctx.byte.y - 26, 700);
        await dizer(
          ctx,
          fala("byte", etapa.achado, { expressao: "interagindo" }),
          fala("cientista", "MEU CELULAR! Obrigada! Como prometido: tokens infinitos do modelo de IA para vocês.", { nome: NOME_CIENTISTA }),
          fala("lito", "Tokens infinitos! Agora sim, pra porta!"),
        );
        celular.destroy();
      } else {
        await dizer(ctx, fala("byte", etapa.achado), fala("byte", CACA[ctx.caca].charada));
      }
      continue;
    }

    // Chão vazio: sem fala. Móveis, pessoas e robôs: cada um tem a sua reação.
    if (alvo.tipo !== "bloco") {
      const n = (ctx.viagens = (ctx.viagens ?? 0) + 1);
      const frase = alvo.sprite === ctx.tybe
        ? "Tybe, valeu de novo! ...Não, ainda não tenho o bloqueador."
        : alvo.tipo === "figurante"
          ? sortear(alvo.nome.startsWith("robo") ? REACOES_ROBO : REACOES_CIENTISTA, n)
          : sortear(REACOES[alvo.nome] ?? ["Cheguei! ...No lugar errado. Mas cheguei."], n);
      await dizer(ctx, fala("byte", frase, { expressao: "confuso" }));
    }
  }
}

// Placa da oficina em cima da porta de cima: chave inglesa laranja numa placa com borda ciano, acesa.
function placaOficina(ctx) {
  const { cena, pontos, efeitos } = ctx;
  const { x, y } = pontos.placa_oficina ?? { x: 624, y: 20 };
  const g = cena.add.graphics().setDepth(5);
  g.fillStyle(0x141a33, 1).fillRoundedRect(x - 18, y + 14, 36, 22, 3);
  g.lineStyle(2, 0x30f8f8, 1).strokeRoundedRect(x - 18, y + 14, 36, 22, 3);
  g.lineStyle(4, 0xffb45a, 1).lineBetween(x - 9, y + 31, x + 5, y + 19);
  g.fillStyle(0xffb45a, 1).fillCircle(x + 7, y + 18, 5);
  g.fillStyle(0x141a33, 1).fillRect(x + 6, y + 12, 4, 6);
  efeitos.luz(x, y + 25, 60, 0x30f8f8, 0.5);
}

export const ATO2 = {
  id: "ato2",
  proximo: "ato3",
  mapa: MAPAS.oficinaAto2,
  preparar(ctx) {
    const { byte, lito } = ctx.atores;
    const { cena, pontos, figurantes } = ctx;
    byte.emCena = true;
    byte.virar("lado").setDanificado(true).repousar();
    ctx.faiscas = ctx.efeitos.faiscas(byte, 5, 9);
    lito.colocarPes(pontos.lito_inicio.x, pontos.lito_inicio.y).virar("lado").setVisible(true);
    lito.emCena = true;
    lito.repousar();
    ctx.efeitos.ambiente(0.5, { duracao: 0 });
    const camera = cena.cameras.main;
    camera.startFollow(byte, true, 0.08, 0.08);
    placaOficina(ctx);
    // Tybe: o robô do pen drive, parado no fim do corredor, olhando para o Byte.
    ctx.tybe = criarFigurante(cena, { folha: "robo_verde", x: pontos.tybe.x, y: pontos.tybe.y, dir: "lado" }).setFlipX(true);
    figurantes.push(ctx.tybe);
    const bt = ctx.grade.blocoDe(pontos.tybe.x, pontos.tybe.y);
    ctx.grade.bloquear(bt.c, bt.r);
    montarCenarioAto2(ctx);

    // Vida na oficina: cientistas de jaleco nas estações e robôs de serviço circulando.
    figurantes.push(criarFigurante(cena, { folha: "cientista_grisalho", x: 304, y: 226, dir: "cima", estado: "digitando" }));
    figurantes.push(criarFigurante(cena, { folha: "cientista_preto", x: 168, y: 482, dir: "cima", estado: "digitando" }));
    figurantes.push(criarFigurante(cena, { folha: "cientista_ruivo", x: 1000, y: 486, ate: { x: 1000, y: 700 } }));
    ctx.cientista = criarFigurante(cena, { folha: CIENTISTA, x: 1150, y: 546 });
    figurantes.push(ctx.cientista);
    figurantes.push(criarFigurante(cena, { folha: "robo_laranja", x: 860, y: 420, ate: { x: 980, y: 420 }, velocidade: 50 }));
    figurantes.push(criarFigurante(cena, { folha: "robo_laranja", x: 820, y: 236, ate: { x: 940, y: 236 }, velocidade: 55 }));
  },
  passos: [
    { tituloAto: { ato: "ATO 2 · ABSTRAÇÃO E SEQUÊNCIA", nome: "O robô que não conhece o caminho" } },

    // 2.1 a oficina: zoom out mostra tudo
    { efeito: async (ctx) => { const p = ctx.pontos.destino_portaOficina; await mostrar(ctx, p.x, p.y); destacar(ctx, p.x, p.y - 30); } },
    fala("byte", "Lá está ela. A porta da oficina de reparos, com a placa da chave inglesa."),
    fala("lito", "Fácil. É só ir até lá."),
    fala("byte", "\"Só\". Conta os blocos. E as curvas."),
    { efeito: (ctx) => aproximar(ctx) },

    // 2.2 o Tybe e o pen drive
    { efeito: async (ctx) => { await mostrar(ctx, ctx.tybe.x, ctx.tybe.y); destacar(ctx, ctx.tybe.x, ctx.tybe.y); } },
    fala("byte", "Espera... aquele no fim do corredor é o Tybe! Ele tem um pen drive com um algoritmo de rotas."),
    fala("lito", "Pen drive?! Sério?", { expressao: "surpreso" }),
    fala("byte", "Nuvem é para robô Elon Musk. A gente é underground."),
    { efeito: (ctx) => aproximar(ctx) },
    fala("byte", "Me leva até ele. Só que o corredor está cheio de caixas: em linha reta não dá."),
    fala("byte", "Escreve o caminho todo de uma vez: anda, vira, anda, vira... Eu executo linha por linha, na ordem."),
    { desafio: desafioAteTybe },
    fala("byte", "Tybe! Me empresta o pen drive? A roda não me obedece."),
    fala("tybe", "BIP. Empresto.", { nome: "TYBE" }),
    fala("tybe", "Mas vou querer o bloqueador de anúncios emprestado qualquer dia desses.", { nome: "TYBE" }),
    fala("byte", "Fechado. ...Ele nunca devolve nada.", { expressao: "interagindo" }),
    { efeito: (ctx) => { ctx.efeitos.explosao(ctx.byte.x, ctx.byte.y - 8); ctx.efeitos.cintilar(ctx.byte.x, ctx.byte.y - 14); } },
    fala("byte", "Conectado! Agora você só diz PARA ONDE. Qualquer lugar. A oficina fica naquela porta lá em cima, quando você quiser."),

    // 2.3 missão secundária (opcional): a Dra. Íris só pede ajuda quando o Byte passa perto dela (ver desafioPenDrive)
    { efeito: (ctx) => enquadrarMapa(ctx) },
    { desafio: desafioPenDrive },

    // 2.4 chegada
    { efeito: (ctx) => { ctx.ui.fecharTerminal(); ctx.efeitos.explosao(ctx.byte.x, ctx.byte.y); return aproximar(ctx); } },
    fala("byte", "Porta da oficina... CLIC.", { expressao: "interagindo" }),
    fala("lito", "Abriu! A oficina de reparos!"),
    fala("byte", "E eu atravessei a oficina inteira sem contar um bloco. O pen drive fez as contas."),
    fala("lito", "Quem escreveu esse algoritmo?"),
    fala("byte", "Alguém que teve paciência uma vez, para ninguém precisar ter de novo."),
    fala("byte", "Você ficaria surpreso com quantas vezes a gente usa o que outro já fez."),
    { conceito: "Abstração", texto: "Você diz o objetivo (irPara a porta da oficina); outra parte resolve o como (as dezenas de passos da rota)." },
  ],
};
