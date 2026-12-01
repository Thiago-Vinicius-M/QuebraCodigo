<#
  Roda os testes automatizados do Quebra Código de um jeito apresentável:
  - front (JavaScript, node --test) e back-end (Java, mvn test);
  - mostra ao vivo cada grupo de testes com ✔/✖ e o tempo, sem o log do Spring/Hibernate
    (que vai para arquivo em app/target/surefire-reports);
  - no fim abre um relatório HTML com cada teste pelo nome.

  Uso (de qualquer pasta):
      powershell -ExecutionPolicy Bypass -File C:\QuebraCodigo\scripts\testes.ps1
  Opções:
      -SoJava / -SoJs        roda só uma das partes
      -SemRelatorio          não abre o relatório no navegador
#>
param(
    [switch]$SoJava,
    [switch]$SoJs,
    [switch]$SemRelatorio
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$raiz = Split-Path $PSScriptRoot -Parent
$app = Join-Path $raiz 'app'
$saida = Join-Path $app 'target\relatorio-testes'
$surefire = Join-Path $app 'target\surefire-reports'
$SIMBOLO_OK = [char]0x2714    # ✔ (no PowerShell as variáveis não diferenciam maiúsculas)
$SIMBOLO_FALHA = [char]0x2716 # ✖

function Escrever-Titulo($texto) {
    Write-Host ''
    Write-Host ('=' * 64) -ForegroundColor DarkCyan
    Write-Host "  $texto" -ForegroundColor Cyan
    Write-Host ('=' * 64) -ForegroundColor DarkCyan
}

# "semSessaoAHomeVaiParaOLogin(String)[2]" -> "sem sessao a home vai para o login"
function Nome-Legivel($nome) {
    $base = ($nome -replace '\(.*$', '') -replace '\[\d+\]$', ''
    $palavras = [regex]::Replace($base, '(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[a-zA-Z])(?=\d)', ' ')
    $txt = $palavras.ToLower().Trim()
    if ($txt.Length -gt 0) { $txt = $txt.Substring(0, 1).ToUpper() + $txt.Substring(1) }
    return $txt
}

# "HomeExigeLoginTest" -> "Home exige login"
function Classe-Legivel($classe) {
    $curta = ($classe -split '\.')[-1] -replace 'Test$', ''
    return (Nome-Legivel $curta)
}

# Testes parametrizados rodam o mesmo método com vários valores: no relatório viram uma linha "x N casos"
function Agrupar-Casos($testes) {
    $lista = @()
    foreach ($g in ($testes | Group-Object Nome)) {
        $falhos = @($g.Group | Where-Object { -not $_.Ok })
        $erro = ''; if ($falhos.Count) { $erro = $falhos[0].Erro }
        $lista += [pscustomobject]@{ Nome = $g.Name; Ok = ($falhos.Count -eq 0); Tempo = ($g.Group | Measure-Object Tempo -Sum).Sum; Erro = $erro; Qtd = $g.Count }
    }
    return $lista
}

function Area-Da-Classe($classe) {
    if ($classe -match '\.api\.') { return 'API, segurança e painel' }
    if ($classe -match '\.service\.') { return 'Regras de negócio' }
    if ($classe -match '\.game\.') { return 'Regras dos jogos' }
    if ($classe -match '\.config\.') { return 'Configuração' }
    return 'Outros'
}

New-Item -ItemType Directory -Force $saida | Out-Null
$inicio = Get-Date
$resultadoJs = $null
$resultadoJava = $null

# ---------------------------------------------------------------- JavaScript
if (-not $SoJava) {
    Escrever-Titulo 'Testes do front-end (JavaScript)'
    $xmlJs = Join-Path $saida 'js.xml'
    if (Test-Path $xmlJs) { Remove-Item $xmlJs -Force }
    Push-Location $app
    try {
        & node --test --test-reporter=spec --test-reporter-destination=stdout `
            --test-reporter=junit "--test-reporter-destination=$xmlJs" 'src/test/js/*.test.mjs'
        $resultadoJs = ($LASTEXITCODE -eq 0)
    } finally { Pop-Location }
}

# ---------------------------------------------------------------- Java
if (-not $SoJs) {
    Escrever-Titulo 'Testes do back-end (Java / Spring Boot)'
    Write-Host '  Compilando e subindo o contexto de testes (leva uns 30 s na primeira vez)...' -ForegroundColor DarkGray
    if (Test-Path $surefire) { Remove-Item $surefire -Recurse -Force }
    $logMaven = Join-Path $saida 'maven.log'
    $atual = $null
    $linhasMaven = New-Object System.Collections.Generic.List[string]
    # redirectTestOutputToFile: o log do Spring/Hibernate vai para arquivo, não para a tela
    # cmd junta stdout e stderr: no PowerShell 5.1 o "2>&1" transformaria avisos do Java em erro
    $pom = Join-Path $app 'pom.xml'
    $ErrorActionPreference = 'Continue'
    & cmd /c "mvn -f ""$pom"" test -Dsurefire.redirectTestOutputToFile=true -Dstyle.color=never 2>&1" |
        ForEach-Object {
            $linha = "$_"
            $linhasMaven.Add($linha)
            # -cmatch e ancorado: "-match" ignora maiúsculas e pegaria o "process running for" do Spring
            if ($linha -cmatch '^\[INFO\] Running (\S+)') {
                $atual = $Matches[1]
                Write-Host ('  > ' + (Classe-Legivel $atual) + ' ...') -NoNewline -ForegroundColor Gray
            }
            elseif ($linha -cmatch '^\[(INFO|ERROR|WARNING)\] Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+), Time elapsed: ([\d.,]+) s.* -- in (\S+)') {
                $qtd = [int]$Matches[2]; $falhas = [int]$Matches[3] + [int]$Matches[4]
                $palavra = 'testes'; if ($qtd -eq 1) { $palavra = 'teste' }
                if ($falhas -eq 0) { Write-Host (" $SIMBOLO_OK $qtd $palavra ($($Matches[6]) s)") -ForegroundColor Green }
                else { Write-Host (" $SIMBOLO_FALHA $falhas de $qtd falharam") -ForegroundColor Red }
            }
            elseif ($linha -match 'COMPILATION ERROR|BUILD FAILURE') {
                Write-Host ''
                Write-Host "  $linha" -ForegroundColor Red
            }
        }
    $resultadoJava = ($LASTEXITCODE -eq 0)
    [System.IO.File]::WriteAllLines($logMaven, $linhasMaven, (New-Object System.Text.UTF8Encoding($false)))
    $ErrorActionPreference = 'Stop'
    if (-not $resultadoJava) { Write-Host "  Detalhes do Maven em: $logMaven" -ForegroundColor Yellow }
}

# ---------------------------------------------------------------- Coleta dos resultados
$grupos = @()   # cada grupo: Area, Classe, Testes (lista de Nome/Ok/Tempo/Erro)

if ($resultadoJava -ne $null -and (Test-Path $surefire)) {
    foreach ($arq in Get-ChildItem $surefire -Filter 'TEST-*.xml') {
        [xml]$x = Get-Content $arq.FullName -Raw -Encoding UTF8
        $suite = $x.testsuite
        $testes = @()
        foreach ($tc in $suite.testcase) {
            $falhou = ($tc.failure -ne $null) -or ($tc.error -ne $null)
            $msg = ''
            if ($tc.failure) { $msg = $tc.failure.message } elseif ($tc.error) { $msg = $tc.error.message }
            $testes += [pscustomobject]@{ Nome = (Nome-Legivel $tc.name); Ok = (-not $falhou); Tempo = [double]::Parse($tc.time, [Globalization.CultureInfo]::InvariantCulture); Erro = $msg }
        }
        $grupos += [pscustomobject]@{ Area = (Area-Da-Classe $suite.name); Classe = (Classe-Legivel $suite.name); Testes = $testes; Casos = (Agrupar-Casos $testes) }
    }
}

if ($resultadoJs -ne $null -and (Test-Path (Join-Path $saida 'js.xml'))) {
    [xml]$x = Get-Content (Join-Path $saida 'js.xml') -Raw -Encoding UTF8
    foreach ($suite in $x.SelectNodes('//testsuite')) {
        $testes = @()
        foreach ($tc in $suite.SelectNodes('testcase')) {
            $falhou = ($tc.SelectSingleNode('failure') -ne $null)
            $testes += [pscustomobject]@{ Nome = $tc.name; Ok = (-not $falhou); Tempo = [double]::Parse(($tc.time -replace ',', '.'), [Globalization.CultureInfo]::InvariantCulture); Erro = '' }
        }
        if ($testes.Count) { $grupos += [pscustomobject]@{ Area = 'Front-end (JavaScript)'; Classe = $suite.name; Testes = $testes; Casos = (Agrupar-Casos $testes) } }
    }
    # testes de nível superior (sem describe) ficam soltos no XML
    $soltos = @()
    foreach ($tc in $x.SelectNodes('/testsuites/testcase')) {
        $soltos += [pscustomobject]@{ Nome = $tc.name; Ok = ($tc.SelectSingleNode('failure') -eq $null); Tempo = [double]::Parse(($tc.time -replace ',', '.'), [Globalization.CultureInfo]::InvariantCulture); Erro = '' }
    }
    if ($soltos.Count) { $grupos += [pscustomobject]@{ Area = 'Front-end (JavaScript)'; Classe = 'Cliente da API e telas estáticas'; Testes = $soltos; Casos = (Agrupar-Casos $soltos) } }
}

$todos = @($grupos | ForEach-Object { $_.Testes })
$total = $todos.Count
$passaram = @($todos | Where-Object { $_.Ok }).Count
$falharam = $total - $passaram
$duracao = [math]::Round(((Get-Date) - $inicio).TotalSeconds)

# ---------------------------------------------------------------- Resumo no terminal
Escrever-Titulo 'Resumo'
foreach ($area in ($grupos | Select-Object -ExpandProperty Area -Unique)) {
    $t = @($grupos | Where-Object { $_.Area -eq $area } | ForEach-Object { $_.Testes })
    $ok = @($t | Where-Object { $_.Ok }).Count
    $cor = 'Green'; if ($ok -ne $t.Count) { $cor = 'Red' }
    Write-Host ('  {0,-34} {1,4} de {2,-4} passaram' -f $area, $ok, $t.Count) -ForegroundColor $cor
}
Write-Host ''
if ($falharam -eq 0 -and $total -gt 0) {
    Write-Host "  $SIMBOLO_OK  $total testes passaram em $duracao s" -ForegroundColor Green
} else {
    Write-Host "  $SIMBOLO_FALHA  $falharam de $total testes falharam" -ForegroundColor Red
}

# ---------------------------------------------------------------- Relatório HTML
function Html($s) { return [System.Net.WebUtility]::HtmlEncode("$s") }
$sb = New-Object System.Text.StringBuilder
[void]$sb.Append(@"
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Testes automatizados - Quebra Código</title>
<style>
:root { --ok:#34d399; --falha:#f87171; --texto:#eef1ff; --suave:#a9b1d6; --cartao:rgba(255,255,255,.08); --borda:rgba(255,255,255,.14); }
* { box-sizing:border-box; }
body { margin:0; font-family:'Segoe UI',system-ui,sans-serif; color:var(--texto); min-height:100vh;
  background:linear-gradient(180deg,#0A0F2C 0%,#111A3A 22%,#1C2E6C 50%,#3A1F78 78%,#5C2D91 100%) fixed; }
main { max-width:1100px; margin:0 auto; padding:32px 20px 60px; }
h1 { margin:0 0 4px; font-size:30px; } .sub { color:var(--suave); margin:0 0 24px; }
.numeros { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:28px; }
.num { background:var(--cartao); border:1px solid var(--borda); border-radius:16px; padding:16px 18px; }
.num b { display:block; font-size:34px; line-height:1.1; } .num span { color:var(--suave); font-size:14px; }
.num.ok b { color:var(--ok); } .num.falha b { color:var(--falha); }
.barra { height:10px; border-radius:99px; background:rgba(255,255,255,.12); overflow:hidden; margin:-12px 0 28px; }
.barra i { display:block; height:100%; background:var(--ok); }
h2 { font-size:20px; margin:28px 0 10px; display:flex; justify-content:space-between; align-items:baseline; }
h2 small { color:var(--suave); font-weight:400; font-size:14px; }
details { background:var(--cartao); border:1px solid var(--borda); border-radius:14px; margin-bottom:8px; }
summary { cursor:pointer; padding:12px 16px; display:flex; justify-content:space-between; gap:12px; list-style:none; }
summary::-webkit-details-marker { display:none; }
summary .nome::before { content:'\25B8'; display:inline-block; width:18px; color:var(--suave); transition:transform .2s; }
details[open] summary .nome::before { transform:rotate(90deg); }
summary .cont { color:var(--ok); white-space:nowrap; } details.tem-falha summary .cont { color:var(--falha); }
ul { margin:0; padding:0 16px 12px 40px; list-style:none; }
li { padding:5px 0; border-top:1px solid rgba(255,255,255,.06); display:flex; justify-content:space-between; gap:12px; }
li .t { color:var(--suave); font-size:13px; white-space:nowrap; }
li.ok::before { content:'\2714'; color:var(--ok); margin-right:8px; } li.falha::before { content:'\2716'; color:var(--falha); margin-right:8px; }
li .n { flex:1; } .casos { color:var(--suave); font-size:12px; border:1px solid var(--borda); border-radius:99px; padding:1px 8px; margin-left:6px; } li .erro { display:block; color:var(--falha); font-size:13px; margin-top:2px; }
.acoes { margin-bottom:18px; } .acoes button { background:var(--cartao); color:var(--texto); border:1px solid var(--borda); border-radius:99px; padding:6px 14px; cursor:pointer; margin-right:6px; }
@media (max-width:700px) { .numeros { grid-template-columns:repeat(2,1fr); } }
</style></head><body><main>
<h1>Testes automatizados</h1>
<p class="sub">Quebra Código &middot; executado em $(Html (Get-Date -Format 'dd/MM/yyyy HH:mm'))</p>
<div class="numeros">
  <div class="num"><b>$total</b><span>testes</span></div>
  <div class="num ok"><b>$passaram</b><span>passaram</span></div>
  <div class="num $(if ($falharam) { 'falha' } else { '' })"><b>$falharam</b><span>falharam</span></div>
  <div class="num"><b>$duracao s</b><span>duração total</span></div>
</div>
<div class="barra"><i style="width:$(if ($total) { [math]::Round(100 * $passaram / $total, 1) } else { 0 })%"></i></div>
<div class="acoes"><button onclick="document.querySelectorAll('details').forEach(d=>d.open=true)">Abrir todos</button><button onclick="document.querySelectorAll('details').forEach(d=>d.open=false)">Fechar todos</button></div>
"@)
foreach ($area in ($grupos | Select-Object -ExpandProperty Area -Unique)) {
    $gs = @($grupos | Where-Object { $_.Area -eq $area } | Sort-Object Classe)
    $t = @($gs | ForEach-Object { $_.Testes })
    [void]$sb.Append("<h2>$(Html $area) <small>$(@($t | Where-Object { $_.Ok }).Count) de $($t.Count) passaram</small></h2>")
    foreach ($g in $gs) {
        $ok = @($g.Testes | Where-Object { $_.Ok }).Count
        $cls = ''; if ($ok -ne $g.Testes.Count) { $cls = ' class="tem-falha" open' }
        [void]$sb.Append("<details$cls><summary><span class=""nome"">$(Html $g.Classe)</span><span class=""cont"">$ok / $($g.Testes.Count)</span></summary><ul>")
        foreach ($tt in $g.Casos) {
            $c = 'ok'; if (-not $tt.Ok) { $c = 'falha' }
            $erro = ''; if ($tt.Erro) { $erro = "<span class=""erro"">$(Html $tt.Erro)</span>" }
            $casos = ''; if ($tt.Qtd -gt 1) { $casos = " <span class=""casos"">&times; $($tt.Qtd) casos</span>" }
            [void]$sb.Append("<li class=""$c""><span class=""n"">$(Html $tt.Nome)$casos$erro</span><span class=""t"">$([math]::Round($tt.Tempo * 1000)) ms</span></li>")
        }
        [void]$sb.Append('</ul></details>')
    }
}
[void]$sb.Append('</main></body></html>')
$html = Join-Path $saida 'index.html'
[System.IO.File]::WriteAllText($html, $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
Write-Host ''
Write-Host "  Relatório: $html" -ForegroundColor DarkGray
if (-not $SemRelatorio) { Start-Process $html }

if ($falharam -gt 0 -or $resultadoJava -eq $false -or $resultadoJs -eq $false) { exit 1 }
exit 0
