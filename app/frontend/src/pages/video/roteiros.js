// Roteiros dos vídeos animados dos cursos (página /video.html?v=<id>).
// O id é o mesmo da seção do curso em static/courses/conteudo/<curso>.js, assim o painel e o seed
// (PainelCursosService.VIDEOS_PADRAO) ligam cada vídeo à sua seção.
//
// Cada cena:
//   narracao  texto da legenda (o que o "professor" fala)
//   codigo    código completo mostrado no editor nessa cena (linhas novas entram animadas)
//   destaque  números das linhas (1 = primeira) que brilham
//   saida     opcional: texto do terminal
//   visual    opcional: desenho do conceito
//     { tipo: "caixas", itens: [{ nome, valor, tipo? }] }           variáveis como caixas com etiqueta
//     { tipo: "decisao", condicao, resultado: true|false, sim, nao } losango do if com o caminho escolhido
//     { tipo: "laco", variavel, valores: [...], atual }               contador do laço passando pelos valores
//     { tipo: "erro", mensagem }                                      erro apontado antes de rodar (TS)
//     { tipo: "funcao", nome, entradas: [...], saida }                máquina: entra valor, sai resultado
//     { tipo: "lista", nome, itens: [...], destaque? }                lista/array/vetor com os índices [0], [1]...
//     { tipo: "pagina", html }                                        navegador mostrando o HTML já renderizado
//   duracao   opcional, em ms (padrão 6000)

import PYTHON from "./roteiros/python.js";
import JAVA from "./roteiros/java.js";
import JAVASCRIPT from "./roteiros/javascript.js";
import TYPESCRIPT from "./roteiros/typescript.js";
import HTML from "./roteiros/html.js";
import CPP from "./roteiros/cpp.js";

