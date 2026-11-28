// Camada de API do React (app/frontend/src/lib/api.js), sem dependências: node --test app/src/test/js/frontend-api.test.mjs
// O módulo real é importado; só o fetch global é simulado.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

const api = await import("../../../frontend/src/lib/api.js");

let chamadas;
function responder(status, corpo) {
  globalThis.fetch = async (url, opts) => {
    chamadas.push({ url, opts });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => {
        if (corpo === undefined) throw new SyntaxError("sem corpo");
        return corpo;
      },
    };
  };
}

beforeEach(() => {
  chamadas = [];
});

test("envia cookies de sessão (same-origin) e JSON", async () => {
  responder(200, { id: 1, username: "ana" });
  await api.updateProfile({ nome: "ana" });
  assert.equal(chamadas[0].opts.credentials, "same-origin");
  assert.equal(chamadas[0].opts.headers["Content-Type"], "application/json");
});

test("erro mantém a mensagem do servidor (comportamento usado pelas telas atuais)", async () => {
  responder(401, { error: "Usuário ou senha inválidos" });
  await assert.rejects(api.login("ana", "x"), (e) => e.message === "Usuário ou senha inválidos");
});

test("erro expõe status e corpo para o cliente tratar 401/403/404/409/422", async () => {
  const pendente = { concluida: false, jaConcluida: false, xpConcedido: 0, xpDaLicao: 0, saldoXp: 5, cenasPendentes: ["n1"] };
  responder(422, pendente);
  await assert.rejects(api.updateProfile({}), (e) => {
    assert.equal(e.status, 422);
    assert.deepEqual(e.data, pendente);
    return true;
  });
  responder(409, { error: "esta não é a cena atual do percurso" });
  await assert.rejects(api.updateProfile({}), (e) => e.status === 409 && e.message === "esta não é a cena atual do percurso");
});

test("sessão expirada (401 do filtro, corpo JSON) é distinguível de falha de rede", async () => {
  responder(401, { error: "não autenticado" });
  await assert.rejects(api.updateProfile({}), (e) => e.status === 401 && e.message === "não autenticado");
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(api.updateProfile({}), (e) => e.status === undefined);
});

test("resposta sem corpo JSON não quebra o tratamento de erro", async () => {
  responder(500, undefined);
  await assert.rejects(api.updateProfile({}), (e) => e.status === 500 && e.data === null && /Erro de conexão/.test(e.message));
});
