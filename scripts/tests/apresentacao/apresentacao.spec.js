/**
 * apresentacao.spec.js — Roteiro curto de testes E2E para a apresentação do TCC.
 *
 * Feito para as telas atuais (React): usa placeholders, textos e classes visíveis, não os IDs
 * das telas HTML antigas. Roda devagar (slowMo) para dar para acompanhar no navegador.
 *
 *   npm run test:apresentacao        (dentro de scripts/, com o servidor na 8150)
 *
 * Cobre, em ordem:
 *   1. Quem não entrou vai para o login (a home é protegida)
 *   2. Senha errada mostra mensagem de erro
 *   3. Cadastro de um usuário novo leva para a home
 *   4. A home mostra o nome do usuário, os jogos e os cursos
 *   5. Abrir um jogo (2048) a partir da home
 *   6. Abrir um curso (Python) a partir da home
 *   7. Sair encerra a sessão: a home volta a pedir login
 */

import { test, expect } from '@playwright/test';

// Mais lento que o normal para a banca acompanhar cada passo
test.use({ launchOptions: { slowMo: 350 } });
// Um fluxo único, na ordem: cada teste continua de onde o anterior parou
test.describe.configure({ mode: 'serial' });

const uid = Date.now();
const aluno = {
  primeiroNome: 'Banca',
  ultimoNome: 'TCC',
  dataNascimento: '15/06/2000',
  email: `banca_${uid}@quebracodigo.test`,
  usuario: `banca_${uid}`,
  senha: 'Apresentacao123',
};

/** @type {import('@playwright/test').Page} */
let page;

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
});

test.afterAll(async () => {
  await page.close();
});

test.describe('Quebra Código — roteiro da apresentação', () => {

  test('1. quem não entrou é levado para o login', async () => {
    await page.goto('/');
    await expect(page).toHaveURL(/login\.html/);
    await expect(page.getByPlaceholder('Usuário')).toBeVisible();
  });

  test('2. senha errada mostra mensagem de erro', async () => {
    await page.getByPlaceholder('Usuário').fill('usuario_que_nao_existe');
    await page.getByPlaceholder('Senha').fill('senha-errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('.login-error')).toBeVisible();
    await expect(page).toHaveURL(/login\.html/);
  });

  test('3. cadastro de um usuário novo leva para a home', async () => {
    await page.getByRole('button', { name: 'Criar conta' }).click();
    await expect(page).toHaveURL(/cadastro\.html/);

    await page.getByPlaceholder('Primeiro nome').fill(aluno.primeiroNome);
    await page.getByPlaceholder('Último nome').fill(aluno.ultimoNome);
    await page.getByPlaceholder('dd/mm/aaaa').fill(aluno.dataNascimento);
    await page.getByPlaceholder('Email@exemplo.com').fill(aluno.email);
    await page.getByPlaceholder('Usuário').fill(aluno.usuario);
    await page.getByPlaceholder('Senha').fill(aluno.senha);
    await page.getByRole('button', { name: 'Criar conta' }).click();

    await expect(page).toHaveURL(/index\.html/, { timeout: 10_000 });
  });

  test('4. a home mostra o usuário, os jogos e os cursos', async () => {
    await expect(page.getByText(aluno.usuario)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Jogos' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cursos' })).toBeVisible();
    await expect(page.locator('a[href*="2048"]')).toBeVisible();
    await expect(page.locator('a[href*="curso=python"]')).toBeVisible();
  });

  test('5. abre um jogo (2048) a partir da home', async () => {
    await page.locator('a[href*="2048"]').click();
    await expect(page).toHaveURL(/2048/, { timeout: 10_000 });
    await expect(page).toHaveTitle(/2048/);
    await page.waitForTimeout(1500); // deixa o jogo aparecer na tela
    await page.goto('/index.html');
  });

  test('6. abre um curso (Python) a partir da home', async () => {
    await page.locator('a[href*="curso=python"]').click();
    await expect(page).toHaveURL(/curso=python/, { timeout: 10_000 });
    await expect(page).toHaveTitle(/Python/, { timeout: 10_000 });
    await page.waitForTimeout(1500);
    await page.goto('/index.html');
  });

  test('7. sair encerra a sessão e a home volta a pedir login', async () => {
    await page.locator('.side-sair').click();
    await expect(page).toHaveURL(/login\.html/, { timeout: 10_000 });
    await page.goto('/');
    await expect(page).toHaveURL(/login\.html/);
  });
});
