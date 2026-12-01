/**
 * apresentacao.spec.js — Roteiro de testes E2E para a apresentação do TCC.
 *
 * Feito para as telas atuais (React): usa placeholders, textos e classes visíveis, não os IDs
 * das telas HTML antigas. Roda devagar (slowMo) para dar para acompanhar no navegador.
 *
 * Cada teste é INDEPENDENTE: pode rodar sozinho (no ▶ da interface do Playwright) ou junto
 * com os outros, em qualquer ordem. Os que precisam de login criam um usuário novo pela API
 * e já entram com ele antes de começar.
 *
 *   npm run test:apresentacao        navegador visível
 *   npm run test:apresentacao:ui     interface do Playwright
 *   (dentro de scripts/, com o servidor rodando em http://localhost:8150)
 */

import { test, expect } from '@playwright/test';

// Mais lento que o normal para a banca acompanhar cada passo
test.use({ launchOptions: { slowMo: 300 } });

// ── Apoio ────────────────────────────────────────────────────────────────────

let contador = 0;
/** Dados de um usuário que ainda não existe no banco. */
function novoUsuario() {
  const uid = `${Date.now()}${contador++}`;
  return {
    primeiroNome: 'Banca',
    ultimoNome: 'TCC',
    dataNascimento: '15/06/2000',
    email: `banca_${uid}@quebracodigo.test`,
    usuario: `banca_${uid}`,
    senha: 'Apresentacao123',
  };
}

/** Cria o usuário pela API (sem passar pela tela). */
async function cadastrarPelaApi(request, usuario) {
  const res = await request.post('/auth/register', { data: usuario });
  expect(res.ok(), `cadastro pela API respondeu ${res.status()}`).toBeTruthy();
}

/**
 * Cria um usuário e já deixa a aba logada com ele. page.request divide os cookies com a aba,
 * então a sessão criada no cadastro vale para as páginas abertas depois.
 */
async function entrarComUsuarioNovo(page) {
  const usuario = novoUsuario();
  await cadastrarPelaApi(page.request, usuario);
  await page.goto('/index.html');
  await expect(page).toHaveURL(/index\.html/);
  return usuario;
}

/** Preenche o formulário de cadastro; campos ausentes em `dados` ficam vazios. */
async function preencherCadastro(page, dados) {
  const campos = [
    ['Primeiro nome', dados.primeiroNome],
    ['Último nome', dados.ultimoNome],
    ['dd/mm/aaaa', dados.dataNascimento],
    ['Email@exemplo.com', dados.email],
    ['Usuário', dados.usuario],
    ['Senha', dados.senha],
  ];
  for (const [placeholder, valor] of campos) {
    if (valor) await page.getByPlaceholder(placeholder).fill(valor);
  }
}

/** Clica em "Criar conta" e devolve a mensagem do alert() de validação do front. */
async function criarContaEsperandoAviso(page) {
  // O alert() bloqueia a página: precisa ser fechado no momento em que aparece,
  // senão o clique fica esperando para sempre
  let mensagem = null;
  page.once('dialog', async (dialogo) => {
    mensagem = dialogo.message();
    await dialogo.accept();
  });
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect.poll(() => mensagem, { timeout: 5_000 }).not.toBeNull();
  return mensagem;
}

// ── 1. Acesso e login ────────────────────────────────────────────────────────

