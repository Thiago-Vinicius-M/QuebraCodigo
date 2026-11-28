import { MAPAS } from "../constantes.js";
import { esperar } from "../sistemas/encenacao.js";
import { CORES_EFEITO } from "../sistemas/efeitos.js";
import { executarPrograma } from "./comandosRobo.js";
import { COMANDOS_BRACO } from "./comandosBraco.js";
import { TEXTURAS_PROPS } from "./props.js";

// Ato 3 de "O Computador Não Adivinha Nada": o robô que não adivinha qual chave.
// Texto e encenação seguem docs/motor-licoes/licao-01-roteiro-narrativo.md (cenas 3.1 a 3.5).

const TITULO_TERMINAL = "TERMINAL · BRAÇO DA BAIA";
const CONECTORES = ["conectorAzul", "conectorVermelho", "conectorAmarelo"];
const fala = (quem, texto, extra = {}) => ({ fala: quem, texto, ...extra });

async function dizer(ctx, ...passos) {
  for (const passo of passos) await ctx.executar(passo);
  ctx.ui.fecharFala();
}

// Coloca os objetos da história nos pontos do mapa e cria o estado da baia.
function prepararBaia(ctx) {
  const { cena, pontos } = ctx;
  const props = {};
  const origem = {};
  const colocar = (nome, ponto, textura = nome) => {
    const { x, y } = pontos[ponto];
    props[nome] = cena.add.image(x, y, TEXTURAS_PROPS[textura]).setDepth(y + 400);
    origem[nome] = { x, y };
  };
  colocar("chaveDaPorta", "gancho_chave");
  colocar("chaveDeFenda", "chave_fenda");
  colocar("chaveInglesa", "chave_inglesa");
  colocar("conectorAzul", "conector_azul");
  colocar("conectorVermelho", "conector_vermelho");
  colocar("conectorAmarelo", "conector_amarelo");
  const { x: ax, y: ay } = pontos.alavanca;
  const alavanca = cena.add.image(ax, ay, TEXTURAS_PROPS.chaveGeral_ligada).setDepth(-0.4);
  // A alavanca tem uma luz própria (LED), que some quando a energia cai junto com as do mapa.
  ctx.efeitos.luz(ax, ay, 22, CORES_EFEITO.vermelho, 0.5).doMapa = true;
  const pecaQueimada = cena.add.image(0, 0, TEXTURAS_PROPS.pecaQueimada).setVisible(false).setDepth(900);
  ctx.reparo = { energia: true, pecaVelha: true, pecaNova: null, segurando: null, props, origem, alavanca, pecaQueimada };
}

// Volta a baia ao estado inicial depois de uma tentativa errada (energia, peças, alavanca).
async function restaurarBaia(ctx) {
  const { reparo, efeitos } = ctx;
  if (reparo.segurando) {
    const { x, y } = reparo.origem[reparo.segurando];
    await efeitos.flutuar(reparo.props[reparo.segurando], x, y, 400);
    reparo.segurando = null;
  }
  for (const nome of CONECTORES) {
    const { x, y } = reparo.origem[nome];
    reparo.props[nome].setPosition(x, y).setVisible(true).setAngle(0);
  }
  reparo.pecaQueimada.setVisible(false);
  reparo.alavanca.setTexture(TEXTURAS_PROPS.chaveGeral_ligada);
  if (!reparo.energia) await efeitos.energia(true);
  Object.assign(reparo, { energia: true, pecaVelha: true, pecaNova: null });
}

// Cena 3.1: o cabo de luz do ombro do Byte até o braço.
async function conectarBraco(ctx) {
  const { byte, efeitos, pontos, cena } = ctx;
  const feixe = efeitos.feixe(byte.x - 5, byte.y - 2, pontos.garra.x, pontos.garra.y, CORES_EFEITO.roxo);
  await esperar(cena, 700);
  efeitos.cintilar(pontos.garra.x, pontos.garra.y, CORES_EFEITO.ciano);
  efeitos.tremer(0.004, 200);
  await esperar(cena, 300);
  feixe.destruir();
}

// Cena 3.2, parte 1: só existe a palavra solta "chave".
async function desafioChave(ctx) {
  const programa = await ctx.ui.terminal({
    titulo: TITULO_TERMINAL,
    pecas: [{ id: "pegar", rotulo: "braco.pegar", parametro: { tipo: "opcao", opcoes: ["chave"] } }],
    maxLinhas: 1,
    mensagem: "Monte o comando que o Byte pediu e aperte EXECUTAR.",
  });
  await executarPrograma(programa, ctx, COMANDOS_BRACO);
  await esperar(ctx.cena, 500);
}

