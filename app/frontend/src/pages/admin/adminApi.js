/** Chamada à API do painel: devolve o JSON ou lança Error com a mensagem do servidor (e .status). */
export async function api(metodo, caminho, corpo) {
  const res = await fetch(caminho, {
    method: metodo,
    credentials: "same-origin",
    headers: corpo ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await res.text();
  let dados = null;
  try { dados = texto ? JSON.parse(texto) : null; } catch { dados = null; }
  if (!res.ok) {
    const e = new Error(dados?.error || `Erro ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return dados;
}
