import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Film, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { LISTA_ROTEIROS } from "../video/roteiros.js";
import { api } from "./adminApi.js";
import EditarCurso from "./EditarCurso.jsx";


/** Seções de um curso: nativo lê o arquivo de conteúdo estático; criado no painel lê as lições do banco. */
async function carregarSecoes(curso) {
  if (curso.nativo) {
    const mod = await import(/* @vite-ignore */ `/courses/conteudo/${curso.codigo}.js`);
    return (mod.default || []).map((l) => ({ id: String(l.id), titulo: l.titulo }));
  }
  const c = await api("GET", `/api/cursos/codigo/${encodeURIComponent(curso.codigo)}`);
  const licoes = await api("GET", `/api/licoes/curso/${c.id}`);
  return licoes.map((l) => ({ id: String(l.id), titulo: l.titulo }));
}

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export default function AdminPage() {
  const [estado, setEstado] = useState("carregando"); // carregando | negado | ok
  const [admin, setAdmin] = useState(null);
  const [cursos, setCursos] = useState({ visiveis: [], ocultos: [] });
  const [selecionado, setSelecionado] = useState(null);
  const [criando, setCriando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const avisar = (texto, tipo = "ok") => {
    setAviso({ texto, tipo });
    setTimeout(() => setAviso(null), 4000);
  };

  const recarregarCursos = useCallback(async () => {
    const dados = await api("GET", "/api/admin/cursos");
    setCursos(dados);
    return dados;
  }, []);

  useEffect(() => {
    api("GET", "/api/admin/me")
      .then((u) => { setAdmin(u); setEstado("ok"); return recarregarCursos(); })
      .catch((e) => {
        if (e.status === 401) { location.href = "/login.html"; return; }
        setEstado("negado");
      });
  }, [recarregarCursos]);

  async function removerCurso(curso) {
    const msg = curso.nativo
      ? `Ocultar o curso "${curso.titulo}" da home? O conteúdo continua salvo e você pode restaurá-lo depois.`
      : `Remover o curso "${curso.titulo}"? As sessões e vídeos dele serão apagados e isso não pode ser desfeito.`;
    if (!window.confirm(msg)) return;
    try {
      await api("DELETE", `/api/admin/cursos/${encodeURIComponent(curso.codigo)}`);
      if (selecionado?.codigo === curso.codigo) setSelecionado(null);
      await recarregarCursos();
      avisar(curso.nativo ? "Curso ocultado da home." : "Curso removido.");
    } catch (e) { avisar(e.message, "erro"); }
  }

  async function restaurar(curso) {
    try {
      await api("POST", `/api/admin/cursos/${encodeURIComponent(curso.codigo)}/restaurar`);
      await recarregarCursos();
      avisar(`"${curso.titulo}" voltou para a home.`);
    } catch (e) { avisar(e.message, "erro"); }
  }

  if (estado === "carregando") return <div className="adm-centro">Carregando painel...</div>;
  if (estado === "negado") {
    return (
      <div className="adm-centro">
        <h1>Acesso restrito</h1>
        <p>Este painel é só para administradores.</p>
        <a className="adm-botao" href="/index.html"><ArrowLeft size={16} /> Voltar para a home</a>
      </div>
    );
  }

  return (
    <div className="adm">
      <header className="adm-topo">
        <a href="/index.html" className="adm-voltar" aria-label="Voltar para a home"><ArrowLeft size={18} /></a>
        <h1>Painel do Quebra Código</h1>
        <span className="adm-usuario">Admin: {admin?.username}</span>
      </header>

      {aviso && <div className={`adm-aviso ${aviso.tipo}`} role="status">{aviso.texto}</div>}

      <div className="adm-grade">
        <section className="adm-cartao adm-lista">
          <div className="adm-cartao-topo">
            <h2>Cursos na home</h2>
            <button type="button" className="adm-botao" onClick={() => { setCriando(true); setEditando(false); setSelecionado(null); }}>
              <Plus size={16} /> Novo curso
            </button>
          </div>
          <ul>
            {cursos.visiveis.map((c) => (
              <li key={c.codigo} className={selecionado?.codigo === c.codigo ? "ativo" : ""}>
                <button type="button" className="adm-curso" onClick={() => { setSelecionado(c); setCriando(false); setEditando(false); }}>
                  {c.imagem ? <img src={c.imagem} alt="" /> : <span className="adm-curso-sem-img">{c.titulo[0]}</span>}
                  <span>
                    <strong>{c.titulo}</strong>
                    <small>{c.codigo} · {c.nativo ? "nativo" : "criado no painel"}</small>
                  </span>
                </button>
                <button type="button" className="adm-icone perigo" onClick={() => removerCurso(c)}
                  aria-label={`Remover ${c.titulo}`} title={c.nativo ? "Ocultar da home" : "Remover curso"}>
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
            {!cursos.visiveis.length && <li className="adm-vazio">Nenhum curso na home.</li>}
          </ul>
          {cursos.ocultos.length > 0 && (
            <>
              <h3 className="adm-subtitulo">Ocultos</h3>
              <ul>
                {cursos.ocultos.map((c) => (
                  <li key={c.codigo}>
                    <span className="adm-curso oculto"><strong>{c.titulo}</strong></span>
                    <button type="button" className="adm-icone" onClick={() => restaurar(c)} title="Mostrar na home" aria-label={`Restaurar ${c.titulo}`}>
                      <RotateCcw size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="adm-cartao adm-detalhe">
          {criando && (
            <NovoCurso
              onCancelar={() => setCriando(false)}
              onCriado={async (c) => {
                setCriando(false);
                const dados = await recarregarCursos();
                setSelecionado(dados.visiveis.find((x) => x.codigo === c.codigo) || null);
                avisar(`Curso "${c.titulo}" criado.`);
              }}
            />
          )}
          {!criando && selecionado && editando && (
            <EditarCurso
              key={`editar-${selecionado.codigo}`}
              codigo={selecionado.codigo}
              onCancelar={() => setEditando(false)}
              onSalvo={async (c) => {
                setEditando(false);
                const dados = await recarregarCursos();
                setSelecionado(dados.visiveis.find((x) => x.codigo === c.codigo) || null);
                avisar(`Curso "${c.titulo}" atualizado.`);
              }}
            />
          )}
          {!criando && selecionado && !editando && (
            <VideosDoCurso key={`${selecionado.codigo}-${selecionado.titulo}`} curso={selecionado} avisar={avisar} onEditar={() => setEditando(true)} />
          )}
          {!criando && !selecionado && (
            <div className="adm-dica">
              <Film size={32} />
              <p>Escolha um curso para ver as sessões e gerenciar os vídeos, ou crie um curso novo.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function VideosDoCurso({ curso, avisar, onEditar }) {
  const [secoes, setSecoes] = useState(null);
  const [videos, setVideos] = useState([]);
  const [erro, setErro] = useState("");

  const recarregarVideos = useCallback(
    () => api("GET", `/api/admin/videos?curso=${encodeURIComponent(curso.codigo)}`).then(setVideos),
    [curso.codigo]
  );

  useEffect(() => {
    carregarSecoes(curso).then(setSecoes).catch(() => setErro("Não foi possível carregar as sessões deste curso."));
    recarregarVideos().catch((e) => setErro(e.message));
  }, [curso, recarregarVideos]);

  async function remover(v) {
    if (!window.confirm(`Remover o vídeo "${v.titulo}" desta sessão?`)) return;
    try { await api("DELETE", `/api/admin/videos/${v.id}`); await recarregarVideos(); avisar("Vídeo removido."); }
    catch (e) { avisar(e.message, "erro"); }
  }

  async function adicionar(secaoId, titulo, url) {
    await api("POST", "/api/admin/videos", { cursoCodigo: curso.codigo, secaoId, titulo, url });
    await recarregarVideos();
    avisar("Vídeo adicionado.");
  }

  return (
    <>
      <div className="adm-cartao-topo">
        <h2>{curso.titulo}: sessões e vídeos</h2>
        <button type="button" className="adm-botao fantasma" onClick={onEditar}><Pencil size={14} /> Editar curso</button>
        <a className="adm-link" href={`/courses/course.html?curso=${encodeURIComponent(curso.codigo)}`} target="_blank" rel="noreferrer">Abrir curso</a>
      </div>
      {erro && <p className="adm-erro">{erro}</p>}
      {!secoes && !erro && <p>Carregando sessões...</p>}
      {secoes && (
        <ol className="adm-secoes">
          {secoes.map((s) => {
            const lista = videos.filter((v) => v.secaoId === s.id);
            return (
              <li key={s.id}>
                <div className="adm-secao-titulo">
                  <strong>{s.titulo}</strong>
                  <small>{lista.length ? `${lista.length} vídeo(s)` : "sem vídeo"}</small>
                </div>
                {lista.map((v) => (
                  <div key={v.id} className="adm-video">
                    <Film size={15} />
                    <span className="adm-video-titulo">{v.titulo}</span>
                    <code>{v.url}</code>
                    <button type="button" className="adm-icone perigo" onClick={() => remover(v)} aria-label={`Remover vídeo ${v.titulo}`}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <FormVideo onSalvar={(t, u) => adicionar(s.id, t, u)} onErro={(m) => avisar(m, "erro")} />
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

/** Formulário de vídeo: escolhe um vídeo animado pronto ou cola um link (YouTube, Vimeo, .mp4). */
function FormVideo({ onSalvar, onErro, compacto }) {
  const [aberto, setAberto] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [url, setUrl] = useState("");
  const [salvando, setSalvando] = useState(false);

  function escolherAnimado(id) {
    const r = LISTA_ROTEIROS.find((x) => x.id === id);
    if (!r) return;
    setUrl(`/video.html?v=${r.id}`);
    if (!titulo) setTitulo(r.titulo);
  }

  // div em vez de <form>: este bloco também vive dentro do formulário de novo curso (form aninhado é inválido)
  async function salvar() {
    if (!titulo.trim() || !url.trim()) { onErro("Preencha o título e a URL do vídeo."); return; }
    setSalvando(true);
    try {
      await onSalvar(titulo.trim(), url.trim());
      setTitulo(""); setUrl(""); setAberto(false);
    } catch (err) { onErro(err.message); }
    finally { setSalvando(false); }
  }

  if (!aberto) {
    return <button type="button" className="adm-botao fantasma" onClick={() => setAberto(true)}><Plus size={14} /> {compacto ? "Vídeo" : "Adicionar vídeo"}</button>;
  }
  return (
    <div className="adm-form-video">
      <label>Vídeo animado pronto
        <select defaultValue="" onChange={(e) => escolherAnimado(e.target.value)}>
          <option value="">(opcional) escolher...</option>
          {LISTA_ROTEIROS.map((r) => <option key={r.id} value={r.id}>{r.curso}: {r.titulo}</option>)}
        </select>
      </label>
      <label>Título<input maxLength={120} value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
      <label>URL<input maxLength={500} value={url} onChange={(e) => setUrl(e.target.value)}
        placeholder="https://youtube.com/watch?v=... ou /video.html?v=..." /></label>
      <div className="adm-acoes">
        <button type="button" className="adm-botao" disabled={salvando} onClick={salvar}>{salvando ? "Salvando..." : "Salvar vídeo"}</button>
        <button type="button" className="adm-botao fantasma" onClick={() => setAberto(false)}>Cancelar</button>
      </div>
    </div>
  );
}

const secaoVazia = () => ({ titulo: "", conteudo: "", videos: [] });

function NovoCurso({ onCancelar, onCriado }) {
  const [titulo, setTitulo] = useState("");
  const [codigo, setCodigo] = useState("");
  const [codigoMexido, setCodigoMexido] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [imagem, setImagem] = useState("");
  const [secoes, setSecoes] = useState([secaoVazia()]);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const mudarSecao = (i, campo, valor) => setSecoes((ss) => ss.map((s, j) => (j === i ? { ...s, [campo]: valor } : s)));

  async function salvar(e) {
    e.preventDefault();
    setErro("");
    setSalvando(true);
    try {
      const c = await api("POST", "/api/admin/cursos", { codigo, titulo, descricao, imagem, secoes });
      onCriado(c);
    } catch (err) { setErro(err.message); }
    finally { setSalvando(false); }
  }

  return (
    <form className="adm-novo" onSubmit={salvar}>
      <div className="adm-cartao-topo">
        <h2>Novo curso</h2>
        <button type="button" className="adm-icone" onClick={onCancelar} aria-label="Fechar"><X size={18} /></button>
      </div>
      <div className="adm-campos">
        <label>Título<input required maxLength={120} value={titulo}
          onChange={(e) => { setTitulo(e.target.value); if (!codigoMexido) setCodigo(slug(e.target.value)); }} /></label>
        <label>Código (vai na URL)<input required maxLength={40} pattern="[a-z0-9][a-z0-9\-]{1,39}" value={codigo}
          onChange={(e) => { setCodigo(e.target.value); setCodigoMexido(true); }} /></label>
        <label className="largo">Descrição<textarea rows={2} maxLength={1000} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></label>
        <label className="largo">Imagem do card (URL, opcional)<input maxLength={300} value={imagem} onChange={(e) => setImagem(e.target.value)} placeholder="/img/home/cursos/... ou https://..." /></label>
      </div>

      <h3 className="adm-subtitulo">Sessões</h3>
      {secoes.map((s, i) => (
        <fieldset key={i} className="adm-secao-form">
          <legend>Sessão {i + 1}</legend>
          {secoes.length > 1 && (
            <button type="button" className="adm-icone perigo adm-tirar" onClick={() => setSecoes((ss) => ss.filter((_, j) => j !== i))} aria-label={`Tirar sessão ${i + 1}`}>
              <Trash2 size={15} />
            </button>
          )}
          <label>Título da sessão<input required maxLength={120} value={s.titulo} onChange={(e) => mudarSecao(i, "titulo", e.target.value)} /></label>
          <label>Conteúdo (HTML: &lt;p&gt;, &lt;h3&gt;, &lt;code&gt;, &lt;pre&gt;...)
            <textarea rows={5} value={s.conteudo} onChange={(e) => mudarSecao(i, "conteudo", e.target.value)} />
          </label>
          {s.videos.map((v, k) => (
            <div key={k} className="adm-video">
              <Film size={15} /><span className="adm-video-titulo">{v.titulo}</span><code>{v.url}</code>
              <button type="button" className="adm-icone perigo" aria-label={`Tirar vídeo ${v.titulo}`}
                onClick={() => mudarSecao(i, "videos", s.videos.filter((_, j) => j !== k))}><Trash2 size={15} /></button>
            </div>
          ))}
          <FormVideo compacto onErro={setErro}
            onSalvar={async (t, u) => mudarSecao(i, "videos", [...s.videos, { titulo: t, url: u }])} />
        </fieldset>
      ))}
      <button type="button" className="adm-botao fantasma" onClick={() => setSecoes((ss) => [...ss, secaoVazia()])}><Plus size={14} /> Sessão</button>

      {erro && <p className="adm-erro" role="alert">{erro}</p>}
      <div className="adm-acoes">
        <button type="submit" className="adm-botao" disabled={salvando}>{salvando ? "Criando..." : "Criar curso"}</button>
        <button type="button" className="adm-botao fantasma" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