test.describe('1. Acesso e login', () => {

  test('quem não entrou é levado da home para o login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/login\.html/);
    await expect(page.getByPlaceholder('Usuário')).toBeVisible();
  });

  test('jogo sem login também leva para o login', async ({ page }) => {
    await page.goto('/games/2048/2048.html');
    await expect(page).toHaveURL(/login\.html/);
  });

  test('senha errada mostra mensagem de erro', async ({ page, request }) => {
    const usuario = novoUsuario();
    await cadastrarPelaApi(request, usuario);

    await page.goto('/login.html');
    await page.getByPlaceholder('Usuário').fill(usuario.usuario);
    await page.getByPlaceholder('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('.login-error')).toBeVisible();
    await expect(page).toHaveURL(/login\.html/);
  });

  test('usuário que não existe mostra mensagem de erro', async ({ page }) => {
    await page.goto('/login.html');
    await page.getByPlaceholder('Usuário').fill(`nao_existe_${Date.now()}`);
    await page.getByPlaceholder('Senha').fill('qualquer123');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('.login-error')).toBeVisible();
    await expect(page).toHaveURL(/login\.html/);
  });

  test('login correto leva para a home com o nome do usuário', async ({ page, request }) => {
    const usuario = novoUsuario();
    await cadastrarPelaApi(request, usuario);

    await page.goto('/login.html');
    await page.getByPlaceholder('Usuário').fill(usuario.usuario);
    await page.getByPlaceholder('Senha').fill(usuario.senha);
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page).toHaveURL(/index\.html/, { timeout: 10_000 });
    await expect(page.getByText(usuario.usuario)).toBeVisible();
  });
});

// ── 2. Cadastro ──────────────────────────────────────────────────────────────

test.describe('2. Cadastro', () => {

  test('cadastro completo cria a conta e entra na home', async ({ page }) => {
    const usuario = novoUsuario();
    await page.goto('/cadastro.html');
    await preencherCadastro(page, usuario);
    await page.getByRole('button', { name: 'Criar conta' }).click();

    await expect(page).toHaveURL(/index\.html/, { timeout: 10_000 });
    await expect(page.getByText(usuario.usuario)).toBeVisible();
  });

  test('cadastro sem o primeiro nome é recusado', async ({ page }) => {
    const { primeiroNome, ...semNome } = novoUsuario();
    await page.goto('/cadastro.html');
    await preencherCadastro(page, semNome);

    const aviso = await criarContaEsperandoAviso(page);
    expect(aviso.toLowerCase()).toContain('nome');
    await expect(page).toHaveURL(/cadastro\.html/);
  });

  test('cadastro com data de nascimento incompleta é recusado', async ({ page }) => {
    const usuario = { ...novoUsuario(), dataNascimento: '15/06' };
    await page.goto('/cadastro.html');
    await preencherCadastro(page, usuario);

    const aviso = await criarContaEsperandoAviso(page);
    expect(aviso.toLowerCase()).toContain('data');
    await expect(page).toHaveURL(/cadastro\.html/);
  });

  test('o campo de data corrige uma data impossível enquanto digita', async ({ page }) => {
    await page.goto('/cadastro.html');
    const data = page.getByPlaceholder('dd/mm/aaaa');
    await data.pressSequentially('31022000', { delay: 80 });
    // 31 de fevereiro não existe: a máscara troca pelo último dia possível do mês
    await expect(data).toHaveValue('29/02/2000');
  });

  test('cadastro com usuário que já existe é recusado', async ({ page, request }) => {
    const existente = novoUsuario();
    await cadastrarPelaApi(request, existente);

    await page.goto('/cadastro.html');
    await preencherCadastro(page, { ...novoUsuario(), usuario: existente.usuario });
    await page.getByRole('button', { name: 'Criar conta' }).click();

    await expect(page.locator('#cadastro-msg')).toContainText('usuário', { ignoreCase: true });
    await expect(page).toHaveURL(/cadastro\.html/);
  });
});

// ── 3. Home ──────────────────────────────────────────────────────────────────

