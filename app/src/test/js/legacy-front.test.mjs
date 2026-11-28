// Testes do JS legado (static/) sem dependências: node --test app/src/test/js
// Cada script é carregado como está, numa sandbox vm com fetch e DOM mínimos simulados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const STATIC = fileURLToPath(new URL("../../main/resources/static/", import.meta.url));
const ler = (rel) => readFileSync(STATIC + rel, "utf8");

/** Elemento falso permissivo: aceita as propriedades e métodos usados pelos scripts. */
function elemento(extra = {}) {
  return {
    style: {}, value: "", textContent: "", innerHTML: "", disabled: false,
    classList: { add() {}, remove() {}, toggle() {} },
    appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    querySelector() { return null; }, querySelectorAll() { return []; },
    ...extra,
  };
}

/** Sandbox com fetch controlado pelo teste; registra cada chamada. */
function sandbox({ respostas = [], elementos = {} } = {}) {
  const chamadas = [];
  const fila = [...respostas];
  const ctx = {
    console: { debug() {}, log() {}, error() {} },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    URLSearchParams, URL, JSON, Math, Date, Promise, Error,
    fetch: async (url, opts = {}) => {
      chamadas.push({ url, opts, body: opts.body ? JSON.parse(opts.body) : undefined });
      const r = fila.shift();
      if (!r || r.rede) throw new Error("rede indisponível");
      return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.body ?? null };
    },
    document: {
      getElementById: (id) => (elementos[id] ??= elemento()),
      createElement: () => elemento(),
      querySelector: () => null, querySelectorAll: () => [],
      body: elemento(),
    },
    location: { search: "", href: "http://localhost/courses/course.html" },
    history: { replaceState() {} },
    addEventListener() {},
    scrollTo() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  return { ctx, chamadas, elementos, fila };
}

// ---------- achievements.js ----------

function carregarAchievements(respostas) {
  const s = sandbox({ respostas });
  vm.runInContext(ler("games/js/achievements.js"), s.ctx);
  return s;
}

test("award só confirma os pontos que o servidor concedeu", async () => {
  const s = carregarAchievements([{ status: 200, body: { pontos: 350, moedas: 25, pontosConcedidos: 300, moedasConcedidas: 20 } }]);
  const r = await s.ctx.Achievements.award({ addPoints: 1000, addCoins: 50 });
  assert.equal(r.ok, true);
  assert.equal(r.pontos, 300);
  assert.equal(r.moedas, 20);
});

test("award não envia o nome do jogador (identidade vem da sessão)", async () => {
  const s = carregarAchievements([{ status: 200, body: {} }, { status: 200, body: {} }]);
  await s.ctx.Achievements.syncUser("Jogador");
  await s.ctx.Achievements.award({ addPoints: 10, addCoins: 1 });
  assert.deepEqual(s.chamadas[0].body, {});
  // "jogo" é só o rótulo do extrato de pontos (deduzido da pasta do jogo), não identifica o jogador
  assert.deepEqual(s.chamadas[1].body, { addPontos: 10, addMoedas: 1, jogo: "" });
  assert.ok(!("nome" in s.chamadas[1].body));
  assert.equal(s.chamadas[1].opts.credentials, "same-origin");
});

for (const [status, trecho] of [[400, "inválida"], [401, "Entre na sua conta"], [403, "permissão"], [429, "Aguarde"]]) {
  test(`award com HTTP ${status} não confirma pontos e explica o motivo`, async () => {
    const s = carregarAchievements([{ status, body: { error: "x" } }]);
    const r = await s.ctx.Achievements.award({ addPoints: 100 });
    assert.equal(r.ok, false);
    assert.equal(r.status, status);
    assert.equal(r.pontos, 0);
    assert.match(s.ctx.Achievements.rejectionMessage(r), new RegExp(trecho));
  });
}

