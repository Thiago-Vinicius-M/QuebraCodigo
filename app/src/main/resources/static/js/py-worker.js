// Roda Python de verdade (Pyodide) fora da página, para um laço infinito não travar a aba.
// Mensagem de entrada: { id, code, inputs: [..] }  →  saída: { id, ok, stdout, error, line }
// input() lê da lista "inputs" (uma resposta por chamada) e ecoa "pergunta + resposta", como num terminal.
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
importScripts(PYODIDE_URL + "pyodide.js");

const pronto = loadPyodide({ indexURL: PYODIDE_URL }).then((py) => {
  postMessage({ tipo: "pronto" });
  return py;
});
pronto.catch((e) => postMessage({ tipo: "falhou", error: String(e && e.message || e) }));

const PREPARO = `
import builtins, sys
def __qc_input(prompt=""):
    prompt = str(prompt)
    if not __qc_inputs:
        raise EOFError("input() pediu mais dados do que os informados")
    v = str(__qc_inputs.pop(0))
    print(prompt + v)
    return v
builtins.input = __qc_input
`;

onmessage = async ({ data }) => {
  const { id, code, inputs } = data;
  let py;
  try {
    py = await pronto;
  } catch (e) {
    postMessage({ id, ok: false, stdout: "", error: "Não foi possível carregar o Python: " + e });
    return;
  }
  let out = "";
  const dec = new TextDecoder();
  const escrever = { write: (buf) => { out += dec.decode(buf); return buf.length; } };
  py.setStdout(escrever);
  py.setStderr(escrever);
  const ns = py.globals.get("dict")();
  try {
    ns.set("__qc_inputs", py.toPy(inputs || []));
    py.runPython(PREPARO, { globals: ns });
    await py.runPythonAsync(code, { globals: ns });
    postMessage({ id, ok: true, stdout: out });
  } catch (e) {
    const msg = String(e && e.message || e);
    // Traceback: fica só com a parte do código do aluno ("<exec>") e a última linha (tipo do erro)
    const linhas = msg.trim().split("\n");
    const ultima = linhas[linhas.length - 1];
    const m = [...msg.matchAll(/File "<exec>", line (\d+)/g)].pop();
    postMessage({ id, ok: false, stdout: out, error: ultima, line: m ? Number(m[1]) : null });
  } finally {
    ns.destroy();
  }
};