test.describe('3. Home', () => {

  test('a home lista os jogos e os cursos', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await expect(page.getByRole('heading', { name: 'Jogos' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cursos' })).toBeVisible();
    for (const jogo of ['memory', 'connect4', 'sudoku', '2048']) {
      await expect(page.locator(`a[href*="${jogo}"]`).first()).toBeVisible();
    }
    for (const curso of ['python', 'java', 'javascript']) {
      // $= (termina com): "curso=java" sozinho também casaria com "curso=javascript"
      await expect(page.locator(`a[href$="curso=${curso}"]`)).toBeAttached();
    }
  });
});

// ── 4. Jogo 2048 ─────────────────────────────────────────────────────────────

test.describe('4. Jogo 2048', () => {

  test('o 2048 responde às setas do teclado', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.locator('a[href*="2048"]').first().click();
    await expect(page).toHaveURL(/2048/, { timeout: 10_000 });
    await expect(page.locator('.tile')).toHaveCount(2);

    const desfazer = page.getByRole('button', { name: /Desfazer/ });
    await expect(desfazer).toBeDisabled();

    // Pelo menos uma das direções sempre mexe as peças; depois de uma jogada válida o
    // "Desfazer" é habilitado e uma peça nova aparece
    for (const tecla of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) {
      await page.keyboard.press(tecla);
      if (await desfazer.isEnabled()) break;
    }
    await expect(desfazer).toBeEnabled();
    for (const tecla of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown']) {
      await page.keyboard.press(tecla);
    }
  });

  test('reiniciar o 2048 volta para duas peças e zero pontos', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.goto('/games/2048/2048.html');
    await expect(page.locator('.tile')).toHaveCount(2);

    for (const tecla of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      await page.keyboard.press(tecla);
    }
    await page.getByRole('button', { name: /Reiniciar/ }).click();

    await expect(page.locator('.tile')).toHaveCount(2);
    await expect(page.locator('.score-value').first()).toHaveText('0');
    await expect(page.getByRole('button', { name: /Desfazer/ })).toBeDisabled();
  });
});

// ── 5. Lições ────────────────────────────────────────────────────────────────

test.describe('5. Lições', () => {

  test('o card da trilha abre a lição 1', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    const iniciar = page.locator('.trilha-cta');
    await expect(iniciar).toBeVisible();
    await iniciar.click();
    await expect(page).toHaveURL(/\/motor\//, { timeout: 10_000 });
    await page.waitForTimeout(1500); // deixa a lição aparecer na tela
  });
});

// ── 6. Cursos ────────────────────────────────────────────────────────────────

test.describe('6. Cursos', () => {

  test('abre o curso de Python pela home', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.locator('a[href*="curso=python"]').click();
    await expect(page).toHaveURL(/curso=python/, { timeout: 10_000 });
    await expect(page).toHaveTitle(/Python/, { timeout: 10_000 });
    await expect(page.locator('#course-nav a').first()).toBeVisible();
  });

  test('o menu lateral do curso troca de seção', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.goto('/courses/course.html?curso=python');
    const links = page.locator('#course-nav a');
    await expect(links.nth(2)).toBeVisible({ timeout: 10_000 });

    const destino = links.nth(2);
    const titulo = (await destino.textContent()).trim();
    await destino.click();

    await expect(page.locator('#lesson-area')).toContainText(titulo, { timeout: 10_000 });
  });

  test('o botão Próximo avança para a próxima seção', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.goto('/courses/course.html?curso=python');
    await expect(page).toHaveURL(/licaoId=/, { timeout: 10_000 });
    const antes = new URL(page.url()).searchParams.get('licaoId');

    await page.getByRole('button', { name: 'Próximo' }).click();

    await expect.poll(() => new URL(page.url()).searchParams.get('licaoId')).not.toBe(antes);
  });

  test('dá para trocar de curso voltando pela home', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.goto('/courses/course.html?curso=python');
    await expect(page).toHaveTitle(/Python/, { timeout: 10_000 });

    await page.goto('/index.html');
    await page.locator('a[href*="curso=javascript"]').click();
    await expect(page).toHaveURL(/curso=javascript/, { timeout: 10_000 });
    await expect(page).toHaveTitle(/JavaScript/, { timeout: 10_000 });
  });
});

// ── 7. Sair ──────────────────────────────────────────────────────────────────

test.describe('7. Sair', () => {

  test('sair encerra a sessão e a home volta a pedir login', async ({ page }) => {
    await entrarComUsuarioNovo(page);
    await page.locator('.side-sair').click();
    await expect(page).toHaveURL(/login\.html/, { timeout: 10_000 });

    await page.goto('/');
    await expect(page).toHaveURL(/login\.html/);
  });
});
