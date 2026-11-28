# Byte

Robô com cabeça-tela, antena, braços articulados, rodas e o terminal de emergência dobrado no ombro direito. Arte original do Quebra-Código, gerada por `fonte/gerar-byte.mjs`
com as primitivas e a paleta da oficina (`../oficina/fonte/desenho.mjs`). Licença: ver `../oficina/LICENCA.txt`.

## Direção de arte

- Mesma vista 3/4 da oficina: tampo claro em cima, face visível mais escura, contorno `#081028`, sombra no chão.
- Corpo claro (`#e4eef8` / `#b4c8dc`) para destacar no piso escuro, faixa azul na base e olhos e antena em ciano,
  seguindo os robôs das referências (`../ref/`) e o cubo ciano do logo (usado só como inspiração, sem alteração).
- Sem rotação do sprite: a direção é dada pelos quadros (frente, costas, lado; esquerda = lado espelhado).

## Spritesheet

`spritesheet/byte_spritesheet.png`: 640×96, quadros de 32×32, margem e espaçamento 0. Tabela dos quadros em
`spritesheet/byte_spritesheet_info.txt`.

| Linha | Direção | 0–3 | 4–7 | 8–11 | 12–15 | 16–19 |
|---|---|---|---|---|---|---|
| 0 | baixo (frente) | parado | rodando | interagindo | confuso | danificado |
| 1 | cima (costas) | parado | rodando | interagindo | confuso | danificado |
| 2 | lado (direita) | parado | rodando | interagindo | confuso | danificado |

- **confuso**: olhos desencontrados, cabeça inclinada e um braço coçando a cabeça (resposta a `robo.andar()` sem distância).
- **danificado**: cabo partido entre o processador e as rodas soltando faíscas, tela falhando e braço caído (o defeito da lição).
- O terminal do ombro aparece em todos os quadros: à esquerda da tela de frente (é o ombro direito do Byte) e à direita de costas.

O quadro tem o tamanho do corpo de colisão do motor (círculo de raio 11 no centro). As animações são definidas em
`../../animacoes/byteAnimacoes.js`.
