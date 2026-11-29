import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { DURACAO_PADRAO, ROTEIROS } from "./roteiros.js";
import Visual from "./Visuais.jsx";

const PALAVRAS = new Set([
  "if", "elif", "else", "for", "while", "in", "def", "return", "print", "range", "let", "const", "var", "function",
  "int", "double", "String", "boolean", "true", "false", "True", "False", "new", "class", "interface", "number",
  "string", "System", "public", "static", "void", "of", "console",
]);

/** Cor simples por token (string, número, comentário, palavra-chave): só para leitura, não é um parser. */
function colorir(linha) {
  const partes = [];
  const re = /(\/\/.*|#.*)|("[^"]*"|'[^']*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+|.)/g;
  let m, k = 0;
  while ((m = re.exec(linha))) {
    const [t, com, str, num, pal] = m;
    const cls = com ? "tk-com" : str ? "tk-str" : num ? "tk-num" : pal && PALAVRAS.has(pal) ? "tk-pal" : null;
    partes.push(cls ? <span key={k++} className={cls}>{t}</span> : t);
  }
  return partes;
}

function Editor({ codigo, anterior, destaque }) {
  const linhas = codigo.split("\n");
  const antigas = new Set(anterior ? anterior.split("\n") : []);
  return (
    <div className="va-editor" aria-hidden="true">
      <div className="va-editor-barra"><i /><i /><i /></div>
      <div className="va-editor-corpo">
        <AnimatePresence initial={false}>
          {linhas.map((l, i) => {
            const nova = !antigas.has(l);
            const acesa = destaque?.includes(i + 1);
            return (
              <motion.div
                key={`${i}-${l}`}
                className={`va-linha${acesa ? " acesa" : ""}`}
                initial={nova ? { opacity: 0, x: -24 } : false}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ delay: nova ? 0.12 * i : 0, duration: 0.35 }}
              >
                <span className="va-num">{i + 1}</span>
                <code>{colorir(l) }{"​"}</code>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Terminal({ saida }) {
  return (
    <AnimatePresence mode="wait">
      {saida != null && (
        <motion.div key={saida} className="va-terminal"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          transition={{ delay: 0.6, duration: 0.3 }}>
          <span className="va-terminal-rotulo">Saída</span>
          {saida.split("\n").map((l, i) => (
            <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 + i * 0.25 }}>
              <span className="va-prompt">›</span> {l}
            </motion.div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function VideoAulaPage() {
  const id = new URLSearchParams(location.search).get("v") || "";
  const roteiro = ROTEIROS[id];
  // -1 = capa, cenas.length = tela final
  const [passo, setPasso] = useState(-1);
  const [tocando, setTocando] = useState(true);
  const timer = useRef(null);
  const total = roteiro ? roteiro.cenas.length : 0;
  const cena = roteiro && passo >= 0 && passo < total ? roteiro.cenas[passo] : null;
  const duracao = passo === -1 ? 2600 : cena ? cena.duracao || DURACAO_PADRAO : 0;

  useEffect(() => {
    clearTimeout(timer.current);
    if (!roteiro || !tocando || passo >= total) return;
    timer.current = setTimeout(() => setPasso((p) => p + 1), duracao);
    return () => clearTimeout(timer.current);
  }, [passo, tocando, duracao, roteiro, total]);

  const ir = useCallback((p) => setPasso(Math.max(-1, Math.min(total, p))), [total]);
  const reiniciar = () => { setPasso(-1); setTocando(true); };

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === " ") { e.preventDefault(); setTocando((t) => !t); }
      if (e.key === "ArrowRight") ir(passo + 1);
      if (e.key === "ArrowLeft") ir(passo - 1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ir, passo]);

  const anterior = useMemo(() => (roteiro && passo > 0 ? roteiro.cenas[passo - 1].codigo : null), [roteiro, passo]);

  if (!roteiro) {
    return <div className="va-palco va-vazio">Vídeo não encontrado.</div>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="va-palco" style={{ "--cor": roteiro.cor }}>
        <header className="va-topo">
          <span className="va-selo">{roteiro.curso}</span>
          <span className="va-titulo">{roteiro.titulo}</span>
          <span className="va-marca">Quebra Código</span>
        </header>

        <AnimatePresence mode="wait">
          {passo === -1 && (
            <motion.div key="capa" className="va-capa"
              initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -20 }}>
              <motion.span className="va-capa-curso" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
                {roteiro.curso}
              </motion.span>
              <motion.h1 initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>
                {roteiro.titulo}
              </motion.h1>
              <motion.div className="va-capa-linha" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.7, duration: 0.6 }} />
            </motion.div>
          )}

          {cena && (
            <motion.main key="aula" className="va-aula" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="va-coluna-codigo">
                <Editor codigo={cena.codigo} anterior={anterior} destaque={cena.destaque} />
                <Terminal saida={cena.saida} />
              </div>
              <div className="va-coluna-visual">
                <AnimatePresence mode="wait">
                  {cena.visual && (
                    <motion.div key={passo} className="va-visual-wrap"
                      initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.35 }}>
                      <Visual v={cena.visual} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.main>
          )}

          {passo >= total && (
            <motion.div key="fim" className="va-capa" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <h1>Agora é com você!</h1>
              <p>Role a lição e resolva o <strong>Experimente</strong> para praticar.</p>
              <button type="button" className="va-botao-grande" onClick={reiniciar}><RotateCcw size={18} /> Ver de novo</button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {cena && (
            <motion.p key={passo} className="va-legenda" aria-live="polite"
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
              {cena.narracao}
            </motion.p>
          )}
        </AnimatePresence>

        <footer className="va-controles">
          <button type="button" onClick={() => ir(passo - 1)} aria-label="Cena anterior"><SkipBack size={16} /></button>
          <button type="button" onClick={() => (passo >= total ? reiniciar() : setTocando((t) => !t))}
            aria-label={tocando && passo < total ? "Pausar" : "Reproduzir"}>
            {tocando && passo < total ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button type="button" onClick={() => ir(passo + 1)} aria-label="Próxima cena"><SkipForward size={16} /></button>
          <div className="va-progresso">
            {roteiro.cenas.map((_, i) => (
              <button type="button" key={i} className="va-segmento" onClick={() => ir(i)} aria-label={`Ir para a cena ${i + 1}`}>
                <motion.span
                  key={`${i}-${passo}-${tocando}`}
                  initial={{ scaleX: i < passo ? 1 : 0 }}
                  // pausar reinicia a cena ao voltar (o timer recomeça), então o segmento volta a zero
                  animate={{ scaleX: i < passo || (i === passo && tocando) ? 1 : 0 }}
                  transition={{ duration: i === passo && tocando ? duracao / 1000 : 0, ease: "linear" }}
                />
              </button>
            ))}
          </div>
          <button type="button" onClick={reiniciar} aria-label="Recomeçar"><RotateCcw size={16} /></button>
        </footer>
      </div>
    </MotionConfig>
  );
}
