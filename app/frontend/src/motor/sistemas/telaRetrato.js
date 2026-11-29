import { ALTURA_TELA, LARGURA_TELA } from "../constantes.js";

// Celular em pé (retrato): o jogo ocupa a parte de cima da tela inteira (sem faixas) e a interface (diálogo,
// terminal) fica num painel fixo embaixo, com tamanhos de celular (ver ui/licao-retrato.css).
// Em retrato a resolução lógica deixa de ser 640×360: a altura fica fixa em ALTURA_RETRATO (a altura das salas
// pequenas) e a largura acompanha o formato da área do jogo; a câmera mostra um recorte da sala e acompanha a ação.
// Fora do retrato (desktop, celular deitado) nada muda: volta para 640×360 com Scale.FIT.

export const ALTURA_RETRATO = 384;
const CLASSE = "licao-modo-retrato";

export function emRetrato() {
  return window.innerHeight > window.innerWidth && window.innerWidth <= 900;
}

/** Liga o ajuste automático do tamanho do jogo ao formato da tela (girar o celular, redimensionar a janela). */
export function ligarTelaRetrato(jogo) {
  const aplicar = () => {
    const retrato = emRetrato();
    document.body.classList.toggle(CLASSE, retrato);
    const area = jogo.scale.parent ?? document.getElementById("jogo");
    if (retrato && area && area.clientHeight > 0) {
      const largura = Math.max(200, Math.round((ALTURA_RETRATO * area.clientWidth) / area.clientHeight));
      if (jogo.scale.width !== largura || jogo.scale.height !== ALTURA_RETRATO) jogo.scale.setGameSize(largura, ALTURA_RETRATO);
    } else if (!retrato && (jogo.scale.width !== LARGURA_TELA || jogo.scale.height !== ALTURA_TELA)) {
      jogo.scale.setGameSize(LARGURA_TELA, ALTURA_TELA);
    }
    jogo.scale.refresh();
  };
  let agendado = 0;
  const agendar = () => {
    cancelAnimationFrame(agendado);
    agendado = requestAnimationFrame(aplicar);
  };
  if (jogo.isBooted) aplicar();
  else jogo.events.once("ready", aplicar);
  window.addEventListener("resize", agendar);
  window.addEventListener("orientationchange", agendar);
}

/**
 * Em retrato a câmera vê só um pedaço da sala. Enquanto o roteiro não comanda a câmera (seguir, mover, zoom),
 * ela desliza suavemente até o meio dos atores visíveis. Chamar no update() da cena.
 */
export function acompanharFocoRetrato(cena, atores) {
  const camera = cena.cameras.main;
  if (!cena.__focoRetratoLigado) {
    cena.__focoRetratoLigado = true;
    // Se o roteiro mover ou der zoom na câmera, ele assume o enquadramento daqui em diante nesta cena.
    const roteiroAssumiu = () => (cena.__focoRetratoParado = true);
    camera.on("camerapanstart", roteiroAssumiu);
    camera.on("camerazoomstart", roteiroAssumiu);
  }
  if (!document.body.classList.contains(CLASSE) || cena.__focoRetratoParado || camera._follow) return;
  const visiveis = atores.filter((a) => a && a.visible && a.active);
  if (visiveis.length === 0) return;
  const alvoX = visiveis.reduce((s, a) => s + a.x, 0) / visiveis.length;
  const alvoY = visiveis.reduce((s, a) => s + a.y, 0) / visiveis.length;
  const atualX = camera.scrollX + camera.width / 2;
  const atualY = camera.scrollY + camera.height / 2;
  camera.centerOn(atualX + (alvoX - atualX) * 0.08, atualY + (alvoY - atualY) * 0.08);
}
