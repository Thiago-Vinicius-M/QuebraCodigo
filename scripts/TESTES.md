# Testes Automatizados — QuebraCódigo

## Testes unitários e de API (para a apresentação)

Roda os 24 testes de JavaScript e os 240 do back-end (Java), mostra cada grupo ao vivo com ✔
e o tempo (sem o log do Spring/Hibernate) e abre um relatório visual no navegador.
Não precisa do servidor nem do banco rodando. Funciona de qualquer pasta:

```powershell
powershell -ExecutionPolicy Bypass -File C:\QuebraCodigo\scripts\testes.ps1
```

Opções: `-SoJava`, `-SoJs` e `-SemRelatorio`. O relatório fica em `app/target/relatorio-testes/index.html`
e o log completo do Maven em `app/target/relatorio-testes/maven.log`.

Linhas como `ERROR ... Check constraint violation: TESTE_LIMITE_PONTOS` no log completo são esperadas:
são testes conferindo que o banco recusa dados inválidos.

## Testes no navegador para a apresentação (Playwright)

Roteiro curto (7 testes, cerca de 20 s) em `tests/apresentacao/`, feito para as telas atuais.
O navegador abre e clica sozinho, mais devagar que o normal para dar para acompanhar:
home protegida → senha errada → cadastro → home com jogos e cursos → abre o 2048 → abre o curso de
Python → sair. Precisa do servidor rodando em `http://localhost:8150`.

```powershell
cd C:\QuebraCodigo\scripts
npm run test:apresentacao
```

Com a interface visual do Playwright (lista de testes, linha do tempo e cada passo clicável):

```powershell
npm run test:apresentacao:ui
```

Atenção: a suíte antiga (`tests/auth`, `tests/navigation`, `tests/games`, `tests/regression`) foi escrita
para as telas HTML de antes da migração para React e procura IDs que não existem mais
(`#login-btn`, `#first-name`, `#criarConta-button`...). Ela precisa ser atualizada antes de usar.

## Testes de ponta a ponta (Playwright, suíte antiga)

## Pré-requisitos

1. Servidor Spring Boot rodando em `http://localhost:8150`
2. Banco PostgreSQL configurado e acessível
3. Node.js 18+

## Instalação

```bash
cd scripts
npm install
npx playwright install chromium
```

## Como rodar os testes

| Comando | O que faz |
|---|---|
| `npm test` | Todos os testes (headless) |
| `npm run test:headed` | Todos os testes com janela visível |
| `npm run test:smoke` | Apenas testes críticos marcados com @smoke |
| `npm run test:auth` | Apenas testes de autenticação |
| `npm run test:report` | Abre o relatório HTML do último run |
| `npm run test:ui` | Interface visual do Playwright |
| `npm run test:debug` | Modo debug (passo a passo) |

## Estrutura

```
scripts/
├── playwright.config.js        # Configuração central
├── tests/
│   ├── auth/
│   │   ├── login.spec.js       # 9 testes de login
│   │   ├── register.spec.js    # 9 testes de cadastro
│   │   └── logout.spec.js      # 4 testes de logout/sessão
│   ├── navigation/
│   │   └── pages.spec.js       # 10 testes de navegação e responsividade
│   └── regression/
│       └── smoke.spec.js       # 7 testes de regressão e fluxo completo
├── pages/                      # Page Object Model
│   ├── LoginPage.js
│   ├── RegisterPage.js
│   └── HomePage.js
├── fixtures/
│   └── auth.fixture.js         # Fixture de autenticação reutilizável
└── screenshots/                # Screenshots capturadas automaticamente
```

## Relatório HTML

Após rodar os testes:
```bash
npm run test:report
```
O relatório abre no browser com detalhes de cada teste, screenshots e vídeos de falhas.
