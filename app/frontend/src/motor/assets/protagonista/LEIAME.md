# Protagonista: Lito

Lito, a pessoa que esbarra no Byte: adolescente de moletom roxo com estampa `{ }`, cordões e fone ciano no pescoço, cabelo
cacheado e tênis de sola ciano. Arte original do Quebra-Código, gerada por `fonte/gerar-protagonista.mjs` com as
primitivas e a paleta da oficina (`../oficina/fonte/desenho.mjs`).

## Direção de arte

- Mesma vista 3/4 e contorno `#081028` da oficina e do Byte; contorno de 1 px gerado automaticamente em volta da figura.
- Roxo no moletom para separar do Byte (claro/ciano) e do piso (azul); ciano só em detalhes (fone, cordões, sola).
- Mais alto que o Byte (cerca de 1,4 bloco), mas os pés ficam dentro de um bloco: o corpo de colisão é só a área dos pés.

## Spritesheet

`spritesheet/protagonista_spritesheet.png`: 512×144, quadros de 32×48, margem e espaçamento 0. Tabela em
`spritesheet/protagonista_spritesheet_info.txt`.

| Linha | Direção | 0–3 | 4–7 | 8–11 | 12–15 |
|---|---|---|---|---|---|
| 0 | baixo (frente) | parado | andando | interagindo (digitando) | surpreso |
| 1 | cima (costas) | parado | andando | interagindo | surpreso |
| 2 | lado (direita) | parado | andando | interagindo | surpreso |

Esquerda = quadros de "lado" espelhados. Animações em `../../animacoes/protagonistaAnimacoes.js`; entidade em
`../../entidades/Protagonista.js`.
