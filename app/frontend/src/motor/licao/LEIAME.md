# Lições roteirizadas

Atos 1, 2 e 3 de "O Computador Não Adivinha Nada" (roteiro em `docs/motor-licoes/licao-01-roteiro-narrativo.md`).
Abrir com `npm run dev` em `/motor/` (ato 1), `/motor/?ato=2` ou `/motor/?ato=3`; a oficina livre de antes continua em
`/motor/?cena=oficina`. `?qualidade=economica` desliga bloom e reduz partículas.
Os atos se encadeiam: ao fim de cada um, o roteiro indica o `proximo` e a `LicaoScene` reinicia nele. O ponto de
retomada fica no servidor (`checkpoint.js`: percentual da missão 1, ato 2 = 34%, ato 3 = 67%); `/motor/` sem `?ato`
começa do ato salvo.

## Como as peças se encaixam

| Peça | Arquivo | Papel |
|---|---|---|
| Cena da lição | `../cenas/LicaoScene.js` | Carrega o mapa do roteiro, cria Byte e Lito, liga efeitos e grade, chama o diretor. |
| Diretor | `diretor.js` | Executa o roteiro passo a passo (`fala`, `mover`, `encenar`, `desafio`, `conceito`, `fim`...). |
| Roteiros | `ato1.js`, `ato2.js`, `ato3.js` | Passos das cenas e os desafios de terminal (laço até acertar, com reação a cada erro e dicas). |
| Comandos | `comandosRobo.js`, `comandosBraco.js` | O que a roda (`andar`) e o braço (`pegar`, `desligar`, `remover`, `encaixar`, `ligar`) fazem com cada linha. |
| Objetos da história | `props.js` + `../assets/props/` | Chaves, alavanca da chave geral, conectores e peça queimada (gerados por `gerar-props.mjs`). |
| Ponte com a interface | `ponteUi.js` + `../eventos.js` (`UI`) | Pedidos do motor e respostas do aluno, por eventos. |
| Interface React | `../ui/` | Diálogo, terminal lateral, cartela do ato, cartão de conceito e tela final. |
| Efeitos | `../sistemas/efeitos.js` | Mapa de luz (ambiente + luzes), bloom, faíscas, poeira, blocos acesos, "?". |
| Grade e rota | `../sistemas/grade.js`, `../sistemas/rota.js` | Blocos livres/ocupados; rota A* e o código gerado pelo pen drive (ato 2). |
| Figurantes | `figurantes.js` + `../assets/figurantes/` | Cientistas e robôs de serviço (troca de paleta, `gerar-figurantes.mjs`). |
| Mapas | `sala-recarga.tmj`, `baia-reparos.tmj` | Gerados por `../assets/mapas/fonte/gerar-salas.mjs`; editáveis no Tiled. Os pontos nomeados (marcadores) posicionam atores e objetos. |

## Para o próximo ato

- Novos comandos (`virar`, `irPara`, `pegar`...) entram em `comandosRobo.js`.
- Novo mapa: acrescentar a sala em `gerar-salas.mjs` (ou desenhar no Tiled), registrar em `MAPAS` e no `PreloadScene`.
- Novo roteiro: um arquivo como `ato1.js` registrado em `ROTEIROS` da `LicaoScene`.
- O formato de roteiro do backend (versão 2) deve nascer do que estes arquivos precisaram; o roteiro ainda vive no front.