// Cena 3.2, parte 2: as chaves com nome. Termina quando o aluno tenta pegar a chave geral (e descobre que ela se desliga).
async function desafioQualChave(ctx) {
  const reacoes = {
    chaveDeFenda: [fala("byte", "Chave de fenda. Útil depois, mas não é essa.", { expressao: "confuso" })],
    chaveInglesa: [fala("byte", "Chave inglesa. Também não. A que eu quero fica na parede.", { expressao: "confuso" })],
    chaveDaPorta: [fala("byte", "A da porta de novo? O braço gostou dela.", { expressao: "confuso" })],
  };
  let erros = 0;
  let programa = [];
  for (;;) {
    programa = await ctx.ui.terminal({
      titulo: TITULO_TERMINAL,
      pecas: [{ id: "pegar", rotulo: "braco.pegar", parametro: { tipo: "opcao", opcoes: ["chaveDeFenda", "chaveInglesa", "chaveDaPorta", "chaveGeral"] } }],
      maxLinhas: 1,
      programa,
      mensagem: erros === 0 ? "Agora cada chave tem nome. Qual o Byte quis dizer?" : null,
      dica: erros >= 2 ? { peca: "pegar", valor: "chaveGeral" } : null,
    });
    const resultado = await executarPrograma(programa, ctx, COMANDOS_BRACO);
    if (resultado.erro === "nao-se-pega") return;
    erros++;
    await dizer(ctx, ...(reacoes[resultado.pegou] ?? []), ...(erros === 2 ? [fala("byte", "Dica: a chave GERAL é aquela alavanca vermelha na parede, perto da bancada.")] : []));
  }
}

// Cena 3.3: a sequência de reparo. Repete até a peça certa entrar com a energia desligada e a energia voltar.
async function desafioReparo(ctx) {
  const reacoes = {
    choque: [fala("byte", "PISCA-PISCA! Eu avisei! Energia primeiro.", { expressao: "confuso" })],
    ocupado: [fala("byte", "Já tem uma peça aí. Queimada, mas tem.", { expressao: "confuso" })],
    cor: [fala("byte", "Parecido não é igual. A que queimou era azul.", { expressao: "confuso" })],
    "sem-peca": [fala("byte", "Ligar sem peça é só... um susto caro.", { expressao: "confuso" })],
    "nada-para-remover": [fala("byte", "Remover o quê? Já não tem nada aí.", { expressao: "confuso" })],
    incompleto: [fala("byte", "Quase! Mas eu continuo sem energia na roda. Falta alguma coisa.", { expressao: "confuso" })],
  };
  let erros = 0;
  // Programa começa vazio: o aluno monta a sequência sozinho, sem sugestões.
  let programa = [];
  for (;;) {
    programa = await ctx.ui.terminal({
      titulo: TITULO_TERMINAL,
      pecas: [
        { id: "desligar", rotulo: "braco.desligar(chaveGeral)" },
        { id: "remover", rotulo: "braco.remover(pecaQuebrada)" },
        { id: "encaixar", rotulo: "braco.encaixar", parametro: { tipo: "opcao", opcoes: CONECTORES } },
        { id: "ligar", rotulo: "braco.ligar(chaveGeral)" },
      ],
      maxLinhas: 4,
      usoUnico: true, // cada peça entra uma vez: some da barra ao ir para o programa
      programa,
      mensagem: erros === 0 ? "Monte a sequência do conserto, uma instrução por linha." : null,
    });
    const resultado = await executarPrograma(programa, ctx, COMANDOS_BRACO);
    const { reparo } = ctx;
    if (!resultado.erro && reparo.energia && reparo.pecaNova === "conectorAzul") return;
    erros++;
    const tipo = resultado.erro ?? "incompleto";
    const dica = erros === 2 ? [fala("byte", "Dica: primeiro desliga, depois troca a peça, por último liga de novo.")] : [];
    await dizer(ctx, ...(reacoes[tipo] ?? reacoes.incompleto), ...dica);
    await restaurarBaia(ctx);
  }
}

// Cena 3.4: o reparo dá certo. Energia sobe pelo Byte, a roda gira sozinha, volta comemorando na plataforma.
async function consertarByte(ctx) {
  const { byte, efeitos, cena, pontos } = ctx;
  ctx.ui.fecharTerminal();
  for (let i = 0; i < 4; i++) {
    efeitos.explosao(byte.x, byte.y + 10 - i * 8, [CORES_EFEITO.ciano, CORES_EFEITO.branco]);
    await esperar(cena, 140);
  }
  ctx.faiscas?.parar();
  ctx.faiscas = null;
  byte.setDanificado(false);
  efeitos.tremer(0.006, 300);
  await byte.encenar("interagindo");
  const { x, y } = pontos.byte_plataforma;
  for (const [dx, dy] of [[22, 0], [0, 14], [-22, 0], [0, -14], [0, 0]]) {
    await byte.rodarAte(x + dx, y + dy, { velocidade: 110 });
    efeitos.cintilar(byte.x, byte.y - 10, CORES_EFEITO.ciano);
  }
  byte.virar("baixo").repousar();
  efeitos.explosao(byte.x, byte.y - 6);
  await byte.encenar("interagindo");
}

