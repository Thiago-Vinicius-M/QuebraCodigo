# Pacote de assets: oficina

Cenário top-down da oficina de robótica onde o Byte se move. Arte original do Quebra-Código, gerada por código
(`fonte/gerar-oficina.mjs`) seguindo as referências de `../ref/`. Nenhum pixel de terceiros.

## Estrutura

Organização inspirada no pacote Kenney Sci-Fi RTS (PNG individuais por categoria, tilesheet em grade sem margem,
spritesheet com XML no formato Starling, arquivo de informações do tilesheet).

| Pasta | Conteúdo | Uso |
|---|---|---|
| `png/piso/`, `png/parede/` | Tiles individuais 32×32, opacos | Produção e conferência |
| `png/estrutura/`, `png/equipamento/`, `png/decoracao/`, `png/iluminacao/` | Objetos individuais com transparência, tela múltipla de 32 | Tiled (tileset de coleção) |
| `png/oficina_objetos.tsx` | Tileset do Tiled do tipo "coleção de imagens" com os objetos | Tiled |
| `tilesheet/oficina_tilesheet.png` | Os 38 tiles em grade 8×7 de 32 px, margem 0, espaçamento 0 | **Jogo** (Phaser) e Tiled |
| `tilesheet/oficina_tilesheet.tsx` | Tileset do Tiled com as propriedades `nome` e `colide` | Tiled |
| `tilesheet/oficina_tilesheet_info.txt` | Tabela id → nome do tile | Consulta |
| `spritesheet/oficina_spritesheet.png` + `.xml` | Os 30 objetos empacotados (Starling/TextureAtlas) | **Jogo** (`this.load.atlasXML`) |
| `fonte/` | Gerador, primitivas de desenho e codificador PNG (só Node, sem dependências) | Produção |

Para regenerar: `node app/frontend/src/motor/assets/oficina/fonte/gerar-oficina.mjs`. O gerador escreve apenas
em `png/`, `tilesheet/` e `spritesheet/` deste pacote.

## Convenções

- Nomes: `oficina<Categoria>_<nome>.png` (ex.: `oficinaEquipamento_mesaTerminal.png`). Mesmo esquema de prefixo e
  categoria da Kenney (`scifiEnvironment_01.png`), com nome descritivo no lugar do número.
- Variantes de estado no sufixo: `_desligado` / `_desligada`.
- Tiles 32×32. Objetos não são forçados a 32×32: ocupam vários tiles (bancada 5×3, gerador 5×5).
- Objetos guardam tela fixa, sem recorte (como os PNG da Kenney): a sombra fica dentro da tela, à direita e embaixo.
- Perspectiva top-down com face frontal em 3/4: tampo claro com brilho na aresta superior, face frontal mais
  escura, contorno `#081028`, sombra projetada para baixo e para a direita (luz de cima).

## Tiled

1. Mapa ortogonal, tiles de 32×32.
2. Adicionar `tilesheet/oficina_tilesheet.tsx` para as camadas de tiles (chão e paredes).
3. Adicionar `png/oficina_objetos.tsx` para posicionar objetos em camadas de objetos (Inserir Tile, tecla T).
4. Antes de exportar para o Phaser, **embutir os dois tilesets** no mapa (botão "Embed Tileset"); o Phaser não lê
   `.tsx` externo. Exportar como JSON.
5. Montagem da parede norte: `paredeTopo` → `bordaNorte` → `fachadaSup` → `fachadaInf`. Laterais: `paredeTopo` + `bordaOeste` /
   `bordaLeste`. Sul: `bordaSul` + `paredeTopo`. Cantos internos: `cantoNO`, `cantoNE`, `cantoSO`, `cantoSE`.
6. Piso em placas de qualquer tamanho: `placaCanto` no canto superior esquerdo, `placaTopo` na primeira linha,
   `placaEsquerda` na primeira coluna, `placaInterna` (ou `marcas`/`painel`) no resto.

## Phaser 3.90

```js
this.load.image("oficina-tiles", tilesheetUrl);
this.load.atlasXML("oficina-objetos", spritesheetPngUrl, spritesheetXmlUrl);
this.load.tilemapTiledJSON("oficina", mapaUrl);
// create()
const mapa = this.make.tilemap({ key: "oficina" });
const chao = mapa.createLayer("chao", mapa.addTilesetImage("oficina_tilesheet", "oficina-tiles"));
chao.setCollisionByProperty({ colide: true });
```

Os objetos da camada do Tiled viram sprites com `mapa.createFromObjects("objetos", { gid, key: "oficina-objetos", frame: "<arquivo>.png" })`;
o nome do frame no atlas é o nome do PNG individual.

## Licença

Ver `LICENCA.txt`.
