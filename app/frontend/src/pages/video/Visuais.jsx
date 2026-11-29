import { AnimatePresence, motion } from "framer-motion";

/** Desenhos dos conceitos que acompanham o código em cada cena (ver formato em roteiros.js). */
export default function Visual({ v }) {
  if (v.tipo === "caixas") return <Caixas itens={v.itens} />;
  if (v.tipo === "decisao") return <Decisao {...v} />;
  if (v.tipo === "laco") return <Laco {...v} />;
  if (v.tipo === "erro") return <Erro mensagem={v.mensagem} />;
  if (v.tipo === "funcao") return <Funcao {...v} />;
  if (v.tipo === "lista") return <Lista {...v} />;
  if (v.tipo === "pagina") return <Pagina html={v.html} />;
  return null;
}

/** Lista/array/vetor: gavetas numeradas pelo índice; "destaque" acende uma posição. */
function Lista({ nome, itens, destaque }) {
  return (
    <div className="vs-lista">
      <span className="vs-rotulo">{nome}</span>
      <div className="vs-lista-gavetas">
        {itens.map((it, i) => (
          <motion.div key={`${i}-${it}`} className={`vs-gaveta${i === destaque ? " atual" : ""}`}
            initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1, scale: i === destaque ? 1.1 : 1 }}
            transition={{ delay: 0.2 + i * 0.15, type: "spring", stiffness: 260, damping: 18 }}>
            <span className="vs-gaveta-valor">{String(it)}</span>
            <span className="vs-gaveta-indice">[{i}]</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/** Navegador de mentira mostrando o HTML do roteiro já renderizado (conteúdo fixo do próprio roteiros/*.js). */
function Pagina({ html }) {
  return (
    <motion.div className="vs-pagina" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
      <div className="vs-pagina-barra"><i /><i /><i /><span>minha-pagina.html</span></div>
      <div className="vs-pagina-corpo" dangerouslySetInnerHTML={{ __html: html }} />
    </motion.div>
  );
}

function Caixas({ itens }) {
  return (
    <div className="vs-caixas">
      <span className="vs-rotulo">Memória</span>
      <div className="vs-caixas-lista">
        {itens.map((it, i) => (
          <motion.div key={it.nome} className="vs-caixa"
            initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.2, type: "spring", stiffness: 260, damping: 18 }}>
            <div className="vs-caixa-corpo">
              <AnimatePresence mode="popLayout">
                <motion.span key={it.valor} className="vs-caixa-valor"
                  initial={{ y: -30, opacity: 0, scale: 0.6 }} animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 30, opacity: 0 }} transition={{ delay: 0.6 + i * 0.2, type: "spring", stiffness: 300, damping: 20 }}>
                  {it.valor}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="vs-etiqueta">{it.nome}</div>
            {it.tipo && <div className="vs-tipo">{it.tipo}</div>}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Decisao({ condicao, resultado, sim, nao }) {
  return (
    <div className="vs-decisao">
      <motion.div className="vs-losango" initial={{ scale: 0, rotate: 45 }} animate={{ scale: 1, rotate: 45 }} transition={{ type: "spring", stiffness: 200, damping: 16 }}>
        <span>{condicao}?</span>
      </motion.div>
      <div className="vs-ramos">
        {[{ ok: true, rot: "True", txt: sim }, { ok: false, rot: "False", txt: nao }].map((r) => {
          const escolhido = r.ok === resultado;
          return (
            <motion.div key={r.rot} className={`vs-ramo${escolhido ? " escolhido" : ""}`}
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: escolhido ? 1 : 0.35, y: 0 }} transition={{ delay: 0.9 }}>
              <motion.div className="vs-seta" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.7, duration: 0.4 }} />
              <span className="vs-ramo-rotulo">{r.rot}</span>
              <span className="vs-ramo-txt">{r.txt}</span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function Laco({ variavel, valores, atual }) {
  return (
    <div className="vs-laco">
      <span className="vs-rotulo">A cada volta</span>
      <div className="vs-laco-trilho">
        {valores.map((val, i) => (
          <motion.div key={i} className={`vs-bolha${i <= atual ? " passou" : ""}${i === atual ? " atual" : ""}`}
            initial={{ scale: 0 }} animate={{ scale: i === atual ? 1.18 : 1 }} transition={{ delay: 0.2 + i * 0.25, type: "spring" }}>
            {String(val)}
          </motion.div>
        ))}
      </div>
      <motion.div className="vs-laco-agora" key={atual} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + atual * 0.25 }}>
        <code>{variavel}</code> = <strong>{String(valores[atual])}</strong>
      </motion.div>
      <motion.div className="vs-laco-giro" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 3, ease: "linear" }} aria-hidden="true">↻</motion.div>
    </div>
  );
}

function Erro({ mensagem }) {
  return (
    <motion.div className="vs-erro" initial={{ opacity: 0 }} animate={{ opacity: 1, x: [0, -10, 10, -6, 6, 0] }} transition={{ delay: 0.5, duration: 0.6 }}>
      <span className="vs-erro-icone">✕</span>
      <strong>Erro!</strong>
      <code>{mensagem}</code>
    </motion.div>
  );
}

function Funcao({ nome, entradas, saida }) {
  return (
    <div className="vs-funcao">
      <div className="vs-funcao-entradas">
        {entradas.map((e, i) => (
          <motion.span key={i} className="vs-ficha" initial={{ x: -60, opacity: 0 }} animate={{ x: [-60, 0, 40], opacity: [0, 1, 0] }}
            transition={{ delay: 0.3 + i * 0.2, duration: 1.4, times: [0, 0.4, 1] }}>{e}</motion.span>
        ))}
      </div>
      <motion.div className="vs-maquina" animate={{ scale: [1, 1.06, 1] }} transition={{ delay: 1.3, duration: 0.4 }}>
        <span>{nome}()</span>
      </motion.div>
      <motion.span className="vs-ficha saida" initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 1.7, type: "spring" }}>
        {saida}
      </motion.span>
    </div>
  );
}
