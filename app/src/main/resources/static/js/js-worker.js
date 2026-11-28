// Roda JavaScript (e TypeScript, depois de tirar os tipos com o Sucrase) fora da página,
// para um laço infinito não travar a aba. Entrada: { id, code, ts }  →  { id, ok, stdout, error, line }
// Observação: o TypeScript aqui só remove os tipos; erros de tipo não são apontados (só erros de execução).
const SUCRASE = "https://esm.sh/sucrase@3.35.0?bundle";
let transform = null;

// console.log no formato do Node: strings soltas sem aspas; dentro de arrays/objetos, com aspas simples
function interno(v) {
  return typeof v === "string" ? `'${v}'` : formatar(v);
}
function formatar(v) {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.length ? `[ ${v.map(interno).join(", ")} ]` : "[]";
  if (v && typeof v === "object") {
    const e = Object.entries(v);
    return e.length ? `{ ${e.map(([k, x]) => `${k}: ${interno(x)}`).join(", ")} }` : "{}";
  }
  return String(v);
}

onmessage = async ({ data }) => {
  const { id, ts } = data;
  let code = data.code;
  const linhas = [];
  const log = (...a) => linhas.push(a.map(formatar).join(" "));
  const consoleFake = { log, info: log, warn: log, error: log };
  try {
    if (ts) {
      if (!transform) transform = (await import(SUCRASE)).transform;
      code = transform(code, { transforms: ["typescript"], disableESTransforms: true }).code;
    }
    const fn = new Function("console", '"use strict";\n' + code);
    const r = fn(consoleFake);
    if (r && typeof r.then === "function") await r;
    postMessage({ id, ok: true, stdout: linhas.join("\n") });
  } catch (e) {
    const m = String(e && e.stack || "").match(/<anonymous>:(\d+):\d+/);
    postMessage({
      id, ok: false, stdout: linhas.join("\n"),
      error: (e && e.name ? e.name + ": " : "") + (e && e.message || String(e)),
      line: m && !ts ? Math.max(1, Number(m[1]) - 3) : null,
    });
  }
};