export const ATO3 = {
  id: "ato3",
  mapa: MAPAS.baiaReparos,
  preparar(ctx) {
    const { byte, lito } = ctx.atores;
    byte.emCena = true;
    byte.virar("baixo").setDanificado(true).repousar();
    // A plataforma fica embaixo da porta: o Byte passa por cima dela, sempre na frente.
    byte.profundidadeMinima = 360;
    ctx.faiscas = ctx.efeitos.faiscas(byte, 5, 9);
    lito.setVisible(false);
    ctx.efeitos.ambiente(0.55, { duracao: 0 });
    prepararBaia(ctx);
    // A câmera acompanha o Byte: a baia é um pouco maior que a tela.
    ctx.cena.cameras.main.startFollow(byte, true, 0.08, 0.08);
  },
  passos: [
    { tituloAto: { ato: "ATO 3 · PRECISÃO E AMBIGUIDADE", nome: "O robô que não adivinha qual chave" } },

    // 3.1 a baia
    { mover: "byte", ate: "byte_porta", velocidade: 60 },
    { paralelo: [{ mover: "byte", ate: "byte_plataforma", velocidade: 50 }, { posicionar: "lito", em: "lito_entrada", direcao: "baixo" }] },
    { virar: "byte", direcao: "baixo" },
    { mover: "lito", ate: "lito_corredor", velocidade: 70 },
    { mover: "lito", ate: "lito_reparo", velocidade: 70 },
    { virar: "lito", direcao: "lado" },
    fala("byte", "Chegamos! Mas daqui eu não alcanço as minhas costas. Quem troca a peça é o braço da oficina."),
    fala("byte", "Vou ligar meu terminal nele."),
    { efeito: conectarBraco },
    fala("byte", "Aviso: esse braço é ainda mais literal que a minha roda."),

    // 3.2 "a chave"
    fala("byte", "Primeiro de tudo: a chave!"),
    { desafio: desafioChave },
    fala("byte", "Essa é a chave da PORTA!", { expressao: "confuso" }),
    fala("byte", "Eu falei chave GERAL... a de energia!"),
    fala("lito", "Você só disse \"chave\"."),
    fala("byte", "...Justo."),
    { desafio: desafioQualChave },
    fala("byte", "Ela não sai: está grudada na parede.", { expressao: "confuso" }),
    fala("lito", "É assim que a gente se sente quando pedem um código \"sem nenhum erro\": puxa, puxa... e não sai nada."),
    fala("byte", "A chave geral não se pega. Se DESLIGA."),
    { efeito: restaurarBaia },
    { conceito: "Ambiguidade", texto: "A mesma palavra pode significar coisas diferentes. \"Chave\" era a da porta, a de fenda, a inglesa ou a geral? Diga exatamente qual." },

    // 3.3 a sequência
    fala("byte", "Agora o reparo de verdade. Presta atenção, que aqui eu explico uma vez só."),
    { efeito: (ctx) => { ctx.efeitos.cintilar(ctx.byte.x, ctx.byte.y - 4); } },
    fala("byte", "Essa peça queimada nas minhas costas é um CONECTOR. É ele que leva as ordens da minha cabeça até a roda."),
    { efeito: (ctx) => { for (const k of ["conector_azul", "conector_vermelho", "conector_amarelo"]) { const p = ctx.pontos[k]; ctx.efeitos.cintilar(p.x, p.y); } } },
    fala("byte", "Na bancada tem três conectores. Cada cor carrega um tipo de sinal diferente."),
    fala("byte", "Vermelho leva energia. Amarelo leva som. AZUL leva movimento: é o da roda. O meu queimado era azul."),
    fala("lito", "E se eu puser o vermelho?"),
    fala("byte", "A roda recebe energia sem ordem nenhuma. Com o amarelo, eu viro uma caixinha de música. Tem que ser o azul."),
    fala("lito", "E a ordem?"),
    fala("byte", "Igual eletricista de verdade. Um: DESLIGAR a chave geral. Mexer em peça com energia dá choque."),
    fala("byte", "Dois: REMOVER a peça queimada. Não cabe peça nova em lugar ocupado."),
    fala("byte", "Três: ENCAIXAR o conector azul. Quatro: LIGAR a chave geral de novo, senão nada funciona."),
    fala("byte", "Quatro linhas, nessa ordem. Se trocar a ordem, o braço faz exatamente o que estiver escrito... e você vê o resultado."),
    { desafio: desafioReparo },

    // 3.4 o reparo
    { efeito: consertarByte },

    // 3.5 epílogo
    fala("byte", "Minha roda me escuta de novo!", { expressao: "interagindo" }),
    fala("lito", "E agora? Você entende tudo sozinho?"),
    fala("byte", "Agora eu me mexo sozinho. Adivinhar o que você quer continua fora do meu alcance."),
    fala("byte", "Toma, fica com o pen drive. Um dia eu te explico como alguém escreve uma coisa dessas."),
    { encenar: "lito", estado: "surpreso" },
    { conceito: "Sequência", texto: "A ordem das instruções muda o resultado: desligar, trocar a peça e só então religar." },
    fala("narracao", "O computador não adivinha o que você quer. Ele faz exatamente o que você diz."),
    fala("narracao", "Se a instrução estiver incompleta, ambígua ou fora de ordem, o resultado também vai estar."),
    { fim: { titulo: "Fim da lição", texto: "O Byte está consertado. E você aprendeu a falar a língua das máquinas." } },
  ],
};