test("award sem conexão resolve com status 0 em vez de lançar", async () => {
  const s = carregarAchievements([{ rede: true }]);
  const r = await s.ctx.Achievements.award({ addPoints: 100 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 0);
  assert.match(s.ctx.Achievements.rejectionMessage(r), /Sem conexão/);
});

// ---------- Zcomming/sanduiches.js (regressão do placar com 429) ----------

async function jogarSanduiche(respostaDoServidor) {
  const elementos = {
    sProg: elemento({ value: "ADD PAO\nADD QUEIJO\nADD PRESUNTO\nADD PAO" }),
    sScore: elemento({ textContent: "0" }),
    sRecipe: elemento({ value: "xb" }),
  };
  const s = sandbox({ respostas: [respostaDoServidor], elementos });
  const toasts = [];
  vm.runInContext(ler("games/js/achievements.js"), s.ctx);
  s.ctx.Achievements.toast = (t) => toasts.push(t);
  vm.runInContext(ler("games/Zcomming/sanduiches.js"), s.ctx);
  await elementos.sRun.onclick();
  return { placar: elementos.sScore.textContent, toasts, msg: elementos.sMsg.textContent };
}

test("sanduíche: placar soma só o valor confirmado pelo servidor", async () => {
  const r = await jogarSanduiche({ status: 200, body: { pontosConcedidos: 126, moedasConcedidas: 5 } });
  assert.equal(String(r.placar), "126");
  assert.deepEqual(r.toasts, ["Sanduíche perfeito! +126 pts"]);
});

test("sanduíche: 429 não soma no placar nem anuncia pontos", async () => {
  const r = await jogarSanduiche({ status: 429, body: { error: "aguarde" } });
  assert.equal(String(r.placar), "0");
  assert.equal(r.toasts.length, 1);
  assert.match(r.toasts[0], /Aguarde/);
  assert.doesNotMatch(r.toasts[0], /pts/);
  assert.equal(r.msg, "Correto! Receita montada."); // o acerto no jogo continua sendo mostrado
});

test("sanduíche: 401 não soma no placar", async () => {
  const r = await jogarSanduiche({ status: 401 });
  assert.equal(String(r.placar), "0");
  assert.match(r.toasts[0], /Entre na sua conta/);
});

// ---------- verdadeiro-falso.js: anúncio condicionado à confirmação ----------

test("verdadeiro/falso anuncia pontos só quando o servidor confirma", () => {
  for (const arquivo of ["games/verdadeiro-falso/verdadeiro-falso.js", "games/Zcomming/verdadeiro-falso.js"]) {
    const src = ler(arquivo);
    assert.match(src, /const r = await Achievements\.award\(/, arquivo);
    assert.match(src, /r && r\.ok/, arquivo);
    assert.doesNotMatch(src, /toast\("Competitivo: \+" \+ points/, arquivo);
  }
});

// ---------- course.js: correção no servidor ----------

async function carregarCurso(respostas) {
  const s = sandbox();
  vm.runInContext(ler("js/course.js"), s.ctx); // init() roda e cai no fallback (fetch sem resposta)
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); // deixa o init() assíncrono terminar
  s.chamadas.length = 0;
  s.fila.push(...respostas);
  return s;
}

test("course.js não usa o gabarito do exercício no navegador", () => {
  assert.doesNotMatch(ler("js/course.js"), /respostaEsperada/);
});

test("JS/TS: envia código e saída obtida; acerto mostra a saída esperada devolvida", async () => {
  const s = await carregarCurso([{ status: 200, body: { correto: true, mensagem: "Resposta correta.", saida: "4" } }]);
  const r = await s.ctx.submitExerciseAnswer(7, "console.log(2+2)", "javascript");
  assert.equal(s.chamadas.length, 1);
  assert.equal(s.chamadas[0].url, "/api/exercicios/7/responder");
  assert.deepEqual(s.chamadas[0].body, { resposta: "console.log(2+2)", saida: "4" });
  assert.equal(r.ok, true);
  assert.equal(r.output, "4");
});

test("outras linguagens: envia só o código", async () => {
  const s = await carregarCurso([{ status: 200, body: { correto: false, mensagem: "Código diferente do esperado." } }]);
  const r = await s.ctx.submitExerciseAnswer(8, "print(1)", "python");
  assert.deepEqual(s.chamadas[0].body, { resposta: "print(1)" });
  assert.equal(r.ok, false);
  assert.match(r.output, /Código diferente/);
});

test("erro de execução em JS é mostrado sem consultar o servidor", async () => {
  const s = await carregarCurso([]);
  const r = await s.ctx.submitExerciseAnswer(7, "throw new Error('boom')", "javascript");
  assert.equal(s.chamadas.length, 0);
  assert.equal(r.ok, false);
  assert.match(r.output, /boom/);
});

test("placeholder e código vazio não são enviados", async () => {
  const s = await carregarCurso([]);
  assert.equal((await s.ctx.submitExerciseAnswer(7, "", "python")).ok, false);
  assert.equal((await s.ctx.submitExerciseAnswer(7, "# Digite seu código aqui", "python")).ok, false);
  assert.equal(s.chamadas.length, 0);
});

test("sessão expirada (401) e falha de rede têm mensagens próprias", async () => {
  let s = await carregarCurso([{ status: 401 }]);
  assert.match((await s.ctx.submitExerciseAnswer(8, "print(1)", "python")).output, /sessão expirou/);
  s = await carregarCurso([{ rede: true }]);
  assert.match((await s.ctx.submitExerciseAnswer(8, "print(1)", "python")).output, /Não foi possível validar/);
});

test("erro em JS mostra a saída do aluno, nunca uma saída esperada", async () => {
  const s = await carregarCurso([{ status: 200, body: { correto: false, mensagem: "Saída incorreta." } }]);
  const r = await s.ctx.submitExerciseAnswer(7, "console.log(5)", "javascript");
  assert.equal(r.ok, false);
  assert.equal(r.outputCompare, undefined);
  assert.match(r.output, /Saída obtida com seu código:\n5/);
});

test("lição interativa na rota legada mostra aviso e não renderiza conteúdo nem exercícios", async () => {
  const s = await carregarCurso([]);
  const filhos = [];
  s.elementos["lesson-area"] = elemento({ appendChild: (n) => filhos.push(n) });
  s.ctx.renderLessonContent(
    { titulo: "Sequência", interativa: true, conteudo: null },
    [{ id: 1, tipo: "CODE", enunciado: "x", dados: null }],
    "logica",
    false
  );
  assert.equal(filhos.length, 2); // título + aviso
  assert.match(filhos[1].textContent, /interativa/);
});