export const ROTEIROS = {
  // ===================== PYTHON =====================
  "py-variaveis": {
    curso: "Python", titulo: "Variáveis: a caixa com etiqueta", cor: "#3776ab",
    cenas: [
      { narracao: "Uma variável é uma caixa com etiqueta: o nome fica na etiqueta e o valor fica dentro.",
        codigo: 'nome = "Lia"', destaque: [1],
        visual: { tipo: "caixas", itens: [{ nome: "nome", valor: '"Lia"', tipo: "str" }] } },
      { narracao: "O sinal = não é \"igual\": leia como \"recebe\". idade recebe 14.",
        codigo: 'nome = "Lia"\nidade = 14', destaque: [2],
        visual: { tipo: "caixas", itens: [{ nome: "nome", valor: '"Lia"', tipo: "str" }, { nome: "idade", valor: "14", tipo: "int" }] } },
      { narracao: "Para ver o que está na caixa, use print com o nome da variável, sem aspas.",
        codigo: 'nome = "Lia"\nidade = 14\nprint(nome, idade)', destaque: [3], saida: "Lia 14",
        visual: { tipo: "caixas", itens: [{ nome: "nome", valor: '"Lia"', tipo: "str" }, { nome: "idade", valor: "14", tipo: "int" }] } },
      { narracao: "O valor pode mudar. Primeiro o Python calcula a direita (14 + 1), depois guarda na caixa.",
        codigo: 'nome = "Lia"\nidade = 14\nidade = idade + 1\nprint(nome, idade)', destaque: [3], saida: "Lia 15",
        visual: { tipo: "caixas", itens: [{ nome: "nome", valor: '"Lia"', tipo: "str" }, { nome: "idade", valor: "15", tipo: "int" }] } },
      { narracao: "Resumo: nome à esquerda, valor à direita, e o valor antigo é substituído.",
        codigo: 'nome = "Lia"\nidade = 14\nidade = idade + 1\nprint(nome, idade)', destaque: [1, 2, 3], saida: "Lia 15", duracao: 5000 },
    ],
  },
  "py-condicoes": {
    curso: "Python", titulo: "Decisões com if, elif e else", cor: "#3776ab",
    cenas: [
      { narracao: "O if faz uma pergunta. Se a resposta for True, o bloco de dentro roda.",
        codigo: 'nota = 8\nif nota >= 7:\n    print("Aprovado!")', destaque: [2],
        visual: { tipo: "decisao", condicao: "nota >= 7", resultado: true, sim: "Aprovado!", nao: "pula o bloco" } },
      { narracao: "Repare nos dois pontos no fim do if e nos 4 espaços: é isso que marca o bloco.",
        codigo: 'nota = 8\nif nota >= 7:\n    print("Aprovado!")', destaque: [3], saida: "Aprovado!" },
      { narracao: "O else é o \"senão\": roda quando a pergunta do if dá False.",
        codigo: 'nota = 5\nif nota >= 7:\n    print("Aprovado!")\nelse:\n    print("Recuperação")', destaque: [4, 5], saida: "Recuperação",
        visual: { tipo: "decisao", condicao: "nota >= 7", resultado: false, sim: "Aprovado!", nao: "Recuperação" } },
      { narracao: "Com elif você testa outra condição. O Python para na primeira que for True.",
        codigo: 'nota = 5\nif nota >= 7:\n    print("Aprovado!")\nelif nota >= 4:\n    print("Recuperação")\nelse:\n    print("Reprovado")', destaque: [4, 5], saida: "Recuperação" },
      { narracao: "Resumo: if pergunta, elif pergunta de novo, else pega todo o resto.",
        codigo: 'nota = 5\nif nota >= 7:\n    print("Aprovado!")\nelif nota >= 4:\n    print("Recuperação")\nelse:\n    print("Reprovado")', destaque: [2, 4, 6], saida: "Recuperação", duracao: 5000 },
    ],
  },
  "py-for": {
    curso: "Python", titulo: "Repetição com for e range()", cor: "#3776ab",
    cenas: [
      { narracao: "Para repetir algo, em vez de copiar a mesma linha várias vezes, use o for.",
        codigo: 'print("Oi")\nprint("Oi")\nprint("Oi")', destaque: [1, 2, 3], saida: "Oi\nOi\nOi" },
      { narracao: "range(3) gera os números 0, 1 e 2. A cada volta, i recebe o próximo.",
        codigo: 'for i in range(3):\n    print("Volta", i)', destaque: [1],
        visual: { tipo: "laco", variavel: "i", valores: [0, 1, 2], atual: 0 } },
      { narracao: "Volta 1: i vale 0. O bloco indentado roda com esse valor.",
        codigo: 'for i in range(3):\n    print("Volta", i)', destaque: [2], saida: "Volta 0",
        visual: { tipo: "laco", variavel: "i", valores: [0, 1, 2], atual: 0 }, duracao: 4000 },
      { narracao: "Depois i vale 1, depois 2. Quando os números acabam, o laço termina.",
        codigo: 'for i in range(3):\n    print("Volta", i)', destaque: [2], saida: "Volta 0\nVolta 1\nVolta 2",
        visual: { tipo: "laco", variavel: "i", valores: [0, 1, 2], atual: 2 } },
      { narracao: "range(1, 4) começa no 1 e para antes do 4. O último número nunca entra!",
        codigo: 'for n in range(1, 4):\n    print(n * 10)', destaque: [1], saida: "10\n20\n30",
        visual: { tipo: "laco", variavel: "n", valores: [1, 2, 3], atual: 2 } },
    ],
  },

  // ===================== JAVA =====================
  "java-variaveis": {
    curso: "Java", titulo: "Variáveis e tipos em Java", cor: "#e76f00",
    cenas: [
      { narracao: "Em Java, toda variável tem um tipo declarado antes do nome. A caixa só aceita aquele tipo.",
        codigo: "int idade = 14;", destaque: [1],
        visual: { tipo: "caixas", itens: [{ nome: "idade", valor: "14", tipo: "int" }] } },
      { narracao: "double guarda números com vírgula (use ponto!), String guarda textos entre aspas duplas.",
        codigo: 'int idade = 14;\ndouble altura = 1.62;\nString nome = "Lia";', destaque: [2, 3],
        visual: { tipo: "caixas", itens: [{ nome: "idade", valor: "14", tipo: "int" }, { nome: "altura", valor: "1.62", tipo: "double" }, { nome: "nome", valor: '"Lia"', tipo: "String" }] } },
      { narracao: "boolean só guarda true ou false. E toda instrução termina com ponto e vírgula.",
        codigo: 'int idade = 14;\ndouble altura = 1.62;\nString nome = "Lia";\nboolean estuda = true;', destaque: [4],
        visual: { tipo: "caixas", itens: [{ nome: "idade", valor: "14", tipo: "int" }, { nome: "nome", valor: '"Lia"', tipo: "String" }, { nome: "estuda", valor: "true", tipo: "boolean" }] } },
      { narracao: "Colocar um texto numa caixa int dá erro antes mesmo de rodar: o tipo protege você.",
        codigo: 'int idade = "catorze";', destaque: [1],
        visual: { tipo: "erro", mensagem: "incompatible types: String cannot be converted to int" } },
      { narracao: "Para mostrar, use System.out.println. O + junta texto com o valor da variável.",
        codigo: 'String nome = "Lia";\nint idade = 14;\nSystem.out.println(nome + " tem " + idade);', destaque: [3], saida: "Lia tem 14" },
    ],
  },
  "java-if": {
    curso: "Java", titulo: "Decisões com if e else", cor: "#e76f00",
    cenas: [
      { narracao: "Em Java, a condição do if vai entre parênteses e o bloco vai entre chaves.",
        codigo: 'int idade = 16;\nif (idade >= 16) {\n    System.out.println("Pode votar");\n}', destaque: [2],
        visual: { tipo: "decisao", condicao: "idade >= 16", resultado: true, sim: "Pode votar", nao: "pula o bloco" } },
      { narracao: "A condição deu true, então o código entre as chaves é executado.",
        codigo: 'int idade = 16;\nif (idade >= 16) {\n    System.out.println("Pode votar");\n}', destaque: [3], saida: "Pode votar" },
      { narracao: "Com else, há um caminho para quando a condição é false.",
        codigo: 'int idade = 12;\nif (idade >= 16) {\n    System.out.println("Pode votar");\n} else {\n    System.out.println("Ainda não");\n}', destaque: [4, 5], saida: "Ainda não",
        visual: { tipo: "decisao", condicao: "idade >= 16", resultado: false, sim: "Pode votar", nao: "Ainda não" } },
      { narracao: "Cuidado: == compara números, mas para textos (String) use .equals().",
        codigo: 'String senha = "abc";\nif (senha.equals("abc")) {\n    System.out.println("Entrou!");\n}', destaque: [2], saida: "Entrou!" },
      { narracao: "Resumo: if (condição) { ... } else { ... }. Parênteses na pergunta, chaves nos blocos.",
        codigo: 'int idade = 12;\nif (idade >= 16) {\n    System.out.println("Pode votar");\n} else {\n    System.out.println("Ainda não");\n}', destaque: [2, 4], saida: "Ainda não", duracao: 5000 },
    ],
  },
  "java-lacos": {
    curso: "Java", titulo: "Repetição com for e while", cor: "#e76f00",
    cenas: [
      { narracao: "O for do Java tem três partes: onde começa, até quando vai e como anda.",
        codigo: "for (int i = 1; i <= 3; i++) {\n    System.out.println(i);\n}", destaque: [1],
        visual: { tipo: "laco", variavel: "i", valores: [1, 2, 3], atual: 0 } },
      { narracao: "int i = 1 começa; i <= 3 é a pergunta de cada volta; i++ soma 1 ao fim da volta.",
        codigo: "for (int i = 1; i <= 3; i++) {\n    System.out.println(i);\n}", destaque: [2], saida: "1\n2",
        visual: { tipo: "laco", variavel: "i", valores: [1, 2, 3], atual: 1 } },
      { narracao: "Quando i chega a 4, a pergunta dá false e o laço para.",
        codigo: "for (int i = 1; i <= 3; i++) {\n    System.out.println(i);\n}", destaque: [1], saida: "1\n2\n3",
        visual: { tipo: "laco", variavel: "i", valores: [1, 2, 3], atual: 2 } },
      { narracao: "O while repete enquanto a condição for true. Use quando não sabe quantas voltas serão.",
        codigo: "int vidas = 3;\nwhile (vidas > 0) {\n    System.out.println(\"Vidas: \" + vidas);\n    vidas--;\n}", destaque: [2], saida: "Vidas: 3\nVidas: 2\nVidas: 1",
        visual: { tipo: "laco", variavel: "vidas", valores: [3, 2, 1], atual: 2 } },
      { narracao: "Atenção: sem o vidas-- a condição nunca vira false e o laço roda para sempre!",
        codigo: "int vidas = 3;\nwhile (vidas > 0) {\n    System.out.println(\"Vidas: \" + vidas);\n    vidas--;\n}", destaque: [4] },
    ],
  },

  // ===================== JAVASCRIPT =====================
  "js-variaveis": {
    curso: "JavaScript", titulo: "let e const", cor: "#d4b400",
    cenas: [
      { narracao: "Em JavaScript, crie variáveis com let ou const. let é uma caixa que pode trocar de valor.",
        codigo: "let pontos = 10;", destaque: [1],
        visual: { tipo: "caixas", itens: [{ nome: "pontos", valor: "10", tipo: "let" }] } },
      { narracao: "Com let, dá para atribuir de novo: a caixa recebe o novo valor.",
        codigo: "let pontos = 10;\npontos = pontos + 5;\nconsole.log(pontos);", destaque: [2, 3], saida: "15",
        visual: { tipo: "caixas", itens: [{ nome: "pontos", valor: "15", tipo: "let" }] } },
      { narracao: "const é uma caixa lacrada: o valor é definido uma vez e não pode ser trocado.",
        codigo: 'let pontos = 15;\nconst nome = "Lia";', destaque: [2],
        visual: { tipo: "caixas", itens: [{ nome: "pontos", valor: "15", tipo: "let" }, { nome: "nome", valor: '"Lia"', tipo: "const" }] } },
      { narracao: "Tentar trocar uma const gera erro. Isso evita mudar sem querer algo que deveria ficar fixo.",
        codigo: 'const nome = "Lia";\nnome = "Bia";', destaque: [2],
        visual: { tipo: "erro", mensagem: "TypeError: Assignment to constant variable." } },
      { narracao: "Regra prática: comece com const. Só use let quando o valor precisar mudar.",
        codigo: 'const nome = "Lia";\nlet pontos = 10;\npontos += 5;\nconsole.log(nome, pontos);', destaque: [1, 2], saida: "Lia 15", duracao: 5000 },
    ],
  },
  "js-if": {
    curso: "JavaScript", titulo: "Decisões com if e else", cor: "#d4b400",
    cenas: [
      { narracao: "O if testa uma condição entre parênteses. Se for true, roda o bloco entre chaves.",
        codigo: 'const temperatura = 30;\nif (temperatura > 25) {\n  console.log("Calor!");\n}', destaque: [2],
        visual: { tipo: "decisao", condicao: "temperatura > 25", resultado: true, sim: "Calor!", nao: "pula o bloco" } },
      { narracao: "30 é maior que 25, então a mensagem aparece no console.",
        codigo: 'const temperatura = 30;\nif (temperatura > 25) {\n  console.log("Calor!");\n}', destaque: [3], saida: "Calor!" },
      { narracao: "else if testa outra condição; else pega o que sobrou.",
        codigo: 'const temperatura = 18;\nif (temperatura > 25) {\n  console.log("Calor!");\n} else if (temperatura > 15) {\n  console.log("Agradável");\n} else {\n  console.log("Frio");\n}', destaque: [4, 5], saida: "Agradável",
        visual: { tipo: "decisao", condicao: "temperatura > 25", resultado: false, sim: "Calor!", nao: "testa o próximo" } },
      { narracao: "Para comparar igualdade use === (três iguais): ele confere valor e tipo.",
        codigo: 'console.log(5 === 5);\nconsole.log(5 === "5");', destaque: [1, 2], saida: "true\nfalse" },
      { narracao: "Resumo: if (condição) { } else if (outra) { } else { }.",
        codigo: 'const temperatura = 18;\nif (temperatura > 25) {\n  console.log("Calor!");\n} else if (temperatura > 15) {\n  console.log("Agradável");\n} else {\n  console.log("Frio");\n}', destaque: [2, 4, 6], saida: "Agradável", duracao: 5000 },
    ],
  },
  "js-lacos": {
    curso: "JavaScript", titulo: "Repetição com for e while", cor: "#d4b400",
    cenas: [
      { narracao: "O for repete um bloco. Começo, condição e passo ficam juntos nos parênteses.",
        codigo: "for (let i = 0; i < 3; i++) {\n  console.log(\"Volta \" + i);\n}", destaque: [1],
        visual: { tipo: "laco", variavel: "i", valores: [0, 1, 2], atual: 0 } },
      { narracao: "i começa em 0. Enquanto i < 3, o bloco roda e depois i++ soma 1.",
        codigo: "for (let i = 0; i < 3; i++) {\n  console.log(\"Volta \" + i);\n}", destaque: [2], saida: "Volta 0\nVolta 1",
        visual: { tipo: "laco", variavel: "i", valores: [0, 1, 2], atual: 1 } },
      { narracao: "Quando i vira 3, a condição é false e o laço termina.",
        codigo: "for (let i = 0; i < 3; i++) {\n  console.log(\"Volta \" + i);\n}", destaque: [1], saida: "Volta 0\nVolta 1\nVolta 2",
        visual: { tipo: "laco", variavel: "i", valores: [0, 1, 2], atual: 2 } },
      { narracao: "Para percorrer uma lista, for...of entrega cada item, um por volta.",
        codigo: 'const frutas = ["maçã", "uva", "pera"];\nfor (const fruta of frutas) {\n  console.log(fruta);\n}', destaque: [2], saida: "maçã\nuva\npera",
        visual: { tipo: "laco", variavel: "fruta", valores: ['"maçã"', '"uva"', '"pera"'], atual: 2 } },
      { narracao: "while repete enquanto a condição for true. Não esqueça de mudar a variável dentro!",
        codigo: "let n = 3;\nwhile (n > 0) {\n  console.log(n);\n  n--;\n}", destaque: [2, 4], saida: "3\n2\n1" },
    ],
  },

  // ===================== TYPESCRIPT =====================
  "ts-tipos": {
    curso: "TypeScript", titulo: "Tipos básicos e inferência", cor: "#3178c6",
    cenas: [
      { narracao: "TypeScript é JavaScript com tipos. Depois do nome, :tipo diz o que a variável aceita.",
        codigo: "let idade: number = 14;", destaque: [1],
        visual: { tipo: "caixas", itens: [{ nome: "idade", valor: "14", tipo: "number" }] } },
      { narracao: "Os básicos: number para números, string para textos e boolean para true ou false.",
        codigo: 'let idade: number = 14;\nlet nome: string = "Lia";\nlet ativo: boolean = true;', destaque: [2, 3],
        visual: { tipo: "caixas", itens: [{ nome: "idade", valor: "14", tipo: "number" }, { nome: "nome", valor: '"Lia"', tipo: "string" }, { nome: "ativo", valor: "true", tipo: "boolean" }] } },
      { narracao: "Se você colocar o tipo errado, o TypeScript avisa antes de rodar. O erro aparece no editor!",
        codigo: 'let idade: number = 14;\nidade = "quinze";', destaque: [2],
        visual: { tipo: "erro", mensagem: "Type 'string' is not assignable to type 'number'." } },
      { narracao: "Inferência: se você já dá um valor, o TypeScript descobre o tipo sozinho.",
        codigo: 'let cidade = "Recife";   // string\nlet nivel = 3;           // number', destaque: [1, 2],
        visual: { tipo: "caixas", itens: [{ nome: "cidade", valor: '"Recife"', tipo: "string" }, { nome: "nivel", valor: "3", tipo: "number" }] } },
      { narracao: "Resumo: escreva o tipo quando ajudar a ler; no resto, deixe a inferência trabalhar.",
        codigo: 'let nome: string = "Lia";\nlet nivel = 3;\nconsole.log(nome, nivel);', destaque: [1, 2], saida: "Lia 3", duracao: 5000 },
    ],
  },
  "ts-funcoes": {
    curso: "TypeScript", titulo: "Funções tipadas", cor: "#3178c6",
    cenas: [
      { narracao: "Uma função é uma máquina: entra um valor, sai um resultado.",
        codigo: "function dobro(n) {\n  return n * 2;\n}", destaque: [1],
        visual: { tipo: "funcao", nome: "dobro", entradas: ["4"], saida: "8" } },
      { narracao: "No TypeScript, cada parâmetro recebe um tipo. Aqui, n precisa ser number.",
        codigo: "function dobro(n: number) {\n  return n * 2;\n}", destaque: [1] },
      { narracao: "Depois dos parênteses vem o tipo do retorno: esta função devolve um number.",
        codigo: "function dobro(n: number): number {\n  return n * 2;\n}\nconsole.log(dobro(4));", destaque: [1, 4], saida: "8",
        visual: { tipo: "funcao", nome: "dobro", entradas: ["4"], saida: "8" } },
      { narracao: "Chamar com o tipo errado é barrado antes de rodar.",
        codigo: 'function dobro(n: number): number {\n  return n * 2;\n}\ndobro("4");', destaque: [4],
        visual: { tipo: "erro", mensagem: "Argument of type 'string' is not assignable to parameter of type 'number'." } },
      { narracao: "Com vários parâmetros, cada um tem seu tipo. A arrow function segue a mesma regra.",
        codigo: "const somar = (a: number, b: number): number => a + b;\nconsole.log(somar(2, 3));", destaque: [1], saida: "5",
        visual: { tipo: "funcao", nome: "somar", entradas: ["2", "3"], saida: "5" } },
    ],
  },
  "ts-objetos": {
    curso: "TypeScript", titulo: "Interfaces e objetos", cor: "#3178c6",
    cenas: [
      { narracao: "Uma interface é o molde de um objeto: diz quais campos ele tem e de que tipo.",
        codigo: "interface Aluno {\n  nome: string;\n  idade: number;\n}", destaque: [1, 2, 3] },
      { narracao: "Um objeto do tipo Aluno precisa ter exatamente esses campos.",
        codigo: 'interface Aluno {\n  nome: string;\n  idade: number;\n}\n\nconst lia: Aluno = { nome: "Lia", idade: 14 };', destaque: [6],
        visual: { tipo: "caixas", itens: [{ nome: "lia.nome", valor: '"Lia"', tipo: "string" }, { nome: "lia.idade", valor: "14", tipo: "number" }] } },
      { narracao: "Esqueceu um campo? O TypeScript aponta na hora.",
        codigo: 'interface Aluno {\n  nome: string;\n  idade: number;\n}\n\nconst bia: Aluno = { nome: "Bia" };', destaque: [6],
        visual: { tipo: "erro", mensagem: "Property 'idade' is missing in type '{ nome: string; }'." } },
      { narracao: "O ponto de interrogação torna um campo opcional.",
        codigo: 'interface Aluno {\n  nome: string;\n  idade: number;\n  apelido?: string;\n}\n\nconst lia: Aluno = { nome: "Lia", idade: 14 };', destaque: [4] },
      { narracao: "Com o molde, o editor sabe os campos: acessar lia.nome é seguro.",
        codigo: 'interface Aluno {\n  nome: string;\n  idade: number;\n}\n\nconst lia: Aluno = { nome: "Lia", idade: 14 };\nconsole.log(lia.nome + " tem " + lia.idade);', destaque: [7], saida: "Lia tem 14" },
    ],
  },
};

// Demais seções, um arquivo por curso (mesmo formato acima)
Object.assign(ROTEIROS, PYTHON, JAVA, JAVASCRIPT, TYPESCRIPT, HTML, CPP);

export const DURACAO_PADRAO = 6000;

/** Lista para o painel do admin: id, curso e título de cada vídeo animado. */
export const LISTA_ROTEIROS = Object.entries(ROTEIROS).map(([id, r]) => ({ id, curso: r.curso, titulo: r.titulo }));
