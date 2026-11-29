import { useEffect, useRef, useState } from "react";
import { UI, eventos } from "../eventos.js";
import { useEvento } from "./useEvento.js";
import { ChevronDown } from "lucide-react";
import byteUrl from "../assets/byte/spritesheet/byte_spritesheet.png?url";
import tybeUrl from "../assets/figurantes/png/robo_verde.png?url";
import litoUrl from "../assets/protagonista/spritesheet/protagonista_spritesheet.png?url";
import cientistaUrl from "../assets/figurantes/png/cientista_loiro.png?url";

const FOLHAS = {
  byte: { url: byteUrl, colunas: 20, linhas: 3, l: 32, a: 32, recorteY: 0 },
  tybe: { url: tybeUrl, colunas: 20, linhas: 3, l: 32, a: 32, recorteY: 0 },
  lito: { url: litoUrl, colunas: 16, linhas: 3, l: 32, a: 48, recorteY: 0 },
  cientista: { url: cientistaUrl, colunas: 16, linhas: 3, l: 32, a: 48, recorteY: 0 },
};
const MS_POR_LETRA = 22;
const TOM = { byte: 880, lito: 520, tybe: 1200, cientista: 660, narracao: 360 };
let audio = null;
// Bip de digitação (Web Audio, sem arquivo). Só toca depois do primeiro clique (regra dos navegadores).
function bip(quem) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") return;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = "square";
    o.frequency.value = (TOM[quem] ?? 640) * (0.95 + Math.random() * 0.1);
    g.gain.setValueAtTime(0.025, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.04);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.05);
  } catch {
    // sem áudio: segue mudo
  }
}
window.addEventListener("pointerdown", () => audio?.resume?.(), { passive: true });
// Depois do "ok", espera um pouco antes de esconder: se outra fala vier logo, a caixa não pisca.
const MS_PARA_FECHAR = 160;

// Retrato recortado direto da folha de sprites, ampliado em pixel art.
function Retrato({ folha, quadro }) {
  const f = FOLHAS[folha];
  if (!f) return null;
  const escala = 2;
  const col = quadro % f.colunas, lin = Math.floor(quadro / f.colunas);
  return (
    <div className="licao-retrato">
      <div
        className="licao-retrato-sprite"
        style={{
          width: `calc(var(--u) * ${f.l * escala})`,
          height: `calc(var(--u) * ${f.a * escala})`,
          backgroundImage: `url(${f.url})`,
          backgroundSize: `calc(var(--u) * ${f.colunas * f.l * escala}) calc(var(--u) * ${f.linhas * f.a * escala})`,
          backgroundPosition: `calc(var(--u) * ${-col * f.l * escala}) calc(var(--u) * ${-lin * f.a * escala})`,
          marginTop: folha === "lito" || folha === "cientista" ? `calc(var(--u) * ${-2 * escala})` : 0,
        }}
      />
    </div>
  );
}

export default function Dialogo({ registrarAvanco }) {
  const [fala, setFala] = useState(null);
  const [visiveis, setVisiveis] = useState(0);
  const [respondida, setRespondida] = useState(false);
  const fechar = useRef(null);

  useEvento(UI.fala, (dados) => {
    clearTimeout(fechar.current);
    setFala(dados);
    setVisiveis(0);
    setRespondida(false);
  });
  useEvento(UI.falaFechar, () => {
    clearTimeout(fechar.current);
    setFala(null);
  });

  // Texto aparecendo letra a letra.
  useEffect(() => {
    if (!fala || visiveis >= fala.texto.length) return undefined;
    const t = setTimeout(() => setVisiveis((v) => v + 1), MS_POR_LETRA);
    if (visiveis % 2 === 0 && fala.texto[visiveis] !== " ") bip(fala.quem);
    return () => clearTimeout(t);
  }, [fala, visiveis]);

  const completo = fala && visiveis >= fala.texto.length;
  const avancar = () => {
    if (!fala || respondida) return;
    if (!completo) {
      setVisiveis(fala.texto.length);
      return;
    }
    setRespondida(true);
    fechar.current = setTimeout(() => setFala(null), MS_PARA_FECHAR);
    eventos.emit(UI.falaOk);
  };
  registrarAvanco(fala && !respondida ? avancar : null);

  if (!fala) return null;
  const classe = `licao-dialogo licao-dialogo-${fala.quem}`;
  return (
    <div className={classe} onClick={avancar}>
      {fala.retrato && <Retrato {...fala.retrato} />}
      <div className="licao-dialogo-corpo">
        {fala.nome && <div className="licao-dialogo-nome">{fala.nome}</div>}
        <div className="licao-dialogo-texto">{fala.texto.slice(0, visiveis)}</div>
      </div>
      {completo && !respondida && <div className="licao-dialogo-seta"><ChevronDown size="1em" strokeWidth={3} aria-hidden="true" /></div>}
    </div>
  );
}
