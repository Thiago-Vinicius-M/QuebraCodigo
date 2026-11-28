# Concept art: "O Computador Não Adivinha Nada"

Pranchas 1920×1080 dos três atos, montadas com os assets reais do motor (tiles e objetos da oficina, Byte e
protagonista) e com a direção de luz pretendida para o jogo: ambiente escuro, luzes ciano, bloom, faíscas e poeira.
A interface desenhada por cima (terminal do ombro, diálogos, anotações) é proposta, não implementação.

| Arquivo | Ato | O que mostra |
|---|---|---|
| `ato1.png` | Comandos e parâmetros | Sala pequena da estação de recarga. `robo.andar()` falha, `robo.andar(4)` mostra os 4 blocos que a roda vai percorrer. |
| `ato2.png` | Abstração e sequência | Oficina inteira com a câmera afastada, no meio da execução de `robo.irPara(maquinaDeReparos)`: o terminal fica na lateral, a linha atual acende e liga ao bloco onde o Byte está, os blocos percorridos ficam acesos. Cientistas de jaleco e robôs de serviço dão vida ao cenário (figurantes feitos por troca de paleta, só para a prancha). O código é derivado da rota real, calculada por A* nos blocos do mapa. |
| `ato3.png` | Precisão e ambiguidade | Baia de reparos. O braço entende "chave" como a chave da porta; a sequência de reparo exige ordem e precisão. |

O ato 2 propõe duas barreiras de caixas e bancadas no centro da oficina (hoje o centro do `oficina.tmj` é aberto e a
rota sairia quase reta). A estação de recarga fica fora do ato 2.

Regerar (da raiz do repositório, com Pillow e NumPy):

```
python docs/motor-licoes/conceito/gerar_conceitos.py
```
