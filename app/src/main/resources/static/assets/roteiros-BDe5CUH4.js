const i={"py-intro":{curso:"Python",titulo:"Como o Python lê o seu código",cor:"#3776ab",cenas:[{narracao:"Um programa é uma lista de instruções. Esta manda o Python mostrar um texto na tela.",codigo:'print("Olá!")',destaque:[1],saida:"Olá!"},{narracao:"O interpretador lê de cima para baixo, uma linha de cada vez, e executa cada uma na hora.",codigo:`print("Um")
print("Dois")
print("Três")`,destaque:[1,2,3],saida:`Um
Dois
Três`},{narracao:'E se a linha 2 tiver um erro? A linha 1 já rodou, então o "Um" aparece.',codigo:`print("Um")
prnt("Dois")
print("Três")`,destaque:[1],saida:"Um"},{narracao:"Na linha 2 o programa para e mostra o erro. A linha 3 nem chega a rodar.",codigo:`print("Um")
prnt("Dois")
print("Três")`,destaque:[2],saida:"Um",visual:{tipo:"erro",mensagem:"NameError: name 'prnt' is not defined. Did you mean: 'print'?"}},{narracao:"A mensagem diz a linha e o problema. Corrigiu, rodou tudo de novo, de cima para baixo.",codigo:`print("Um")
print("Dois")
print("Três")`,destaque:[2],saida:`Um
Dois
Três`,duracao:5e3}]},"py-print":{curso:"Python",titulo:"print(): aspas mudam tudo",cor:"#3776ab",cenas:[{narracao:"print mostra na tela o que está dentro dos parênteses. Texto vai entre aspas.",codigo:'print("Bom dia!")',destaque:[1],saida:"Bom dia!",visual:{tipo:"funcao",nome:"print",entradas:['"Bom dia!"'],saida:"Bom dia!"}},{narracao:"Sem aspas, o Python acha que Bom e dia são nomes de coisas, e não entende.",codigo:"print(Bom dia)",destaque:[1],visual:{tipo:"erro",mensagem:"SyntaxError: invalid syntax. Perhaps you forgot a comma?"}},{narracao:"Número sem aspas é número de verdade: o Python faz a conta antes de mostrar.",codigo:"print(2 + 3)",destaque:[1],saida:"5",visual:{tipo:"caixas",itens:[{nome:"2 + 3",valor:"5",tipo:"int"}]}},{narracao:'Com aspas, "2 + 3" é só um texto, mostrado exatamente como foi escrito.',codigo:`print(2 + 3)
print("2 + 3")`,destaque:[2],saida:`5
2 + 3`,visual:{tipo:"caixas",itens:[{nome:"2 + 3",valor:"5",tipo:"int"},{nome:'"2 + 3"',valor:'"2 + 3"',tipo:"str"}]}},{narracao:"Vírgulas separam vários valores. O print junta todos com um espaço entre eles.",codigo:'print("Tenho", 15, "anos")',destaque:[1],saida:"Tenho 15 anos",visual:{tipo:"funcao",nome:"print",entradas:['"Tenho"',"15",'"anos"'],saida:"Tenho 15 anos"}}]},"py-sintaxe":{curso:"Python",titulo:"Indentação: os espaços que mandam",cor:"#3776ab",cenas:[{narracao:"As linhas com 4 espaços depois dos dois pontos formam o bloco do if.",codigo:`if 5 > 2:
    print("Dentro")
print("Fim")`,destaque:[2],saida:`Dentro
Fim`,visual:{tipo:"decisao",condicao:"5 > 2",resultado:!0,sim:"roda o bloco",nao:"pula o bloco"}},{narracao:'Se a condição for False, o bloco é pulado. Mas "Fim" está fora dele, então roda.',codigo:`if 2 > 5:
    print("Dentro")
print("Fim")`,destaque:[3],saida:"Fim",visual:{tipo:"decisao",condicao:"2 > 5",resultado:!1,sim:"roda o bloco",nao:"pula o bloco"}},{narracao:"Sem os espaços, o if fica sem bloco e o Python nem começa a rodar.",codigo:`if 5 > 2:
print("Dentro")
print("Fim")`,destaque:[2],visual:{tipo:"erro",mensagem:"IndentationError: expected an indented block after 'if' statement on line 1"}},{narracao:"Já o # cria um comentário: tudo depois dele na linha é ignorado pelo Python.",codigo:`# Cumprimenta o usuário
print("Oi!")  # comentário
# print("Não roda")`,destaque:[1,3],saida:"Oi!"},{narracao:"Resumo: 4 espaços dizem o que é do bloco, e o # deixa recados para pessoas.",codigo:`# Testa um número
if 5 > 2:
    print("Dentro")
print("Fim")`,destaque:[1,3],saida:`Dentro
Fim`,duracao:5e3}]},"py-tipos":{curso:"Python",titulo:'10 ou "10"? Tipos de dados',cor:"#3776ab",cenas:[{narracao:"Estes dois valores parecem iguais, mas um é número (int) e o outro é texto (str).",codigo:`a = 10
b = "10"`,destaque:[1,2],visual:{tipo:"caixas",itens:[{nome:"a",valor:"10",tipo:"int"},{nome:"b",valor:'"10"',tipo:"str"}]}},{narracao:"A função type() conta o tipo de cada um. As aspas fazem toda a diferença.",codigo:`a = 10
b = "10"
print(type(a))
print(type(b))`,destaque:[3,4],saida:`<class 'int'>
<class 'str'>`,visual:{tipo:"caixas",itens:[{nome:"a",valor:"10",tipo:"int"},{nome:"b",valor:'"10"',tipo:"str"}]}},{narracao:"Texto mais número dá erro: o Python não adivinha se é para somar ou juntar.",codigo:`a = 10
b = "10"
print(b + 5)`,destaque:[3],visual:{tipo:"erro",mensagem:'TypeError: can only concatenate str (not "int") to str'}},{narracao:'int() transforma o texto "10" no número 10. Agora a conta funciona.',codigo:`a = 10
b = "10"
c = int(b)
print(c + 5)`,destaque:[3,4],saida:"15",visual:{tipo:"funcao",nome:"int",entradas:['"10"'],saida:"10"}},{narracao:"O caminho contrário é str(): número vira texto e pode ser colado com +.",codigo:`a = 10
b = "10"
c = int(b)
print(c + 5)
print("Total: " + str(a))`,destaque:[5],saida:`15
Total: 10`,visual:{tipo:"funcao",nome:"str",entradas:["10"],saida:'"10"'}}]},"py-operadores":{curso:"Python",titulo:"Divisão, divisão inteira e resto",cor:"#3776ab",cenas:[{narracao:"A barra / é a divisão normal e sempre dá um número decimal.",codigo:"print(7 / 2)",destaque:[1],saida:"3.5"},{narracao:"Duas barras // fazem a divisão inteira: jogam fora a parte decimal.",codigo:`print(7 / 2)
print(7 // 2)`,destaque:[2],saida:`3.5
3`},{narracao:"O % dá o resto: 7 dividido por 2 dá 3 e sobra 1.",codigo:`print(7 / 2)
print(7 // 2)
print(7 % 2)`,destaque:[3],saida:`3.5
3
1`,visual:{tipo:"caixas",itens:[{nome:"7 // 2",valor:"3",tipo:"int"},{nome:"7 % 2",valor:"1",tipo:"int"}]}},{narracao:"Truque clássico: se o resto da divisão por 2 for zero, o número é par.",codigo:`n = 8
print(n % 2 == 0)`,destaque:[2],saida:"True",visual:{tipo:"decisao",condicao:"8 % 2 == 0",resultado:!0,sim:"par",nao:"ímpar"}},{narracao:"Como na matemática, * vem antes de +. Parênteses mudam a ordem.",codigo:`print(2 + 3 * 4)
print((2 + 3) * 4)`,destaque:[1,2],saida:`14
20`}]},"py-strings":{curso:"Python",titulo:"Posições numa string",cor:"#3776ab",cenas:[{narracao:"Uma string é uma fila de caracteres. Cada um tem uma posição, chamada índice.",codigo:'palavra = "Python"',destaque:[1],visual:{tipo:"lista",nome:"palavra",itens:['"P"','"y"','"t"','"h"','"o"','"n"']}},{narracao:"A contagem começa no 0! Por isso palavra[0] é a primeira letra.",codigo:`palavra = "Python"
print(palavra[0])`,destaque:[2],saida:"P",visual:{tipo:"lista",nome:"palavra",itens:['"P"','"y"','"t"','"h"','"o"','"n"'],destaque:0}},{narracao:"palavra[2] é a terceira letra: conte 0, 1, 2.",codigo:`palavra = "Python"
print(palavra[0])
print(palavra[2])`,destaque:[3],saida:`P
t`,visual:{tipo:"lista",nome:"palavra",itens:['"P"','"y"','"t"','"h"','"o"','"n"'],destaque:2}},{narracao:"Índice negativo conta do fim: [-1] é sempre a última letra.",codigo:`palavra = "Python"
print(palavra[0])
print(palavra[2])
print(palavra[-1])`,destaque:[4],saida:`P
t
n`,visual:{tipo:"lista",nome:"palavra",itens:['"P"','"y"','"t"','"h"','"o"','"n"'],destaque:5}},{narracao:"len() diz que são 6 letras, mas o último índice é 5. Pedir o [6] dá erro.",codigo:`palavra = "Python"
print(len(palavra))
print(palavra[6])`,destaque:[3],saida:"6",visual:{tipo:"erro",mensagem:"IndexError: string index out of range"}}]},"py-input":{curso:"Python",titulo:"input() sempre devolve texto",cor:"#3776ab",cenas:[{narracao:"input() mostra a pergunta e espera. Suponha que a pessoa digitou Bia e apertou Enter.",codigo:`nome = input("Seu nome? ")
print(f"Oi, {nome}!")`,destaque:[1],saida:`Seu nome? Bia
Oi, Bia!`,visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Bia"',tipo:"str"}]}},{narracao:'Agora a pessoa digita 12. Parece número, mas input() guardou o texto "12".',codigo:`idade = input("Idade: ")
print(idade + 1)`,destaque:[1],saida:"Idade: 12",visual:{tipo:"caixas",itens:[{nome:"idade",valor:'"12"',tipo:"str"}]}},{narracao:"Por isso somar 1 dá erro: é texto mais número.",codigo:`idade = input("Idade: ")
print(idade + 1)`,destaque:[2],saida:"Idade: 12",visual:{tipo:"erro",mensagem:'TypeError: can only concatenate str (not "int") to str'}},{narracao:"A solução: int() em volta do input(). Leia de dentro para fora: lê o texto, vira número.",codigo:`idade = int(input("Idade: "))
print(idade + 1)`,destaque:[1],saida:`Idade: 12
13`,visual:{tipo:"funcao",nome:"int",entradas:['"12"'],saida:"12"}},{narracao:"E se a pessoa digitar doze, por extenso? int() não consegue converter e avisa.",codigo:`idade = int(input("Idade: "))
print(idade + 1)`,destaque:[1],saida:"Idade: doze",visual:{tipo:"erro",mensagem:"ValueError: invalid literal for int() with base 10: 'doze'"}}]},"py-while":{curso:"Python",titulo:"while: repetir enquanto for verdade",cor:"#3776ab",cenas:[{narracao:"O while testa a condição antes de cada volta. contador vale 1, e 1 <= 3 é True.",codigo:`contador = 1
while contador <= 3:
    print("Volta", contador)
    contador += 1
print("Acabou")`,destaque:[2],visual:{tipo:"decisao",condicao:"1 <= 3",resultado:!0,sim:"roda o bloco",nao:"sai do laço"}},{narracao:"O bloco roda: mostra a volta e soma 1 no contador. Depois volta para o teste.",codigo:`contador = 1
while contador <= 3:
    print("Volta", contador)
    contador += 1
print("Acabou")`,destaque:[3,4],saida:"Volta 1",visual:{tipo:"laco",variavel:"contador",valores:[1,2,3,4],atual:1}},{narracao:"Assim até contador virar 4. Aí 4 <= 3 é False, o laço acaba e segue para baixo.",codigo:`contador = 1
while contador <= 3:
    print("Volta", contador)
    contador += 1
print("Acabou")`,destaque:[2,5],saida:`Volta 1
Volta 2
Volta 3
Acabou`,visual:{tipo:"decisao",condicao:"4 <= 3",resultado:!1,sim:"roda o bloco",nao:"sai do laço"}},{narracao:"Sem o contador += 1, ele fica 1 para sempre: a condição nunca falha. É um laço infinito!",codigo:`contador = 1
while contador <= 3:
    print("Volta", contador)
print("Acabou")`,destaque:[2,3],visual:{tipo:"caixas",itens:[{nome:"contador",valor:"1",tipo:"int"}]}},{narracao:"O break sai do laço na hora. Aqui ele para quando n * n passa de 20.",codigo:`n = 1
while True:
    if n * n > 20:
        break
    n += 1
print(n)`,destaque:[3,4],saida:"5",visual:{tipo:"laco",variavel:"n",valores:[1,2,3,4,5],atual:4}}]},"py-listas":{curso:"Python",titulo:"Listas: vários valores numa variável",cor:"#3776ab",cenas:[{narracao:"Uma lista guarda vários valores em ordem, entre colchetes e separados por vírgula.",codigo:'frutas = ["maçã", "banana", "uva"]',destaque:[1],visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"']}},{narracao:"Como nas strings, o índice começa em 0. frutas[1] é o segundo item.",codigo:`frutas = ["maçã", "banana", "uva"]
print(frutas[1])`,destaque:[2],saida:"banana",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"'],destaque:1}},{narracao:"Lista pode mudar: atribuir numa posição troca só aquele item.",codigo:`frutas = ["maçã", "banana", "uva"]
frutas[1] = "kiwi"
print(frutas)`,destaque:[2],saida:"['maçã', 'kiwi', 'uva']",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"kiwi"','"uva"'],destaque:1}},{narracao:"append coloca um item novo no final. Agora a lista tem 4 itens.",codigo:`frutas = ["maçã", "banana", "uva"]
frutas[1] = "kiwi"
frutas.append("manga")
print(frutas)`,destaque:[3],saida:"['maçã', 'kiwi', 'uva', 'manga']",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"kiwi"','"uva"','"manga"'],destaque:3}},{narracao:"Cuidado: pedir uma posição que não existe dá erro. O último índice aqui é 3.",codigo:`frutas = ["maçã", "banana", "uva"]
frutas[1] = "kiwi"
frutas.append("manga")
print(frutas[10])`,destaque:[4],visual:{tipo:"erro",mensagem:"IndexError: list index out of range"}}]},"py-funcoes":{curso:"Python",titulo:"Funções: print ou return?",cor:"#3776ab",cenas:[{narracao:"def cria uma função, como uma máquina: entra n, sai n * 2. Mas criar não é rodar.",codigo:`def dobro(n):
    return n * 2`,destaque:[1,2],visual:{tipo:"funcao",nome:"dobro",entradas:["n"],saida:"n * 2"}},{narracao:"Ela só roda quando é chamada. dobro(7): n vale 7 e o return devolve 14.",codigo:`def dobro(n):
    return n * 2

print(dobro(7))`,destaque:[4],saida:"14",visual:{tipo:"funcao",nome:"dobro",entradas:["7"],saida:"14"}},{narracao:"O valor devolvido pode ser guardado e usado em outras contas.",codigo:`def dobro(n):
    return n * 2

print(dobro(7))
x = dobro(5) + 1
print(x)`,destaque:[5,6],saida:`14
11`,visual:{tipo:"caixas",itens:[{nome:"x",valor:"11",tipo:"int"}]}},{narracao:"E com print no lugar de return? O 10 aparece na tela, mas nada volta para x.",codigo:`def dobro(n):
    print(n * 2)

x = dobro(5)
print(x)`,destaque:[2,4],saida:`10
None`,visual:{tipo:"caixas",itens:[{nome:"x",valor:"None",tipo:"NoneType"}]}},{narracao:"Resumo: print só mostra na tela. return entrega o resultado para quem chamou.",codigo:`def dobro(n):
    return n * 2

x = dobro(5)
print(x)`,destaque:[2],saida:"10",visual:{tipo:"funcao",nome:"dobro",entradas:["5"],saida:"10"},duracao:5e3}]}},t={"java-intro":{curso:"Java",titulo:"O programa mínimo e a JVM",cor:"#e76f00",cenas:[{narracao:"Todo código Java mora dentro de uma classe. O arquivo leva o nome dela: Main.java.",codigo:`public class Main {
}`,destaque:[1],visual:{tipo:"caixas",itens:[{nome:"arquivo",valor:"Main.java"},{nome:"classe",valor:"Main"}]}},{narracao:"Dentro da classe fica o main: o ponto de partida. A JVM sempre começa por aqui.",codigo:`public class Main {
    public static void main(String[] args) {
    }
}`,destaque:[2]},{narracao:"O seu código vai no meio da moldura. println mostra um texto e pula a linha.",codigo:`public class Main {
    public static void main(String[] args) {
        System.out.println("Olá, mundo!");
    }
}`,destaque:[3],saida:"Olá, mundo!"},{narracao:"Primeiro o javac compila Main.java em bytecode (Main.class) e confere os erros.",codigo:`public class Main {
    public static void main(String[] args) {
        System.out.println("Olá, mundo!");
    }
}`,destaque:[1,2,3,4,5],visual:{tipo:"funcao",nome:"javac",entradas:["Main.java"],saida:"Main.class"}},{narracao:"Depois a JVM roda o bytecode. Há JVM para cada sistema, então o programa roda em todos.",codigo:`public class Main {
    public static void main(String[] args) {
        System.out.println("Olá, mundo!");
    }
}`,destaque:[3],saida:"Olá, mundo!",visual:{tipo:"funcao",nome:"java (JVM)",entradas:["Main.class"],saida:'"Olá, mundo!"'}},{narracao:"Esqueceu o ponto e vírgula? O javac recusa na compilação, antes de rodar.",codigo:`public class Main {
    public static void main(String[] args) {
        System.out.println("Olá, mundo!")
    }
}`,destaque:[3],visual:{tipo:"erro",mensagem:"error: ';' expected"}}]},"java-operadores":{curso:"Java",titulo:"A pegadinha da divisão inteira",cor:"#e76f00",cenas:[{narracao:"Quando os dois lados da divisão são int, o resultado também é int.",codigo:"System.out.println(7 / 2);",destaque:[1],saida:"3",visual:{tipo:"funcao",nome:"/",entradas:["7 (int)","2 (int)"],saida:"3 (int)"}},{narracao:"A parte decimal é jogada fora, sem arredondar: 3.5 vira 3 e 0.9 vira 0.",codigo:`System.out.println(7 / 2);
System.out.println(9 / 10);`,destaque:[2],saida:`3
0`,visual:{tipo:"funcao",nome:"/",entradas:["9 (int)","10 (int)"],saida:"0 (int)"}},{narracao:"Se pelo menos um lado for double, a conta guarda os decimais.",codigo:`System.out.println(7 / 2);
System.out.println(7.0 / 2);`,destaque:[2],saida:`3
3.5`,visual:{tipo:"funcao",nome:"/",entradas:["7.0 (double)","2 (int)"],saida:"3.5 (double)"}},{narracao:"O % devolve o resto: 7 dividido por 2 dá 3 e sobra 1.",codigo:`System.out.println(7 / 2);
System.out.println(7.0 / 2);
System.out.println(7 % 2);`,destaque:[3],saida:`3
3.5
1`,visual:{tipo:"caixas",itens:[{nome:"7 / 2",valor:"3",tipo:"int"},{nome:"7 % 2",valor:"1",tipo:"int"}]}},{narracao:"Cuidado nas médias: (7 + 8) / 2 dá 7. Troque o 2 por 2.0 para ter 7.5.",codigo:`int n1 = 7, n2 = 8;
System.out.println((n1 + n2) / 2);
System.out.println((n1 + n2) / 2.0);`,destaque:[2,3],saida:`7
7.5`,visual:{tipo:"caixas",itens:[{nome:"/ 2",valor:"7",tipo:"int"},{nome:"/ 2.0",valor:"7.5",tipo:"double"}]}}]},"java-arrays":{curso:"Java",titulo:"Arrays e seus índices",cor:"#e76f00",cenas:[{narracao:"Um array guarda vários valores do mesmo tipo, em posições numeradas a partir do 0.",codigo:'String[] frutas = {"maçã", "banana", "uva"};',destaque:[1],visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"']}},{narracao:"O número entre colchetes é o índice. frutas[0] é o primeiro item.",codigo:`String[] frutas = {"maçã", "banana", "uva"};
System.out.println(frutas[0]);`,destaque:[2],saida:"maçã",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"'],destaque:0}},{narracao:"length conta os itens: 3. Por isso o último índice é length - 1, ou seja, 2.",codigo:`String[] frutas = {"maçã", "banana", "uva"};
System.out.println(frutas.length);
System.out.println(frutas[2]);`,destaque:[2,3],saida:`3
uva`,visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"'],destaque:2}},{narracao:"Pedir frutas[3] compila, mas quebra ao rodar: essa posição não existe.",codigo:`String[] frutas = {"maçã", "banana", "uva"};
System.out.println(frutas[3]);`,destaque:[2],visual:{tipo:"erro",mensagem:"ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 3"}},{narracao:"O for-each visita cada item em ordem, sem você mexer com índices.",codigo:`String[] frutas = {"maçã", "banana", "uva"};
for (String f : frutas) {
    System.out.println(f);
}`,destaque:[2],saida:`maçã
banana
uva`,visual:{tipo:"laco",variavel:"f",valores:['"maçã"','"banana"','"uva"'],atual:2}},{narracao:"new int[3] cria 3 posições valendo 0. O tamanho é fixo: nunca muda depois.",codigo:`int[] notas = new int[3];
notas[0] = 8;
System.out.println(notas[1]);`,destaque:[1,3],saida:"0",visual:{tipo:"lista",nome:"notas",itens:["8","0","0"],destaque:1}}]},"java-metodos":{curso:"Java",titulo:"Métodos: parâmetros e retorno",cor:"#e76f00",cenas:[{narracao:"Um método é uma máquina: recebe valores pelos parâmetros e devolve um resultado.",codigo:`static int dobro(int n) {
    return n * 2;
}`,destaque:[1],visual:{tipo:"funcao",nome:"dobro",entradas:["21"],saida:"42"}},{narracao:"O int antes do nome é o tipo que volta. (int n) é o parâmetro, com seu tipo.",codigo:`static int dobro(int n) {
    return n * 2;
}`,destaque:[1],visual:{tipo:"caixas",itens:[{nome:"n",valor:"21",tipo:"int"},{nome:"retorno",valor:"42",tipo:"int"}]}},{narracao:"return entrega o valor para quem chamou: dobro(21) vira 42 ali mesmo.",codigo:`static int dobro(int n) {
    return n * 2;
}

System.out.println(dobro(21));`,destaque:[2,5],saida:"42",visual:{tipo:"funcao",nome:"dobro",entradas:["21"],saida:"42"}},{narracao:"void quer dizer que o método não devolve nada: ele só faz uma ação.",codigo:`static void saudar(String nome) {
    System.out.println("Olá, " + nome + "!");
}

saudar("Rui");`,destaque:[1,5],saida:"Olá, Rui!",visual:{tipo:"funcao",nome:"saudar",entradas:['"Rui"'],saida:"nada (void)"}},{narracao:"Prometeu devolver int e esqueceu o return? O javac acusa antes de rodar.",codigo:`static int dobro(int n) {
    int r = n * 2;
}`,destaque:[1,3],visual:{tipo:"erro",mensagem:"missing return statement"}}]},"java-classes":{curso:"Java",titulo:"Classes e objetos",cor:"#e76f00",cenas:[{narracao:"Uma classe é um molde: diz o que todo Cachorro tem. Esses dados são os atributos.",codigo:`class Cachorro {
    String nome;
    int idade;
}`,destaque:[2,3],visual:{tipo:"caixas",itens:[{nome:"nome",valor:"?",tipo:"String"},{nome:"idade",valor:"?",tipo:"int"}]}},{narracao:"O construtor prepara o objeto. this.nome é o atributo; nome é o parâmetro.",codigo:`class Cachorro {
    String nome;
    int idade;
    Cachorro(String nome, int idade) {
        this.nome = nome;
        this.idade = idade;
    }
}`,destaque:[4,5,6]},{narracao:"new cria um objeto de verdade a partir do molde e chama o construtor.",codigo:'Cachorro rex = new Cachorro("Rex", 3);',destaque:[1],visual:{tipo:"caixas",itens:[{nome:"rex.nome",valor:'"Rex"',tipo:"String"},{nome:"rex.idade",valor:"3",tipo:"int"}]}},{narracao:"Do mesmo molde saem vários objetos, cada um com os seus próprios valores.",codigo:`Cachorro rex = new Cachorro("Rex", 3);
Cachorro bob = new Cachorro("Bob", 5);
System.out.println(rex.idade);
System.out.println(bob.idade);`,destaque:[2,3,4],saida:`3
5`,visual:{tipo:"caixas",itens:[{nome:"rex.nome",valor:'"Rex"',tipo:"String"},{nome:"rex.idade",valor:"3",tipo:"int"},{nome:"bob.nome",valor:'"Bob"',tipo:"String"},{nome:"bob.idade",valor:"5",tipo:"int"}]}},{narracao:"Métodos são as ações. rex.latir() usa o nome do rex; bob.latir(), o do bob.",codigo:`void latir() {
    System.out.println(nome + ": Au au!");
}

Cachorro rex = new Cachorro("Rex", 3);
Cachorro bob = new Cachorro("Bob", 5);
rex.latir();
bob.latir();`,destaque:[7,8],saida:`Rex: Au au!
Bob: Au au!`}]}},r={"js-intro":{curso:"JavaScript",titulo:"console.log: a janela do programa",cor:"#d4b400",cenas:[{narracao:"Na página, HTML diz o que existe, CSS diz como fica e JavaScript diz o que acontece.",codigo:`// HTML: o que existe
// CSS: como fica
// JavaScript: o que acontece`,destaque:[3],visual:{tipo:"caixas",itens:[{nome:"HTML",valor:"estrutura"},{nome:"CSS",valor:"aparência"},{nome:"JavaScript",valor:"comportamento"}]}},{narracao:"console.log é a nossa janela: tudo que entra nos parênteses aparece no console.",codigo:'console.log("Olá, mundo!");',destaque:[1],saida:"Olá, mundo!",visual:{tipo:"funcao",nome:"console.log",entradas:['"Olá, mundo!"'],saida:"Olá, mundo!"}},{narracao:"Sem aspas, o JavaScript primeiro faz a conta e só depois mostra o resultado.",codigo:"console.log(2 + 3);",destaque:[1],saida:"5",visual:{tipo:"funcao",nome:"console.log",entradas:["2 + 3"],saida:"5"}},{narracao:"Com aspas é texto: ele aparece igualzinho, sem fazer conta nenhuma.",codigo:`console.log("2 + 3");
console.log(2 + 3);`,destaque:[1],saida:`2 + 3
5`,visual:{tipo:"funcao",nome:"console.log",entradas:['"2 + 3"'],saida:"2 + 3"}},{narracao:"Cada linha é uma instrução e termina com ponto e vírgula. Elas rodam de cima para baixo.",codigo:`console.log("Primeiro");
console.log("Segundo");
console.log(10 * 2);`,destaque:[1,2,3],saida:`Primeiro
Segundo
20`,duracao:5e3}]},"js-tipos":{curso:"JavaScript",titulo:"Tipos de dados e typeof",cor:"#d4b400",cenas:[{narracao:"Todo valor tem um tipo. typeof é uma lupa que diz qual é: 42 é um number.",codigo:"console.log(typeof 42);",destaque:[1],saida:"number",visual:{tipo:"caixas",itens:[{nome:"42",valor:"42",tipo:"number"}]}},{narracao:"Com aspas, o mesmo 42 vira texto: uma string. As aspas mudam o tipo!",codigo:`console.log(typeof 42);
console.log(typeof "42");`,destaque:[2],saida:`number
string`,visual:{tipo:"caixas",itens:[{nome:"42",valor:"42",tipo:"number"},{nome:'"42"',valor:'"42"',tipo:"string"}]}},{narracao:"true e false são boolean. Uma variável sem valor ainda é undefined.",codigo:`console.log(typeof true);
let x;
console.log(typeof x);`,destaque:[1,3],saida:`boolean
undefined`,visual:{tipo:"caixas",itens:[{nome:"true",valor:"true",tipo:"boolean"},{nome:"x",valor:"undefined",tipo:"undefined"}]}},{narracao:"Cuidado: se um lado do + é texto, o JavaScript junta em vez de somar.",codigo:`console.log(5 + 5);
console.log("5" + 5);`,destaque:[2],saida:`10
55`,visual:{tipo:"funcao",nome:"+",entradas:['"5"',"5"],saida:'"55"'}},{narracao:"Para somar de verdade, converta o texto com Number() antes.",codigo:`console.log("5" + 5);
console.log(Number("5") + 5);`,destaque:[2],saida:`55
10`,visual:{tipo:"funcao",nome:"Number",entradas:['"5"'],saida:"5"}}]},"js-operadores":{curso:"JavaScript",titulo:"== ou ===?",cor:"#d4b400",cenas:[{narracao:"=== pergunta: os dois lados têm o mesmo valor E o mesmo tipo?",codigo:"console.log(5 === 5);",destaque:[1],saida:"true",visual:{tipo:"decisao",condicao:"5 === 5",resultado:!0,sim:"true",nao:"false"}},{narracao:'5 é número e "5" é texto. Tipos diferentes, então === responde false.',codigo:`console.log(5 === 5);
console.log(5 === "5");`,destaque:[2],saida:`true
false`,visual:{tipo:"decisao",condicao:'5 === "5"',resultado:!1,sim:"true",nao:"false"}},{narracao:"Já o == converte os tipos antes de comparar. Por isso ele diz que são iguais.",codigo:`console.log(5 == "5");
console.log(5 === "5");`,destaque:[1],saida:`true
false`,visual:{tipo:"decisao",condicao:'5 == "5"',resultado:!0,sim:"true",nao:"false"}},{narracao:"Essa conversão gera surpresas: para o ==, zero e texto vazio são iguais!",codigo:`console.log(0 == "");
console.log(0 === "");`,destaque:[1],saida:`true
false`,visual:{tipo:"decisao",condicao:'0 == ""',resultado:!0,sim:"true",nao:"false"}},{narracao:"Regra de ouro: use sempre === e !==. Aqui, n % 2 === 0 testa se n é par.",codigo:`const n = 14;
console.log(n % 2 === 0);
console.log(n !== 10);`,destaque:[2,3],saida:`true
true`,visual:{tipo:"decisao",condicao:"n % 2 === 0",resultado:!0,sim:"par",nao:"ímpar"}}]},"js-strings":{curso:"JavaScript",titulo:"Template strings",cor:"#d4b400",cenas:[{narracao:"Juntar texto com + funciona, mas é fácil esquecer um espaço ou uma aspa.",codigo:`const nome = "Leo";
console.log("Oi, " + nome + "!");`,destaque:[2],saida:"Oi, Leo!",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Leo"',tipo:"string"}]}},{narracao:"Com crases, você escreve o texto inteiro e encaixa a variável dentro de ${ }.",codigo:'const nome = "Leo";\nconsole.log(`Oi, ${nome}!`);',destaque:[2],saida:"Oi, Leo!",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Leo"',tipo:"string"}]}},{narracao:"Dentro de ${ } pode ter conta também: o JavaScript calcula e coloca no texto.",codigo:'const nome = "Leo";\nconst idade = 13;\nconsole.log(`${nome} fará ${idade + 1}`);',destaque:[3],saida:"Leo fará 14",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Leo"',tipo:"string"},{nome:"idade",valor:"13",tipo:"number"}]}},{narracao:"Atenção: com aspas comuns o ${ } não funciona e aparece escrito do jeito que está.",codigo:'const nome = "Leo";\nconsole.log("Oi, ${nome}!");',destaque:[2],saida:"Oi, ${nome}!"},{narracao:"Resumo: crases por fora, ${ } onde o valor entra. Bem mais fácil de ler!",codigo:'const jogo = "Xadrez";\nconst horas = 2;\nconsole.log(`Joguei ${jogo} por ${horas}h`);',destaque:[3],saida:"Joguei Xadrez por 2h",duracao:5e3}]},"js-funcoes":{curso:"JavaScript",titulo:"Funções: a máquina",cor:"#d4b400",cenas:[{narracao:"Uma função é uma máquina: você monta uma vez. n é a entrada, return é a saída.",codigo:`function dobro(n) {
  return n * 2;
}`,destaque:[1,2],visual:{tipo:"funcao",nome:"dobro",entradas:["n"],saida:"n * 2"}},{narracao:"Montar não liga a máquina. Ela só roda quando é chamada: dobro(7) entrega 14.",codigo:`function dobro(n) {
  return n * 2;
}
console.log(dobro(7));`,destaque:[4],saida:"14",visual:{tipo:"funcao",nome:"dobro",entradas:["7"],saida:"14"}},{narracao:"A mesma máquina serve para qualquer valor. Escreve uma vez, usa quantas quiser.",codigo:`function dobro(n) {
  return n * 2;
}
console.log(dobro(7));
console.log(dobro(10));`,destaque:[5],saida:`14
20`,visual:{tipo:"funcao",nome:"dobro",entradas:["10"],saida:"20"}},{narracao:"Sem return, a máquina faz a conta mas não entrega nada: o resultado é undefined.",codigo:`function dobro(n) {
  n * 2;
}
console.log(dobro(7));`,destaque:[2],saida:"undefined",visual:{tipo:"funcao",nome:"dobro",entradas:["7"],saida:"undefined"}},{narracao:"A arrow function é um jeito curto. Com uma expressão só, o return fica implícito.",codigo:`const dobro = (n) => n * 2;
console.log(dobro(5));`,destaque:[1],saida:"10",visual:{tipo:"funcao",nome:"dobro",entradas:["5"],saida:"10"}}]},"js-arrays":{curso:"JavaScript",titulo:"Arrays e índices",cor:"#d4b400",cenas:[{narracao:"Um array guarda vários valores em ordem. A primeira posição é a 0, não a 1!",codigo:`const frutas = ["maçã", "banana", "uva"];
console.log(frutas[0]);`,destaque:[2],saida:"maçã",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"'],destaque:0}},{narracao:"São 3 itens, então as posições vão de 0 a 2. frutas[2] é o último.",codigo:`const frutas = ["maçã", "banana", "uva"];
console.log(frutas[2]);`,destaque:[2],saida:"uva",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"'],destaque:2}},{narracao:".length conta os itens: 3. Por isso o último índice é sempre length - 1.",codigo:`const frutas = ["maçã", "banana", "uva"];
console.log(frutas.length);
console.log(frutas[frutas.length - 1]);`,destaque:[2,3],saida:`3
uva`,visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"'],destaque:2}},{narracao:"Pedir uma posição que não existe não dá erro: vem undefined.",codigo:`const frutas = ["maçã", "banana", "uva"];
console.log(frutas[3]);`,destaque:[2],saida:"undefined",visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"']}},{narracao:'push coloca um item no fim. Agora são 4 itens e "pera" está na posição 3.',codigo:`const frutas = ["maçã", "banana", "uva"];
frutas.push("pera");
console.log(frutas);
console.log(frutas.length);`,destaque:[2],saida:`[ 'maçã', 'banana', 'uva', 'pera' ]
4`,visual:{tipo:"lista",nome:"frutas",itens:['"maçã"','"banana"','"uva"','"pera"'],destaque:3}}]},"js-objetos":{curso:"JavaScript",titulo:"Objetos: a ficha de cadastro",cor:"#d4b400",cenas:[{narracao:"Um objeto é uma ficha: cada informação tem uma chave (o nome) e um valor.",codigo:'const aluno = { nome: "Ana", idade: 14 };',destaque:[1],visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Ana"',tipo:"string"},{nome:"idade",valor:"14",tipo:"number"}]}},{narracao:'Para ler um campo, use ponto: aluno.nome quer dizer "o nome do aluno".',codigo:`const aluno = { nome: "Ana", idade: 14 };
console.log(aluno.nome);`,destaque:[2],saida:"Ana",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Ana"',tipo:"string"},{nome:"idade",valor:"14",tipo:"number"}]}},{narracao:'Colchetes também funcionam, com a chave entre aspas: aluno["idade"].',codigo:`const aluno = { nome: "Ana", idade: 14 };
console.log(aluno["idade"]);`,destaque:[2],saida:"14",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Ana"',tipo:"string"},{nome:"idade",valor:"14",tipo:"number"}]}},{narracao:"Dá para trocar um valor ou criar uma chave nova, também com ponto.",codigo:`const aluno = { nome: "Ana", idade: 14 };
aluno.idade = 15;
aluno.curso = "JS";
console.log(aluno);`,destaque:[2,3],saida:"{ nome: 'Ana', idade: 15, curso: 'JS' }",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Ana"',tipo:"string"},{nome:"idade",valor:"15",tipo:"number"},{nome:"curso",valor:'"JS"',tipo:"string"}]}},{narracao:"Chave que não existe na ficha não dá erro: o valor é undefined.",codigo:`const aluno = { nome: "Ana", idade: 14 };
console.log(aluno.email);`,destaque:[2],saida:"undefined"}]}},s={"ts-intro":{curso:"TypeScript",titulo:"O que é TypeScript?",cor:"#3178c6",cenas:[{narracao:"TypeScript é JavaScript com tipos. Depois do nome, : number diz o que a variável aceita.",codigo:"let idade: number = 15;",destaque:[1],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"15",tipo:"number"}]}},{narracao:'Sem tipos, o JavaScript aceita o texto "15" e gruda o 1 no fim: dá 151.',codigo:`let idade = "15";
console.log(idade + 1);`,destaque:[2],saida:"151",visual:{tipo:"caixas",itens:[{nome:"idade",valor:'"15"',tipo:"string"}]}},{narracao:"Com o tipo declarado, o compilador tsc barra o engano antes de rodar, no editor.",codigo:`let idade: number = "15";
console.log(idade + 1);`,destaque:[1],visual:{tipo:"erro",mensagem:"Type 'string' is not assignable to type 'number'."}},{narracao:"Corrigido o tipo, a conta sai certa.",codigo:`let idade: number = 15;
console.log(idade + 1);`,destaque:[1,2],saida:"16",visual:{tipo:"caixas",itens:[{nome:"idade",valor:"15",tipo:"number"}]}},{narracao:"O tsc apaga os tipos e gera JavaScript comum. É esse arquivo que o navegador roda.",codigo:`let idade = 15;
console.log(idade + 1);`,destaque:[1],saida:"16",visual:{tipo:"funcao",nome:"tsc",entradas:["main.ts"],saida:"main.js"}}]},"ts-arrays-generics":{curso:"TypeScript",titulo:"Generics: o tipo variável <T>",cor:"#3178c6",cenas:[{narracao:"Esta função devolve o primeiro item de uma lista de números.",codigo:`function primeiro(lista: number[]): number {
  return lista[0];
}`,destaque:[1],visual:{tipo:"funcao",nome:"primeiro",entradas:["[10, 20]"],saida:"10"}},{narracao:"Mas com uma lista de textos ela não serve: number[] só aceita números.",codigo:`function primeiro(lista: number[]): number {
  return lista[0];
}
primeiro(["a", "b"]);`,destaque:[4],visual:{tipo:"erro",mensagem:"Type 'string' is not assignable to type 'number'."}},{narracao:"Com generics, <T> é um tipo variável: um espaço que a chamada vai preencher.",codigo:`function primeiro<T>(lista: T[]): T {
  return lista[0];
}`,destaque:[1]},{narracao:"Chamando com números, T vira number, e o retorno também é number.",codigo:`function primeiro<T>(lista: T[]): T {
  return lista[0];
}
console.log(primeiro([10, 20]));`,destaque:[4],saida:"10",visual:{tipo:"caixas",itens:[{nome:"T",valor:"number"}]}},{narracao:"Com textos, T vira string. Mesma função, e o TypeScript sabe o tipo que volta.",codigo:`function primeiro<T>(lista: T[]): T {
  return lista[0];
}
console.log(primeiro([10, 20]));
console.log(primeiro(["a", "b"]));`,destaque:[5],saida:`10
a`,visual:{tipo:"caixas",itens:[{nome:"T",valor:"string"}]}},{narracao:"Você já usa generics: Array<number> é o mesmo que number[].",codigo:`const notas: Array<number> = [7, 9];
const iguais: number[] = [7, 9];
console.log(notas.length, iguais.length);`,destaque:[1,2],saida:"2 2",visual:{tipo:"lista",nome:"notas",itens:["7","9"]}}]}},d='<div style="width:120px;height:80px;background:#ddd;border:1px solid #999;display:flex;align-items:center;justify-content:center;font:12px sans-serif;color:#555">logo.png</div>',c={"html-intro":{curso:"HTML",titulo:"Tags, elementos e a estrutura da página",cor:"#e34f26",cenas:[{narracao:"HTML não é programação, é marcação: ele diz o que cada parte da página é.",codigo:"<p>Olá!</p>",destaque:[1],visual:{tipo:"pagina",html:"<p>Olá!</p>"}},{narracao:"Tag de abertura, conteúdo e tag de fechamento com barra: juntos formam um elemento.",codigo:"<p>Olá!</p>",destaque:[1],visual:{tipo:"caixas",itens:[{nome:"tag de abertura",valor:"<p>"},{nome:"conteúdo",valor:"Olá!"},{nome:"tag de fechamento",valor:"</p>"}]}},{narracao:"Toda página tem um esqueleto. O html envolve tudo, do começo ao fim.",codigo:`<html lang="pt-BR">
<head>
  <title>Minha página</title>
</head>
<body>
  <h1>Olá, mundo!</h1>
</body>
</html>`,destaque:[1,8],visual:{tipo:"pagina",html:"<h1>Olá, mundo!</h1>"}},{narracao:"O head guarda informações, como o título da aba. Nada dele aparece na tela.",codigo:`<html lang="pt-BR">
<head>
  <title>Minha página</title>
</head>
<body>
  <h1>Olá, mundo!</h1>
</body>
</html>`,destaque:[2,3,4],visual:{tipo:"caixas",itens:[{nome:"head",valor:"informações",tipo:"não aparece"},{nome:"body",valor:"conteúdo",tipo:"aparece"}]}},{narracao:"Já o body é o que aparece. Tudo nele é mostrado na ordem em que foi escrito.",codigo:`<body>
  <h1>Olá, mundo!</h1>
  <p>Minha primeira página.</p>
</body>`,destaque:[2,3],visual:{tipo:"pagina",html:"<h1>Olá, mundo!</h1><p>Minha primeira página.</p>"}}]},"html-textos":{curso:"HTML",titulo:"Títulos, parágrafos e destaques",cor:"#e34f26",cenas:[{narracao:"Os títulos vão do h1, o mais importante, até o h6. Pense nos níveis de um sumário.",codigo:`<h1>Receitas</h1>
<h2>Doces</h2>
<h3>Bolo de cenoura</h3>`,destaque:[1,2,3],visual:{tipo:"pagina",html:"<h1>Receitas</h1><h2>Doces</h2><h3>Bolo de cenoura</h3>"}},{narracao:"Texto corrido vai num p. strong marca o que é importante; em dá ênfase.",codigo:`<h3>Bolo de cenoura</h3>
<p>Rende <strong>10 fatias</strong>
  e leva <em>40 minutos</em>.</p>`,destaque:[2,3],visual:{tipo:"pagina",html:"<h3>Bolo de cenoura</h3><p>Rende <strong>10 fatias</strong> e leva <em>40 minutos</em>.</p>"}},{narracao:"Pegadinha: o navegador ignora o Enter e os espaços extras do código.",codigo:`<p>Linha um
Linha dois</p>`,destaque:[1,2],visual:{tipo:"pagina",html:"<p>Linha um Linha dois</p>"}},{narracao:"Para pular linha dentro do parágrafo, use br. Ele não tem tag de fechamento.",codigo:`<p>Linha um<br>
Linha dois</p>`,destaque:[1],visual:{tipo:"pagina",html:"<p>Linha um<br>Linha dois</p>"}},{narracao:"Escolha a tag pelo significado, não pela aparência. O visual é trabalho do CSS.",codigo:`<h1>Receitas</h1>
<h2>Doces</h2>
<p>Rende <strong>10 fatias</strong>.</p>`,destaque:[1,2,3],duracao:5e3,visual:{tipo:"pagina",html:"<h1>Receitas</h1><h2>Doces</h2><p>Rende <strong>10 fatias</strong>.</p>"}}]},"html-links-imagens":{curso:"HTML",titulo:"Atributos: links e imagens",cor:"#e34f26",cenas:[{narracao:'Atributos são informações extras na tag de abertura, no formato nome="valor".',codigo:`<a href="https://www.wikipedia.org">
  Wikipédia
</a>`,destaque:[1],visual:{tipo:"caixas",itens:[{nome:"tag",valor:"a"},{nome:"atributo",valor:"href"},{nome:"valor",valor:'"https://www.wikipedia.org"'}]}},{narracao:"O href diz para onde o link leva. O texto entre as tags é o que a pessoa clica.",codigo:`<p>Visite a
  <a href="https://www.wikipedia.org">
    Wikipédia</a>.
</p>`,destaque:[2,3],visual:{tipo:"pagina",html:'<p>Visite a <a href="#">Wikipédia</a>.</p>'}},{narracao:'Uma tag pode ter vários atributos. target="_blank" abre o link numa nova aba.',codigo:`<a href="https://www.wikipedia.org"
  target="_blank">Wikipédia</a>`,destaque:[2],visual:{tipo:"pagina",html:'<p><a href="#">Wikipédia</a></p>'}},{narracao:"O img mostra uma imagem e não tem fechamento. O src é o endereço do arquivo.",codigo:`<img src="logo.png"
  alt="Logo do Quebra Código"
  width="120">`,destaque:[1,3],visual:{tipo:"pagina",html:d}},{narracao:"Sempre escreva o alt: ele descreve a imagem para quem usa leitor de tela.",codigo:`<img src="logo.png"
  alt="Logo do Quebra Código"
  width="120">`,destaque:[2],visual:{tipo:"caixas",itens:[{nome:"src",valor:'"logo.png"',tipo:"endereço"},{nome:"alt",valor:'"Logo do Quebra Código"',tipo:"descrição"}]}}]},"html-listas":{curso:"HTML",titulo:"Listas com ul, ol e li",cor:"#e34f26",cenas:[{narracao:"Cada item de uma lista fica num li. Os itens ficam dentro da lista, como filhos.",codigo:`<ul>
  <li>Caderno</li>
  <li>Lápis</li>
</ul>`,destaque:[2,3],visual:{tipo:"lista",nome:"ul",itens:["Caderno","Lápis"]}},{narracao:"ul é a lista com marcadores. Use quando a ordem não importa, como no material.",codigo:`<ul>
  <li>Caderno</li>
  <li>Lápis</li>
</ul>`,destaque:[1,4],visual:{tipo:"pagina",html:"<ul><li>Caderno</li><li>Lápis</li></ul>"}},{narracao:"ol é a lista numerada. Use quando a ordem importa, como num passo a passo.",codigo:`<ol>
  <li>Abra o caderno</li>
  <li>Escreva o título</li>
</ol>`,destaque:[1,4],visual:{tipo:"pagina",html:"<ol><li>Abra o caderno</li><li>Escreva o título</li></ol>"}},{narracao:"Para subitens, coloque uma nova lista dentro de um li.",codigo:`<ul>
  <li>Frutas
    <ul>
      <li>Maçã</li>
      <li>Uva</li>
    </ul>
  </li>
</ul>`,destaque:[3,4,5,6],visual:{tipo:"pagina",html:"<ul><li>Frutas<ul><li>Maçã</li><li>Uva</li></ul></li></ul>"}},{narracao:"Resumo: ul tem marcadores, ol tem números, e cada item é sempre um li.",codigo:`<ol>
  <li>Abra o caderno</li>
  <li>Escreva o título</li>
</ol>`,destaque:[2,3],duracao:5e3,visual:{tipo:"pagina",html:"<ol><li>Abra o caderno</li><li>Escreva o título</li></ol>"}}]},"html-tabelas":{curso:"HTML",titulo:"Tabelas linha por linha",cor:"#e34f26",cenas:[{narracao:"Uma tabela é montada linha por linha. O table envolve tudo; cada tr é uma linha.",codigo:`<table border="1">
  <tr>
    <th>Aluno</th>
    <th>Nota</th>
  </tr>
</table>`,destaque:[1,2,5,6],visual:{tipo:"caixas",itens:[{nome:"table",valor:"a tabela"},{nome:"tr",valor:"uma linha"},{nome:"th / td",valor:"uma célula"}]}},{narracao:"Dentro da linha vêm as células. th é célula de cabeçalho: negrito e centralizada.",codigo:`<table border="1">
  <tr>
    <th>Aluno</th>
    <th>Nota</th>
  </tr>
</table>`,destaque:[3,4],visual:{tipo:"pagina",html:'<table border="1"><tr><th>Aluno</th><th>Nota</th></tr></table>'}},{narracao:"Nova linha, novo tr. As células de dado usam td.",codigo:`<table border="1">
  <tr><th>Aluno</th><th>Nota</th></tr>
  <tr><td>Ana</td><td>9</td></tr>
</table>`,destaque:[3],visual:{tipo:"pagina",html:'<table border="1"><tr><th>Aluno</th><th>Nota</th></tr><tr><td>Ana</td><td>9</td></tr></table>'}},{narracao:"Cada linha precisa ter o mesmo número de células, senão as colunas desalinham.",codigo:`<table border="1">
  <tr><th>Aluno</th><th>Nota</th></tr>
  <tr><td>Ana</td><td>9</td></tr>
  <tr><td>Caio</td><td>7</td></tr>
</table>`,destaque:[4],visual:{tipo:"pagina",html:'<table border="1"><tr><th>Aluno</th><th>Nota</th></tr><tr><td>Ana</td><td>9</td></tr><tr><td>Caio</td><td>7</td></tr></table>'}},{narracao:"Resumo: table, dentro tr, dentro th ou td. E tabela é para dados, não para layout.",codigo:`<table border="1">
  <tr><th>Aluno</th><th>Nota</th></tr>
  <tr><td>Ana</td><td>9</td></tr>
  <tr><td>Caio</td><td>7</td></tr>
</table>`,destaque:[1,2,3,4,5],duracao:5e3}]},"html-formularios":{curso:"HTML",titulo:"Formulários: label, input e button",cor:"#e34f26",cenas:[{narracao:"Formulários recebem dados do usuário. Tudo fica dentro de um form.",codigo:`<form>
  <input type="text">
</form>`,destaque:[1,3],visual:{tipo:"pagina",html:'<form><input type="text"></form>'}},{narracao:"O label é o texto que diz o que o campo pede. placeholder é uma dica cinza.",codigo:`<form>
  <label for="nome">Nome:</label>
  <input type="text" id="nome"
    placeholder="Seu nome">
</form>`,destaque:[2,4],visual:{tipo:"pagina",html:'<form><label>Nome:</label> <input type="text" placeholder="Seu nome"></form>'}},{narracao:"O for do label igual ao id do input liga os dois: clicar no texto foca o campo.",codigo:`<form>
  <label for="nome">Nome:</label>
  <input type="text" id="nome"
    placeholder="Seu nome">
</form>`,destaque:[2,3],visual:{tipo:"caixas",itens:[{nome:"label for",valor:'"nome"'},{nome:"input id",valor:'"nome"'}]}},{narracao:"O type muda o campo: email confere o formato e password esconde o que é digitado.",codigo:`<form>
  <input type="email">
  <input type="password">
  <input type="number">
</form>`,destaque:[2,3,4],visual:{tipo:"pagina",html:'<form><p>E-mail: <input type="email" value="lia@email.com"></p><p>Senha: <input type="password" value="segredo"></p><p>Idade: <input type="number" value="14"></p></form>'}},{narracao:'Para marcar uma opção, use checkbox. O button com type="submit" envia o formulário.',codigo:`<form>
  <label>
    <input type="checkbox"> Aceito
  </label>
  <button type="submit">Enviar</button>
</form>`,destaque:[3,5],visual:{tipo:"pagina",html:'<form><label><input type="checkbox" checked> Aceito</label> <button type="button">Enviar</button></form>'}}]},"html-semantica":{curso:"HTML",titulo:"HTML semântico",cor:"#e34f26",cenas:[{narracao:"Antes, tudo era div: uma caixa genérica. Ninguém sabia o que cada parte era.",codigo:`<div>Meu blog</div>
<div>Início | Sobre</div>
<div>Aprendi HTML!</div>
<div>Contato</div>`,destaque:[1,2,3,4],visual:{tipo:"pagina",html:"<div>Meu blog</div><div>Início | Sobre</div><div>Aprendi HTML!</div><div>Contato</div>"}},{narracao:"Tags semânticas dizem o que cada região é: topo, menu, conteúdo e rodapé.",codigo:`<header>Meu blog</header>
<nav>Início | Sobre</nav>
<main>Aprendi HTML!</main>
<footer>Contato</footer>`,destaque:[1,2,3,4],visual:{tipo:"lista",nome:"página",itens:["header","nav","main","footer"]}},{narracao:"O main guarda o conteúdo principal. Só pode haver um main por página.",codigo:`<header>Meu blog</header>
<nav>Início | Sobre</nav>
<main>Aprendi HTML!</main>
<footer>Contato</footer>`,destaque:[3],visual:{tipo:"lista",nome:"página",itens:["header","nav","main","footer"],destaque:2}},{narracao:"Um article é um conteúdo independente, como um post ou uma notícia.",codigo:`<main>
  <article>
    <h2>Aprendi HTML!</h2>
    <p>Montei minha página.</p>
  </article>
</main>`,destaque:[2,5],visual:{tipo:"pagina",html:"<main><article><h2>Aprendi HTML!</h2><p>Montei minha página.</p></article></main>"}},{narracao:"Na tela parece igual à div. O ganho é o significado: buscadores e leitores de tela entendem.",codigo:`<header><h1>Meu blog</h1></header>
<main>
  <article>
    <h2>Aprendi HTML!</h2>
  </article>
</main>
<footer>Contato</footer>`,destaque:[1,2,7],visual:{tipo:"pagina",html:"<header><h1>Meu blog</h1></header><main><article><h2>Aprendi HTML!</h2></article></main><footer>Contato</footer>"}}]}},a=`#include <iostream>
using namespace std;

int main() {
    cout << "Olá, mundo!" << endl;
    return 0;
}`,u={"cpp-intro":{curso:"C++",titulo:"O programa mínimo e o cout",cor:"#00599c",cenas:[{narracao:"O compilador traduz seu código para a língua do processador. Este é o menor programa completo.",codigo:a,destaque:[1,2,3,4,5,6,7]},{narracao:"#include <iostream> traz a biblioteca de entrada e saída, que é onde moram o cout e o cin.",codigo:a,destaque:[1]},{narracao:"using namespace std deixa você escrever só cout, em vez do nome completo std::cout.",codigo:a,destaque:[2]},{narracao:"Todo programa começa a rodar em int main(). O que está entre as chaves é executado em ordem.",codigo:a,destaque:[4,7]},{narracao:"As setas << apontam para o cout: o texto flui até a tela. endl pula a linha no final.",codigo:a,destaque:[5],saida:"Olá, mundo!",visual:{tipo:"funcao",nome:"cout",entradas:['"Olá, mundo!"',"endl"],saida:"tela"}},{narracao:"Dá para encadear várias setas: cada pedaço entra na fila e sai na tela, colado no anterior.",codigo:`#include <iostream>
using namespace std;

int main() {
    cout << "Oi, " << "C++" << endl;
    return 0;
}`,destaque:[5,6],saida:"Oi, C++"}]},"cpp-variaveis":{curso:"C++",titulo:"Variáveis, tipos e o lixo na memória",cor:"#00599c",cenas:[{narracao:"Em C++, o tipo vem antes do nome. A caixa int só guarda números inteiros.",codigo:"int idade = 14;",destaque:[1],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"int"}]}},{narracao:"double guarda decimais (com ponto) e char guarda um único caractere, entre aspas simples.",codigo:`int idade = 14;
double altura = 1.62;
char letra = 'A';`,destaque:[2,3],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"int"},{nome:"altura",valor:"1.62",tipo:"double"},{nome:"letra",valor:"'A'",tipo:"char"}]}},{narracao:"Sem valor inicial, a caixa vem com lixo: o que já estava naquela memória. Sempre inicialize!",codigo:`int x;      // lixo!
int y = 0;  // seguro`,destaque:[1],visual:{tipo:"caixas",itens:[{nome:"x",valor:"???",tipo:"int"},{nome:"y",valor:"0",tipo:"int"}]}},{narracao:"Surpresa: ao mostrar um bool com cout, true aparece como 1 e false como 0.",codigo:`bool ok = true;
cout << ok << endl;`,destaque:[2],saida:"1",visual:{tipo:"caixas",itens:[{nome:"ok",valor:"true",tipo:"bool"}]}},{narracao:"Para juntar texto e variáveis, encadeie com <<. Os espaços precisam estar dentro das aspas.",codigo:`string nome = "Lia";
int idade = 14;
cout << nome << " tem " << idade << endl;`,destaque:[3],saida:"Lia tem 14",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Lia"',tipo:"string"},{nome:"idade",valor:"14",tipo:"int"}]}}]},"cpp-entrada":{curso:"C++",titulo:"cin >>: as setas mostram o caminho",cor:"#00599c",cenas:[{narracao:"Em cout <<, as setas apontam para o cout: os dados saem do programa e vão para a tela.",codigo:'cout << "Sua idade: ";',destaque:[1],saida:"Sua idade: "},{narracao:"Em cin >>, as setas apontam para a variável: o que você digita entra nela.",codigo:`int idade = 0;
cout << "Sua idade: ";
cin >> idade;`,destaque:[3],saida:"Sua idade: ",visual:{tipo:"caixas",itens:[{nome:"idade",valor:"0",tipo:"int"}]}},{narracao:"Suponha que a pessoa digitou 12. O cin converte para int e guarda na caixa idade.",codigo:`int idade = 0;
cout << "Sua idade: ";
cin >> idade;`,destaque:[3],saida:"Sua idade: 12",visual:{tipo:"caixas",itens:[{nome:"idade",valor:"12",tipo:"int"}]}},{narracao:"Agora o valor lido pode ser usado em contas, como qualquer outra variável.",codigo:`int idade = 0;
cout << "Sua idade: ";
cin >> idade;
int futuro = idade + 5;
cout << "Em 5 anos: " << futuro << endl;`,destaque:[4,5],saida:`Sua idade: 12
Em 5 anos: 17`,visual:{tipo:"caixas",itens:[{nome:"idade",valor:"12",tipo:"int"},{nome:"futuro",valor:"17",tipo:"int"}]}},{narracao:"Suponha que digitou 3 4: com cin >> a >> b, o primeiro valor vai para a e o segundo para b.",codigo:`int a = 0, b = 0;
cin >> a >> b;
cout << a + b << endl;`,destaque:[2],saida:`3 4
7`,visual:{tipo:"caixas",itens:[{nome:"a",valor:"3",tipo:"int"},{nome:"b",valor:"4",tipo:"int"}]}},{narracao:"Com string, o cin para no espaço: digitando Ana Souza, só Ana entra. Para a linha toda, use getline.",codigo:`string nome;
cin >> nome;
cout << nome << endl;`,destaque:[2],saida:`Ana Souza
Ana`,visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Ana"',tipo:"string"}]}}]},"cpp-if":{curso:"C++",titulo:"if, else e as pegadinhas do C++",cor:"#00599c",cenas:[{narracao:"A condição do if vai entre parênteses. Se der true, roda o bloco entre as chaves.",codigo:`int nota = 7;
if (nota >= 6) {
    cout << "Aprovado" << endl;
} else {
    cout << "Recuperação" << endl;
}`,destaque:[2,3],saida:"Aprovado",visual:{tipo:"decisao",condicao:"nota >= 6",resultado:!0,sim:"Aprovado",nao:"Recuperação"}},{narracao:"Com nota 4 a condição dá false, então o programa pula para o bloco do else.",codigo:`int nota = 4;
if (nota >= 6) {
    cout << "Aprovado" << endl;
} else {
    cout << "Recuperação" << endl;
}`,destaque:[4,5],saida:"Recuperação",visual:{tipo:"decisao",condicao:"nota >= 6",resultado:!1,sim:"Aprovado",nao:"Recuperação"}},{narracao:"Cuidado: x = 5 não compara, guarda 5 em x, e a condição fica sempre verdadeira. Compare com ==.",codigo:`int x = 3;
if (x = 5) {
    cout << "Sempre entra!" << endl;
}`,destaque:[2],saida:"Sempre entra!",visual:{tipo:"caixas",itens:[{nome:"x",valor:"5",tipo:"int"}]}},{narracao:"Outra pegadinha: int dividido por int dá int. 7 / 2 vira 3; com 7.0 / 2 você ganha 3.5.",codigo:`cout << 7 / 2 << endl;
cout << 7.0 / 2 << endl;`,destaque:[1,2],saida:`3
3.5`,visual:{tipo:"caixas",itens:[{nome:"7 / 2",valor:"3",tipo:"int"},{nome:"7.0 / 2",valor:"3.5",tipo:"double"}]}},{narracao:"O % dá o que sobra da divisão: 7 / 2 é 3 e sobra 1. Resto diferente de 0 quer dizer ímpar.",codigo:`int n = 7;
if (n % 2 == 0) {
    cout << "Par" << endl;
} else {
    cout << "Ímpar" << endl;
}`,destaque:[2],saida:"Ímpar",visual:{tipo:"decisao",condicao:"n % 2 == 0",resultado:!1,sim:"Par",nao:"Ímpar"}}]},"cpp-lacos":{curso:"C++",titulo:"Repetir e acumular com for e while",cor:"#00599c",cenas:[{narracao:"O for tem três partes: onde começa (i = 1), até quando vai (i <= 3) e como anda (i++).",codigo:`for (int i = 1; i <= 3; i++) {
    cout << "Volta " << i << endl;
}`,destaque:[1],saida:"Volta 1",visual:{tipo:"laco",variavel:"i",valores:[1,2,3],atual:0}},{narracao:"i++ soma 1 ao fim de cada volta. Quando i vira 4, a condição dá false e o laço para.",codigo:`for (int i = 1; i <= 3; i++) {
    cout << "Volta " << i << endl;
}`,destaque:[1,2],saida:`Volta 1
Volta 2
Volta 3`,visual:{tipo:"laco",variavel:"i",valores:[1,2,3],atual:2}},{narracao:"Para acumular, comece com soma = 0 e, a cada volta, some o valor de i: soma += i.",codigo:`int soma = 0;
for (int i = 1; i <= 4; i++) {
    soma += i;
}
cout << soma << endl;`,destaque:[1,3],visual:{tipo:"laco",variavel:"i",valores:[1,2,3,4],atual:1}},{narracao:"A caixa vai crescendo: 0+1=1, +2=3, +3=6, +4=10. No fim, soma guarda o total.",codigo:`int soma = 0;
for (int i = 1; i <= 4; i++) {
    soma += i;
}
cout << soma << endl;`,destaque:[5],saida:"10",visual:{tipo:"caixas",itens:[{nome:"soma",valor:"10",tipo:"int"}]}},{narracao:"O while repete enquanto a condição for true. Dobrando 1 até passar de 100, são 7 vezes.",codigo:`int valor = 1, vezes = 0;
while (valor <= 100) {
    valor *= 2;
    vezes++;
}
cout << vezes << endl;`,destaque:[2,3,4],saida:"7",visual:{tipo:"laco",variavel:"valor",valores:[1,2,4,8,16,32,64],atual:6}}]},"cpp-vetores":{curso:"C++",titulo:"vector: índices e tamanho",cor:"#00599c",cenas:[{narracao:"O vector guarda vários valores do mesmo tipo. O tipo dos itens vai entre < e >.",codigo:"vector<int> notas = {8, 6, 10};",destaque:[1],visual:{tipo:"lista",nome:"notas",itens:["8","6","10"]}},{narracao:"Cada item tem uma posição, o índice. E atenção: o primeiro é o [0], não o [1].",codigo:`vector<int> notas = {8, 6, 10};
cout << notas[0] << endl;`,destaque:[2],saida:"8",visual:{tipo:"lista",nome:"notas",itens:["8","6","10"],destaque:0}},{narracao:"push_back coloca um item novo no fim. O vector cresce sozinho.",codigo:`vector<int> notas = {8, 6, 10};
cout << notas[0] << endl;
notas.push_back(7);`,destaque:[3],saida:"8",visual:{tipo:"lista",nome:"notas",itens:["8","6","10","7"],destaque:3}},{narracao:"size() conta os itens: 4. Por isso o último índice é sempre size() - 1, aqui o [3].",codigo:`vector<int> notas = {8, 6, 10};
cout << notas[0] << endl;
notas.push_back(7);
cout << notas.size() << endl;`,destaque:[4],saida:`8
4`,visual:{tipo:"lista",nome:"notas",itens:["8","6","10","7"],destaque:3}},{narracao:"O for com dois pontos entrega cada item do vector, um por volta, do [0] até o último.",codigo:`vector<int> notas = {8, 6, 10, 7};
for (int n : notas) {
    cout << n << endl;
}`,destaque:[2],saida:`8
6
10
7`,visual:{tipo:"laco",variavel:"n",valores:[8,6,10,7],atual:3}},{narracao:"notas[10] não avisa nada e lê memória que não é sua. Use .at(10) enquanto aprende: ele acusa o erro.",codigo:`vector<int> notas = {8, 6, 10, 7};
cout << notas.at(10) << endl;`,destaque:[2],visual:{tipo:"erro",mensagem:"std::out_of_range: __n (which is 10) >= this->size() (which is 4)"}}]},"cpp-funcoes":{curso:"C++",titulo:"Funções: retorno, cópia e referência",cor:"#00599c",cenas:[{narracao:"Uma função é uma máquina: entra um valor, sai um resultado. O tipo do resultado vem antes do nome.",codigo:`int dobro(int n) {
    return n * 2;
}`,destaque:[1],visual:{tipo:"funcao",nome:"dobro",entradas:["21"],saida:"42"}},{narracao:"int n é o parâmetro, que também tem tipo. O return devolve o resultado para quem chamou.",codigo:`int dobro(int n) {
    return n * 2;
}`,destaque:[2]},{narracao:"A função fica antes do main, porque o compilador lê o arquivo de cima para baixo.",codigo:`int dobro(int n) {
    return n * 2;
}

int main() {
    cout << dobro(21) << endl;
}`,destaque:[6],saida:"42",visual:{tipo:"funcao",nome:"dobro",entradas:["21"],saida:"42"}},{narracao:"void quer dizer que a função não devolve nada: ela só faz uma ação, como mostrar um texto.",codigo:`void saudar(string nome) {
    cout << "Olá, " << nome << "!" << endl;
}

int main() {
    saudar("Rui");
}`,destaque:[1,6],saida:"Olá, Rui!"},{narracao:"Sem &, a função recebe uma cópia: x vira 6 lá dentro, mas a continua valendo 5.",codigo:`void somaUm(int x) { x++; }

int main() {
    int a = 5;
    somaUm(a);
    cout << a << endl;
}`,destaque:[1,6],saida:"5",visual:{tipo:"caixas",itens:[{nome:"a",valor:"5",tipo:"int"},{nome:"x (cópia)",valor:"6",tipo:"int"}]}},{narracao:"Com & no parâmetro, x é a própria variável a. Agora a mudança vale: a vira 6.",codigo:`void somaUm(int& x) { x++; }

int main() {
    int a = 5;
    somaUm(a);
    cout << a << endl;
}`,destaque:[1,6],saida:"6",visual:{tipo:"caixas",itens:[{nome:"a (e x)",valor:"6",tipo:"int"}]}}]}},e={"py-variaveis":{curso:"Python",titulo:"Variáveis: a caixa com etiqueta",cor:"#3776ab",cenas:[{narracao:"Uma variável é uma caixa com etiqueta: o nome fica na etiqueta e o valor fica dentro.",codigo:'nome = "Lia"',destaque:[1],visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Lia"',tipo:"str"}]}},{narracao:'O sinal = não é "igual": leia como "recebe". idade recebe 14.',codigo:`nome = "Lia"
idade = 14`,destaque:[2],visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Lia"',tipo:"str"},{nome:"idade",valor:"14",tipo:"int"}]}},{narracao:"Para ver o que está na caixa, use print com o nome da variável, sem aspas.",codigo:`nome = "Lia"
idade = 14
print(nome, idade)`,destaque:[3],saida:"Lia 14",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Lia"',tipo:"str"},{nome:"idade",valor:"14",tipo:"int"}]}},{narracao:"O valor pode mudar. Primeiro o Python calcula a direita (14 + 1), depois guarda na caixa.",codigo:`nome = "Lia"
idade = 14
idade = idade + 1
print(nome, idade)`,destaque:[3],saida:"Lia 15",visual:{tipo:"caixas",itens:[{nome:"nome",valor:'"Lia"',tipo:"str"},{nome:"idade",valor:"15",tipo:"int"}]}},{narracao:"Resumo: nome à esquerda, valor à direita, e o valor antigo é substituído.",codigo:`nome = "Lia"
idade = 14
idade = idade + 1
print(nome, idade)`,destaque:[1,2,3],saida:"Lia 15",duracao:5e3}]},"py-condicoes":{curso:"Python",titulo:"Decisões com if, elif e else",cor:"#3776ab",cenas:[{narracao:"O if faz uma pergunta. Se a resposta for True, o bloco de dentro roda.",codigo:`nota = 8
if nota >= 7:
    print("Aprovado!")`,destaque:[2],visual:{tipo:"decisao",condicao:"nota >= 7",resultado:!0,sim:"Aprovado!",nao:"pula o bloco"}},{narracao:"Repare nos dois pontos no fim do if e nos 4 espaços: é isso que marca o bloco.",codigo:`nota = 8
if nota >= 7:
    print("Aprovado!")`,destaque:[3],saida:"Aprovado!"},{narracao:'O else é o "senão": roda quando a pergunta do if dá False.',codigo:`nota = 5
if nota >= 7:
    print("Aprovado!")
else:
    print("Recuperação")`,destaque:[4,5],saida:"Recuperação",visual:{tipo:"decisao",condicao:"nota >= 7",resultado:!1,sim:"Aprovado!",nao:"Recuperação"}},{narracao:"Com elif você testa outra condição. O Python para na primeira que for True.",codigo:`nota = 5
if nota >= 7:
    print("Aprovado!")
elif nota >= 4:
    print("Recuperação")
else:
    print("Reprovado")`,destaque:[4,5],saida:"Recuperação"},{narracao:"Resumo: if pergunta, elif pergunta de novo, else pega todo o resto.",codigo:`nota = 5
if nota >= 7:
    print("Aprovado!")
elif nota >= 4:
    print("Recuperação")
else:
    print("Reprovado")`,destaque:[2,4,6],saida:"Recuperação",duracao:5e3}]},"py-for":{curso:"Python",titulo:"Repetição com for e range()",cor:"#3776ab",cenas:[{narracao:"Para repetir algo, em vez de copiar a mesma linha várias vezes, use o for.",codigo:`print("Oi")
print("Oi")
print("Oi")`,destaque:[1,2,3],saida:`Oi
Oi
Oi`},{narracao:"range(3) gera os números 0, 1 e 2. A cada volta, i recebe o próximo.",codigo:`for i in range(3):
    print("Volta", i)`,destaque:[1],visual:{tipo:"laco",variavel:"i",valores:[0,1,2],atual:0}},{narracao:"Volta 1: i vale 0. O bloco indentado roda com esse valor.",codigo:`for i in range(3):
    print("Volta", i)`,destaque:[2],saida:"Volta 0",visual:{tipo:"laco",variavel:"i",valores:[0,1,2],atual:0},duracao:4e3},{narracao:"Depois i vale 1, depois 2. Quando os números acabam, o laço termina.",codigo:`for i in range(3):
    print("Volta", i)`,destaque:[2],saida:`Volta 0
Volta 1
Volta 2`,visual:{tipo:"laco",variavel:"i",valores:[0,1,2],atual:2}},{narracao:"range(1, 4) começa no 1 e para antes do 4. O último número nunca entra!",codigo:`for n in range(1, 4):
    print(n * 10)`,destaque:[1],saida:`10
20
30`,visual:{tipo:"laco",variavel:"n",valores:[1,2,3],atual:2}}]},"java-variaveis":{curso:"Java",titulo:"Variáveis e tipos em Java",cor:"#e76f00",cenas:[{narracao:"Em Java, toda variável tem um tipo declarado antes do nome. A caixa só aceita aquele tipo.",codigo:"int idade = 14;",destaque:[1],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"int"}]}},{narracao:"double guarda números com vírgula (use ponto!), String guarda textos entre aspas duplas.",codigo:`int idade = 14;
double altura = 1.62;
String nome = "Lia";`,destaque:[2,3],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"int"},{nome:"altura",valor:"1.62",tipo:"double"},{nome:"nome",valor:'"Lia"',tipo:"String"}]}},{narracao:"boolean só guarda true ou false. E toda instrução termina com ponto e vírgula.",codigo:`int idade = 14;
double altura = 1.62;
String nome = "Lia";
boolean estuda = true;`,destaque:[4],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"int"},{nome:"nome",valor:'"Lia"',tipo:"String"},{nome:"estuda",valor:"true",tipo:"boolean"}]}},{narracao:"Colocar um texto numa caixa int dá erro antes mesmo de rodar: o tipo protege você.",codigo:'int idade = "catorze";',destaque:[1],visual:{tipo:"erro",mensagem:"incompatible types: String cannot be converted to int"}},{narracao:"Para mostrar, use System.out.println. O + junta texto com o valor da variável.",codigo:`String nome = "Lia";
int idade = 14;
System.out.println(nome + " tem " + idade);`,destaque:[3],saida:"Lia tem 14"}]},"java-if":{curso:"Java",titulo:"Decisões com if e else",cor:"#e76f00",cenas:[{narracao:"Em Java, a condição do if vai entre parênteses e o bloco vai entre chaves.",codigo:`int idade = 16;
if (idade >= 16) {
    System.out.println("Pode votar");
}`,destaque:[2],visual:{tipo:"decisao",condicao:"idade >= 16",resultado:!0,sim:"Pode votar",nao:"pula o bloco"}},{narracao:"A condição deu true, então o código entre as chaves é executado.",codigo:`int idade = 16;
if (idade >= 16) {
    System.out.println("Pode votar");
}`,destaque:[3],saida:"Pode votar"},{narracao:"Com else, há um caminho para quando a condição é false.",codigo:`int idade = 12;
if (idade >= 16) {
    System.out.println("Pode votar");
} else {
    System.out.println("Ainda não");
}`,destaque:[4,5],saida:"Ainda não",visual:{tipo:"decisao",condicao:"idade >= 16",resultado:!1,sim:"Pode votar",nao:"Ainda não"}},{narracao:"Cuidado: == compara números, mas para textos (String) use .equals().",codigo:`String senha = "abc";
if (senha.equals("abc")) {
    System.out.println("Entrou!");
}`,destaque:[2],saida:"Entrou!"},{narracao:"Resumo: if (condição) { ... } else { ... }. Parênteses na pergunta, chaves nos blocos.",codigo:`int idade = 12;
if (idade >= 16) {
    System.out.println("Pode votar");
} else {
    System.out.println("Ainda não");
}`,destaque:[2,4],saida:"Ainda não",duracao:5e3}]},"java-lacos":{curso:"Java",titulo:"Repetição com for e while",cor:"#e76f00",cenas:[{narracao:"O for do Java tem três partes: onde começa, até quando vai e como anda.",codigo:`for (int i = 1; i <= 3; i++) {
    System.out.println(i);
}`,destaque:[1],visual:{tipo:"laco",variavel:"i",valores:[1,2,3],atual:0}},{narracao:"int i = 1 começa; i <= 3 é a pergunta de cada volta; i++ soma 1 ao fim da volta.",codigo:`for (int i = 1; i <= 3; i++) {
    System.out.println(i);
}`,destaque:[2],saida:`1
2`,visual:{tipo:"laco",variavel:"i",valores:[1,2,3],atual:1}},{narracao:"Quando i chega a 4, a pergunta dá false e o laço para.",codigo:`for (int i = 1; i <= 3; i++) {
    System.out.println(i);
}`,destaque:[1],saida:`1
2
3`,visual:{tipo:"laco",variavel:"i",valores:[1,2,3],atual:2}},{narracao:"O while repete enquanto a condição for true. Use quando não sabe quantas voltas serão.",codigo:`int vidas = 3;
while (vidas > 0) {
    System.out.println("Vidas: " + vidas);
    vidas--;
}`,destaque:[2],saida:`Vidas: 3
Vidas: 2
Vidas: 1`,visual:{tipo:"laco",variavel:"vidas",valores:[3,2,1],atual:2}},{narracao:"Atenção: sem o vidas-- a condição nunca vira false e o laço roda para sempre!",codigo:`int vidas = 3;
while (vidas > 0) {
    System.out.println("Vidas: " + vidas);
    vidas--;
}`,destaque:[4]}]},"js-variaveis":{curso:"JavaScript",titulo:"let e const",cor:"#d4b400",cenas:[{narracao:"Em JavaScript, crie variáveis com let ou const. let é uma caixa que pode trocar de valor.",codigo:"let pontos = 10;",destaque:[1],visual:{tipo:"caixas",itens:[{nome:"pontos",valor:"10",tipo:"let"}]}},{narracao:"Com let, dá para atribuir de novo: a caixa recebe o novo valor.",codigo:`let pontos = 10;
pontos = pontos + 5;
console.log(pontos);`,destaque:[2,3],saida:"15",visual:{tipo:"caixas",itens:[{nome:"pontos",valor:"15",tipo:"let"}]}},{narracao:"const é uma caixa lacrada: o valor é definido uma vez e não pode ser trocado.",codigo:`let pontos = 15;
const nome = "Lia";`,destaque:[2],visual:{tipo:"caixas",itens:[{nome:"pontos",valor:"15",tipo:"let"},{nome:"nome",valor:'"Lia"',tipo:"const"}]}},{narracao:"Tentar trocar uma const gera erro. Isso evita mudar sem querer algo que deveria ficar fixo.",codigo:`const nome = "Lia";
nome = "Bia";`,destaque:[2],visual:{tipo:"erro",mensagem:"TypeError: Assignment to constant variable."}},{narracao:"Regra prática: comece com const. Só use let quando o valor precisar mudar.",codigo:`const nome = "Lia";
let pontos = 10;
pontos += 5;
console.log(nome, pontos);`,destaque:[1,2],saida:"Lia 15",duracao:5e3}]},"js-if":{curso:"JavaScript",titulo:"Decisões com if e else",cor:"#d4b400",cenas:[{narracao:"O if testa uma condição entre parênteses. Se for true, roda o bloco entre chaves.",codigo:`const temperatura = 30;
if (temperatura > 25) {
  console.log("Calor!");
}`,destaque:[2],visual:{tipo:"decisao",condicao:"temperatura > 25",resultado:!0,sim:"Calor!",nao:"pula o bloco"}},{narracao:"30 é maior que 25, então a mensagem aparece no console.",codigo:`const temperatura = 30;
if (temperatura > 25) {
  console.log("Calor!");
}`,destaque:[3],saida:"Calor!"},{narracao:"else if testa outra condição; else pega o que sobrou.",codigo:`const temperatura = 18;
if (temperatura > 25) {
  console.log("Calor!");
} else if (temperatura > 15) {
  console.log("Agradável");
} else {
  console.log("Frio");
}`,destaque:[4,5],saida:"Agradável",visual:{tipo:"decisao",condicao:"temperatura > 25",resultado:!1,sim:"Calor!",nao:"testa o próximo"}},{narracao:"Para comparar igualdade use === (três iguais): ele confere valor e tipo.",codigo:`console.log(5 === 5);
console.log(5 === "5");`,destaque:[1,2],saida:`true
false`},{narracao:"Resumo: if (condição) { } else if (outra) { } else { }.",codigo:`const temperatura = 18;
if (temperatura > 25) {
  console.log("Calor!");
} else if (temperatura > 15) {
  console.log("Agradável");
} else {
  console.log("Frio");
}`,destaque:[2,4,6],saida:"Agradável",duracao:5e3}]},"js-lacos":{curso:"JavaScript",titulo:"Repetição com for e while",cor:"#d4b400",cenas:[{narracao:"O for repete um bloco. Começo, condição e passo ficam juntos nos parênteses.",codigo:`for (let i = 0; i < 3; i++) {
  console.log("Volta " + i);
}`,destaque:[1],visual:{tipo:"laco",variavel:"i",valores:[0,1,2],atual:0}},{narracao:"i começa em 0. Enquanto i < 3, o bloco roda e depois i++ soma 1.",codigo:`for (let i = 0; i < 3; i++) {
  console.log("Volta " + i);
}`,destaque:[2],saida:`Volta 0
Volta 1`,visual:{tipo:"laco",variavel:"i",valores:[0,1,2],atual:1}},{narracao:"Quando i vira 3, a condição é false e o laço termina.",codigo:`for (let i = 0; i < 3; i++) {
  console.log("Volta " + i);
}`,destaque:[1],saida:`Volta 0
Volta 1
Volta 2`,visual:{tipo:"laco",variavel:"i",valores:[0,1,2],atual:2}},{narracao:"Para percorrer uma lista, for...of entrega cada item, um por volta.",codigo:`const frutas = ["maçã", "uva", "pera"];
for (const fruta of frutas) {
  console.log(fruta);
}`,destaque:[2],saida:`maçã
uva
pera`,visual:{tipo:"laco",variavel:"fruta",valores:['"maçã"','"uva"','"pera"'],atual:2}},{narracao:"while repete enquanto a condição for true. Não esqueça de mudar a variável dentro!",codigo:`let n = 3;
while (n > 0) {
  console.log(n);
  n--;
}`,destaque:[2,4],saida:`3
2
1`}]},"ts-tipos":{curso:"TypeScript",titulo:"Tipos básicos e inferência",cor:"#3178c6",cenas:[{narracao:"TypeScript é JavaScript com tipos. Depois do nome, :tipo diz o que a variável aceita.",codigo:"let idade: number = 14;",destaque:[1],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"number"}]}},{narracao:"Os básicos: number para números, string para textos e boolean para true ou false.",codigo:`let idade: number = 14;
let nome: string = "Lia";
let ativo: boolean = true;`,destaque:[2,3],visual:{tipo:"caixas",itens:[{nome:"idade",valor:"14",tipo:"number"},{nome:"nome",valor:'"Lia"',tipo:"string"},{nome:"ativo",valor:"true",tipo:"boolean"}]}},{narracao:"Se você colocar o tipo errado, o TypeScript avisa antes de rodar. O erro aparece no editor!",codigo:`let idade: number = 14;
idade = "quinze";`,destaque:[2],visual:{tipo:"erro",mensagem:"Type 'string' is not assignable to type 'number'."}},{narracao:"Inferência: se você já dá um valor, o TypeScript descobre o tipo sozinho.",codigo:`let cidade = "Recife";   // string
let nivel = 3;           // number`,destaque:[1,2],visual:{tipo:"caixas",itens:[{nome:"cidade",valor:'"Recife"',tipo:"string"},{nome:"nivel",valor:"3",tipo:"number"}]}},{narracao:"Resumo: escreva o tipo quando ajudar a ler; no resto, deixe a inferência trabalhar.",codigo:`let nome: string = "Lia";
let nivel = 3;
console.log(nome, nivel);`,destaque:[1,2],saida:"Lia 3",duracao:5e3}]},"ts-funcoes":{curso:"TypeScript",titulo:"Funções tipadas",cor:"#3178c6",cenas:[{narracao:"Uma função é uma máquina: entra um valor, sai um resultado.",codigo:`function dobro(n) {
  return n * 2;
}`,destaque:[1],visual:{tipo:"funcao",nome:"dobro",entradas:["4"],saida:"8"}},{narracao:"No TypeScript, cada parâmetro recebe um tipo. Aqui, n precisa ser number.",codigo:`function dobro(n: number) {
  return n * 2;
}`,destaque:[1]},{narracao:"Depois dos parênteses vem o tipo do retorno: esta função devolve um number.",codigo:`function dobro(n: number): number {
  return n * 2;
}
console.log(dobro(4));`,destaque:[1,4],saida:"8",visual:{tipo:"funcao",nome:"dobro",entradas:["4"],saida:"8"}},{narracao:"Chamar com o tipo errado é barrado antes de rodar.",codigo:`function dobro(n: number): number {
  return n * 2;
}
dobro("4");`,destaque:[4],visual:{tipo:"erro",mensagem:"Argument of type 'string' is not assignable to parameter of type 'number'."}},{narracao:"Com vários parâmetros, cada um tem seu tipo. A arrow function segue a mesma regra.",codigo:`const somar = (a: number, b: number): number => a + b;
console.log(somar(2, 3));`,destaque:[1],saida:"5",visual:{tipo:"funcao",nome:"somar",entradas:["2","3"],saida:"5"}}]},"ts-objetos":{curso:"TypeScript",titulo:"Interfaces e objetos",cor:"#3178c6",cenas:[{narracao:"Uma interface é o molde de um objeto: diz quais campos ele tem e de que tipo.",codigo:`interface Aluno {
  nome: string;
  idade: number;
}`,destaque:[1,2,3]},{narracao:"Um objeto do tipo Aluno precisa ter exatamente esses campos.",codigo:`interface Aluno {
  nome: string;
  idade: number;
}

const lia: Aluno = { nome: "Lia", idade: 14 };`,destaque:[6],visual:{tipo:"caixas",itens:[{nome:"lia.nome",valor:'"Lia"',tipo:"string"},{nome:"lia.idade",valor:"14",tipo:"number"}]}},{narracao:"Esqueceu um campo? O TypeScript aponta na hora.",codigo:`interface Aluno {
  nome: string;
  idade: number;
}

const bia: Aluno = { nome: "Bia" };`,destaque:[6],visual:{tipo:"erro",mensagem:"Property 'idade' is missing in type '{ nome: string; }'."}},{narracao:"O ponto de interrogação torna um campo opcional.",codigo:`interface Aluno {
  nome: string;
  idade: number;
  apelido?: string;
}

const lia: Aluno = { nome: "Lia", idade: 14 };`,destaque:[4]},{narracao:"Com o molde, o editor sabe os campos: acessar lia.nome é seguro.",codigo:`interface Aluno {
  nome: string;
  idade: number;
}

const lia: Aluno = { nome: "Lia", idade: 14 };
console.log(lia.nome + " tem " + lia.idade);`,destaque:[7],saida:"Lia tem 14"}]}};Object.assign(e,i,t,r,s,c,u);const l=6e3,m=Object.entries(e).map(([n,o])=>({id:n,curso:o.curso,titulo:o.titulo}));export{l as D,m as L,e as R};
