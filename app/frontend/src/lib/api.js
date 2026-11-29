const JSON_HEADERS = { "Content-Type": "application/json" };

async function request(path, options = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: { ...JSON_HEADERS, ...(options.headers || {}) },
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || "Erro de conexão. Tente novamente.");
    // Status e corpo permitem tratar 401/403/404/409/422 sem depender do texto (ex.: cenasPendentes no 422
    // da conclusão de lição). Falha de rede não chega aqui: o fetch rejeita e err.status fica indefinido.
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export function login(usuario, senha) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ usuario, senha }),
  });
}

export function register(payload) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function forgotPassword(email) {
  return request("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token, novaSenha) {
  return request("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, novaSenha }),
  });
}

// Não autenticado (ou back-end fora do ar) é um estado normal aqui
// (visitante), não um erro — por isso não usa o request() genérico, que
// lançaria em qualquer resposta !ok, e engole falha de rede também.
export async function me() {
  try {
    const res = await fetch("/auth/me", { credentials: "same-origin" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Cards de cursos da home (editáveis no painel do admin). Falha devolve null e a home usa a lista fixa.
export async function getCatalogoCursos() {
  try {
    const res = await fetch("/api/catalogo-cursos", { credentials: "same-origin" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Falha de rede não impede sair da tela: a navegação para o login acontece de qualquer forma.
export async function logout() {
  try {
    await fetch("/auth/logout", { method: "POST", credentials: "same-origin" });
  } catch {
    // ignora
  }
}

export function updateProfile(payload) {
  return request("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// ===== Trilha de missões (card principal da home) e pontos do perfil =====

export function getMissoes() {
  return request("/api/missoes");
}

export function iniciarMissao(numero) {
  return request(`/api/missoes/${numero}/iniciar`, { method: "POST" });
}

export function getMeusPontos() {
  return request("/api/pontos/me");
}
