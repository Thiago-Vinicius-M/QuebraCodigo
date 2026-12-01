import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { api } from "./adminApi.js";

/**
 * Edição de um curso no painel.
 * Curso criado no painel: título, descrição, imagem e sessões (título e conteúdo; acrescentar, tirar e reordenar).
 * Curso oficial (nativo): só o card da home; as sessões ficam no arquivo do curso.
 * Os vídeos de cada sessão continuam na tela do curso ("Adicionar vídeo").
 */
export default function EditarCurso({ codigo, onCancelar, onSalvo }) {
  const [curso, setCurso] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [imagem, setImagem] = useState("");
  const [secoes, setSecoes] = useState([]);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    api("GET", `/api/admin/cursos/${encodeURIComponent(codigo)}`)
      .then((c) => {
        setCurso(c);
        setTitulo(c.titulo || "");
        setDescricao(c.descricao || "");
        setImagem(c.imagem || "");
        setSecoes((c.secoes || []).map((s) => ({ id: s.id, titulo: s.titulo, conteudo: s.conteudo || "" })));
      })
      .catch((e) => setErro(e.message));
  }, [codigo]);

  const mudarSecao = (i, campo, valor) => setSecoes((ss) => ss.map((s, j) => (j === i ? { ...s, [campo]: valor } : s)));
  const mover = (i, d) => setSecoes((ss) => {
    const j = i + d;
    if (j < 0 || j >= ss.length) return ss;
    const novo = [...ss];
    [novo[i], novo[j]] = [novo[j], novo[i]];
    return novo;
  });
  const tirar = (i) => {
    const s = secoes[i];
    if (s.id && !window.confirm(`Tirar a sessão "${s.titulo}"? Ao salvar, o conteúdo e os vídeos dela serão apagados.`)) return;
    setSecoes((ss) => ss.filter((_, j) => j !== i));
  };

  async function salvar(e) {
    e.preventDefault();
    setErro("");
    setSalvando(true);
    try {
      const corpo = curso.nativo ? { titulo, imagem } : { titulo, descricao, imagem, secoes };
      const c = await api("PUT", `/api/admin/cursos/${encodeURIComponent(codigo)}`, corpo);
      onSalvo(c);
    } catch (err) { setErro(err.message); }
    finally { setSalvando(false); }
  }

  if (!curso) {
    return (
      <div>
        <div className="adm-cartao-topo">
          <h2>Editar curso</h2>
          <button type="button" className="adm-icone" onClick={onCancelar} aria-label="Fechar"><X size={18} /></button>
        </div>
        {erro ? <p className="adm-erro" role="alert">{erro}</p> : <p>Carregando curso...</p>}
      </div>
    );
  }

  return (
    <form className="adm-novo" onSubmit={salvar}>
      <div className="adm-cartao-topo">
        <h2>Editar: {curso.titulo}</h2>
        <button type="button" className="adm-icone" onClick={onCancelar} aria-label="Fechar"><X size={18} /></button>
      </div>
      <div className="adm-campos">
        <label>Título<input required maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
        <label>Código (vai na URL)<input value={curso.codigo} disabled /></label>
        {!curso.nativo && (
          <label className="largo">Descrição<textarea rows={2} maxLength={1000} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></label>
        )}
        <label className="largo">Imagem do card (URL, opcional)<input maxLength={300} value={imagem} onChange={(e) => setImagem(e.target.value)} placeholder="/img/home/cursos/... ou https://..." /></label>
      </div>

      {curso.nativo ? (
        <p className="adm-nota">Curso oficial: as sessões ficam no arquivo do curso. Aqui você muda o card da home; os vídeos de cada sessão ficam na tela do curso.</p>
      ) : (
        <>
          <h3 className="adm-subtitulo">Sessões</h3>
          {secoes.map((s, i) => (
            <fieldset key={s.id ?? `nova-${i}`} className="adm-secao-form">
              <legend>Sessão {i + 1}{s.id ? "" : " (nova)"}</legend>
              <div className="adm-secao-botoes">
                <button type="button" className="adm-icone" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir sessão ${i + 1}`}><ArrowUp size={15} /></button>
                <button type="button" className="adm-icone" disabled={i === secoes.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer sessão ${i + 1}`}><ArrowDown size={15} /></button>
                {secoes.length > 1 && (
                  <button type="button" className="adm-icone perigo" onClick={() => tirar(i)} aria-label={`Tirar sessão ${i + 1}`}><Trash2 size={15} /></button>
                )}
              </div>
              <label>Título da sessão<input required maxLength={120} value={s.titulo} onChange={(e) => mudarSecao(i, "titulo", e.target.value)} /></label>
              <label>Conteúdo (HTML: &lt;p&gt;, &lt;h3&gt;, &lt;code&gt;, &lt;pre&gt;...)
                <textarea rows={6} value={s.conteudo} onChange={(e) => mudarSecao(i, "conteudo", e.target.value)} />
              </label>
            </fieldset>
          ))}
          <button type="button" className="adm-botao fantasma" onClick={() => setSecoes((ss) => [...ss, { id: null, titulo: "", conteudo: "" }])}>
            <Plus size={14} /> Sessão
          </button>
          <p className="adm-nota">Os vídeos de cada sessão são adicionados na tela do curso, depois de salvar.</p>
        </>
      )}

      {erro && <p className="adm-erro" role="alert">{erro}</p>}
      <div className="adm-acoes">
        <button type="submit" className="adm-botao" disabled={salvando}>{salvando ? "Salvando..." : "Salvar alterações"}</button>
        <button type="button" className="adm-botao fantasma" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
