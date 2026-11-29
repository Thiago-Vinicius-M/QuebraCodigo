// Checkpoint por ato da lição 1. O ponto de retomada fica no servidor, no percentual da missão 1
// (ato 2 = 34%, ato 3 = 67%), então vale em qualquer navegador e já move a barra do card da home.
// Os conceitos aprendidos nos atos anteriores (resumo do fim) ficam no navegador, como melhor esforço.

const MISSAO = 1;
const PERCENTUAL_DO_ATO = { ato1: 0, ato2: 34, ato3: 67 };
const CHAVE_CONCEITOS = "qc:licao1:conceitos";

function atoDoPercentual(pct) {
  // 100% = lição concluída: recomeça do início.
  if (pct >= 100) return "ato1";
  if (pct >= PERCENTUAL_DO_ATO.ato3) return "ato3";
  if (pct >= PERCENTUAL_DO_ATO.ato2) return "ato2";
  return "ato1";
}

/** Conceitos dos atos anteriores salvos no navegador para começar em `roteiro` (vazio se não houver). */
export function conceitosSalvos(roteiro) {
  if (roteiro === "ato1") return [];
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_CONCEITOS) || "null");
    if (salvo?.roteiro === roteiro && Array.isArray(salvo.conceitos)) return salvo.conceitos;
  } catch {
    // localStorage indisponível ou corrompido: segue sem o resumo dos atos anteriores
  }
  return [];
}

/**
 * Ato de onde continuar: { roteiro, conceitos, jaConcluida }. Sem sessão ou offline, começa do ato 1.
 * jaConcluida = o aluno já zerou a lição alguma vez: ele pode escolher qualquer ato para rejogar.
 */
export async function carregarCheckpoint() {
  try {
    const r = await fetch("/api/missoes", { credentials: "same-origin" });
    if (!r.ok) return { roteiro: "ato1", conceitos: [], jaConcluida: false };
    const missao = (await r.json()).missoes?.find((m) => m.numero === MISSAO);
    const roteiro = missao && missao.status !== "COMPLETED" ? atoDoPercentual(missao.percentual) : "ato1";
    const jaConcluida = !!missao && (missao.status === "COMPLETED" || (missao.conclusoes ?? 0) > 0);
    return { roteiro, conceitos: conceitosSalvos(roteiro), jaConcluida };
  } catch {
    return { roteiro: "ato1", conceitos: [], jaConcluida: false };
  }
}

/** Marca o início de um ato como ponto de retomada. */
export function salvarCheckpoint(roteiro, conceitos) {
  const pct = PERCENTUAL_DO_ATO[roteiro];
  if (!pct) {
    try { localStorage.removeItem(CHAVE_CONCEITOS); } catch { /* ignora */ }
    return;
  }
  try { localStorage.setItem(CHAVE_CONCEITOS, JSON.stringify({ roteiro, conceitos })); } catch { /* ignora */ }
  fetch(`/api/missoes/${MISSAO}/progresso`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ percentual: pct }),
  }).catch(() => {});
}
