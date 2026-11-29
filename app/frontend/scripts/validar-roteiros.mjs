// Confere os roteiros dos vídeos (src/pages/video/roteiros*.js) contra o conteúdo dos cursos.
// Uso: node scripts/validar-roteiros.mjs  (sai com código 1 se achar problema)
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raiz = dirname(fileURLToPath(import.meta.url));
const conteudo = resolve(raiz, "../../src/main/resources/static/courses/conteudo");
const { ROTEIROS } = await import(pathToFileURL(resolve(raiz, "../src/pages/video/roteiros.js")).href);

const VISUAIS = new Set(["caixas", "decisao", "laco", "erro", "funcao", "lista", "pagina"]);
const problemas = [];
const erro = (id, msg) => problemas.push(`${id}: ${msg}`);

const secoes = new Set();
for (const arq of readdirSync(conteudo).filter((f) => f.endsWith(".js"))) {
  const mod = await import(pathToFileURL(resolve(conteudo, arq)).href);
  mod.default.forEach((l) => secoes.add(l.id));
}

for (const [id, r] of Object.entries(ROTEIROS)) {
  if (!secoes.has(id)) erro(id, "não é id de seção de nenhum curso");
  if (!r.curso || !r.titulo || !/^#[0-9a-f]{6}$/i.test(r.cor || "")) erro(id, "curso/titulo/cor ausente ou inválido");
  if (!Array.isArray(r.cenas) || r.cenas.length < 3) { erro(id, "precisa de pelo menos 3 cenas"); continue; }
  r.cenas.forEach((c, i) => {
    const onde = `cena ${i + 1}`;
    if (!c.narracao || c.narracao.length > 140) erro(id, `${onde}: narração ausente ou longa demais`);
    if (typeof c.codigo !== "string" || !c.codigo) erro(id, `${onde}: sem código`);
    const n = (c.codigo || "").split("\n").length;
    if (n > 12) erro(id, `${onde}: ${n} linhas de código (máx. 12)`);
    (c.destaque || []).forEach((d) => { if (!Number.isInteger(d) || d < 1 || d > n) erro(id, `${onde}: destaque ${d} fora do código`); });
    if (c.saida != null && typeof c.saida !== "string") erro(id, `${onde}: saida não é texto`);
    const v = c.visual;
    if (v) {
      if (!VISUAIS.has(v.tipo)) erro(id, `${onde}: visual "${v.tipo}" desconhecido`);
      if (v.tipo === "laco" && !(v.atual >= 0 && v.atual < (v.valores || []).length)) erro(id, `${onde}: laco.atual fora de valores`);
      if (v.tipo === "lista" && v.destaque != null && !(v.destaque >= 0 && v.destaque < (v.itens || []).length)) erro(id, `${onde}: lista.destaque fora dos itens`);
      if (v.tipo === "pagina" && /<script|\son\w+\s*=|javascript:/i.test(v.html || "")) erro(id, `${onde}: pagina com script/evento`);
      if (v.tipo === "caixas" && !(v.itens || []).length) erro(id, `${onde}: caixas sem itens`);
    }
  });
}

const semVideo = [...secoes].filter((s) => !ROTEIROS[s]);
console.log(`${Object.keys(ROTEIROS).length} roteiros, ${secoes.size} seções, sem vídeo: ${semVideo.join(", ") || "nenhuma"}`);
if (problemas.length) { console.error(problemas.join("\n")); process.exit(1); }
console.log("OK");
