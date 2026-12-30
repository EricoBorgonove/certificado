# Aula 2: Primeiros programas em JavaScript

=== Seu primeiro programa

O comando `console.log` mostra algo no console:

```javascript
console.log("Olá, mundo!");
console.log("Estou aprendendo a programar.");
```

```text
Olá, mundo!
Estou aprendendo a programar.
```

O texto fica entre aspas. As aspas não aparecem no resultado: elas só dizem ao JavaScript onde o texto começa e termina.

Cada comando termina com **ponto e vírgula**. O JavaScript costuma aceitar a falta dele, mas é um bom hábito usar sempre.

## A ordem importa

O JavaScript executa uma linha de cada vez, de cima para baixo, como na receita da aula 1.

## Comentários

Tudo o que vem depois de `//` é ignorado. Serve para deixar anotações para quem lê o código, inclusive você daqui a um mês:

```javascript
// Mostra o total de alunos nas duas turmas
console.log(20 + 15);
```

```text
35
```

## Erros são normais

Todo programador vê mensagens de erro todos os dias. Este programa tem um engano:

```javascript
console.log("Início");
consol.log("Fim");
```

```text
Início
ReferenceError: consol is not defined
```

Leia a mensagem com calma: ela diz o que aconteceu e, ao lado, em que linha. Aqui, o JavaScript não conhece o nome `consol`. O texto muda um pouco de um navegador para outro.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Mostre o seu nome em uma linha e a sua cidade em outra.

### 2. Fácil

Mostre o resultado de 12 + 30, deixando o computador fazer a conta. Escreva um comentário explicando o que o programa faz.

### 3. Médio

Há um erro em cada linha. Encontre os três.

```javascript
Console.log("Bom dia");
console.log("Tudo bem?);
console.log(Até logo);
```

### 4. Difícil

Mostre exatamente esta linha, com as aspas: `Ela disse: "Programar é legal!"`. Dica: um texto também pode ficar entre aspas simples.

### 5. Muito difícil

Desenhe uma moldura com o texto `Lógica 2027` bem no centro. A moldura tem 21 caracteres de largura e 5 linhas, contando as bordas.

=== Respostas: Seu primeiro programa

## 1. Fácil

```javascript
console.log("Carla");
console.log("Manaus");
```

```text
Carla
Manaus
```

## 2. Fácil

```javascript
// Soma os alunos das duas turmas
console.log(12 + 30);
```

```text
42
```

## 3. Médio

Na primeira linha, `Console` está com letra maiúscula. Na segunda, falta fechar as aspas. Na terceira, faltam as aspas do texto.

```javascript
console.log("Bom dia");
console.log("Tudo bem?");
console.log("Até logo");
```

```text
Bom dia
Tudo bem?
Até logo
```

## 4. Difícil

```javascript
console.log('Ela disse: "Programar é legal!"');
```

```text
Ela disse: "Programar é legal!"
```

Com aspas simples por fora, as duplas viram parte do texto.

## 5. Muito difícil

```javascript
console.log("+-------------------+");
console.log("|                   |");
console.log("|    Lógica 2027    |");
console.log("|                   |");
console.log("+-------------------+");
```

```text
+-------------------+
|                   |
|    Lógica 2027    |
|                   |
+-------------------+
```

Por dentro cabem 19 caracteres. O texto ocupa 11, sobram 8, e são 4 espaços de cada lado.

=== Variáveis

Uma **variável** é um nome que guarda um valor. Pense em uma caixa com etiqueta: a etiqueta é o nome, e o conteúdo é o valor.

```javascript
const nome = "Ana";
const idade = 20;
console.log(nome);
console.log(idade);
```

```text
Ana
20
```

O sinal `=` não quer dizer "é igual a". Ele quer dizer **guarde**: guarde o valor da direita no nome da esquerda.

## const ou let?

A palavra antes do nome cria a variável:

- `const`: o valor **não será trocado**.
- `let`: o valor **pode ser trocado** depois.

```javascript
let pontos = 10;
pontos = pontos + 5;
console.log(pontos);
```

```text
15
```

Repare que `let` aparece só na criação. Na matemática, `pontos = pontos + 5` não faria sentido. Aqui, o JavaScript primeiro calcula o lado direito (10 + 5) e depois guarda o resultado no mesmo nome. O valor antigo se perde.

Há um atalho para isso: `pontos += 5` faz a mesma coisa.

Tentar trocar o valor de uma `const` dá erro:

```javascript
const pontos = 10;
pontos = 15;
```

```text
TypeError: Assignment to constant variable.
```

Use `const` sempre que puder e `let` só quando o valor for mudar. Assim, o próprio JavaScript avisa se você trocar algo sem querer.

## Texto e variável na mesma linha

Troque as aspas por **crases** e coloque a variável dentro de `${ }`:

```javascript
const nome = "Ana";
const idade = 20;
console.log(`${nome} tem ${idade} anos.`);
```

```text
Ana tem 20 anos.
```

A crase é o acento grave, o mesmo de "à". Com aspas comuns, o `${nome}` apareceria escrito assim mesmo.

## Regras para os nomes

- Use letras, números e `_`, sem espaços.
- Quando houver mais de uma palavra, o costume em JavaScript é juntar tudo e pôr maiúscula a partir da segunda: `notaFinal`.
- Não comece com número: `nota1` pode, `1nota` não pode.
- Maiúsculas e minúsculas são diferentes: `Nota` e `nota` são duas variáveis.
- Escolha nomes que expliquem o conteúdo. `precoTotal` ajuda; `x` não ajuda.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Guarde o título e o número de páginas de um livro em duas variáveis. Mostre uma frase com as duas.

### 2. Fácil

Comece com 10 pontos. Some 5, subtraia 3 e mostre o resultado, sempre na mesma variável.

### 3. Médio

Quais destes nomes de variável são aceitos? `2lugar`, `segundo_lugar`, `total geral`, `nota-final` e `Nota1`.

### 4. Difícil

Duas variáveis valem 10 e 20. Troque os valores entre elas sem escrever 10 nem 20 de novo.

### 5. Muito difícil

As variáveis `a`, `b` e `c` valem 1, 2 e 3. Faça uma rotação: `a` fica com o valor de `b`, `b` com o de `c` e `c` com o de `a`. Use só uma variável extra.

=== Respostas: Variáveis

## 1. Fácil

```javascript
const titulo = "Dom Casmurro";
const paginas = 256;
console.log(`${titulo} tem ${paginas} páginas.`);
```

```text
Dom Casmurro tem 256 páginas.
```

## 2. Fácil

```javascript
let pontos = 10;
pontos = pontos + 5;
pontos = pontos - 3;
console.log(pontos);
```

```text
12
```

## 3. Médio

São aceitos `segundo_lugar` e `Nota1`.

- `2lugar` começa com número.
- `total geral` tem espaço.
- `nota-final` tem um sinal de menos, que seria lido como uma subtração.

## 4. Difícil

```javascript
let a = 10;
let b = 20;
const reserva = a;
a = b;
b = reserva;
console.log(a);
console.log(b);
```

```text
20
10
```

Sem a variável `reserva`, o primeiro valor se perderia, como no teste de mesa da aula 1.

## 5. Muito difícil

```javascript
let a = 1;
let b = 2;
let c = 3;
const reserva = a;
a = b;
b = c;
c = reserva;
console.log(`${a} ${b} ${c}`);
```

```text
2 3 1
```

Só o primeiro valor precisa de reserva: cada um dos outros é copiado antes de ser substituído.

=== Tipos de dados

Cada valor tem um **tipo**, e o tipo define o que se pode fazer com ele. Estes são os três básicos:

- `string`: texto, sempre entre aspas, como `"Manaus"`.
- `number`: número, inteiro ou com casas decimais, como `42` e `7.5`. A separação é com **ponto**, não com vírgula.
- `boolean`: verdadeiro ou falso, escritos `true` e `false`.

O comando `typeof` diz o tipo:

```javascript
console.log(typeof "Manaus");
console.log(typeof 42);
console.log(typeof 7.5);
console.log(typeof true);
```

```text
string
number
number
boolean
```

## Número ou texto?

`5` é um número. `"5"` é um texto que por acaso tem um algarismo. O mesmo sinal faz coisas diferentes com cada um:

```javascript
console.log(5 + 5);
console.log("5" + "5");
```

```text
10
55
```

Com números, `+` soma. Com textos, `+` junta.

## Misturar não dá erro, e isso é um perigo

```javascript
console.log("5" + 5);
console.log("5" - 2);
```

```text
55
3
```

Quando há um texto, o `+` junta. Já o `-` só existe para números, então o JavaScript converte o texto sozinho. Como não aparece nenhum erro, o programa segue com um resultado que você não esperava. Por isso, converta sempre por conta própria.

## Converter

- `Number("7.5")` transforma o texto em número.
- `String(5)` transforma em texto.

```javascript
console.log(Number("5") + 5);
console.log(Number("cinco"));
```

```text
10
NaN
```

`NaN` quer dizer "não é um número". Quando ele aparece, alguma conversão deu errado.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Qual é o tipo de cada valor: `"10"`, `10`, `10.5` e `true`? Responda antes de conferir no programa.

### 2. Fácil

A variável `texto` guarda `"25"`. Converta para número, some 5 e mostre 30.

### 3. Médio

O que aparece em cada linha? Responda antes de executar.

```javascript
console.log("3" + "4");
console.log(3 + 4);
console.log(Number("3") + 4);
console.log("3 + 4");
```

### 4. Difícil

Este programa deveria mostrar 10. O que acontece, e por quê? Corrija.

```javascript
const dias = "7";
console.log(dias + 3);
```

### 5. Muito difícil

As variáveis `a` e `b` guardam os textos `"12"` e `"3.5"`. Sem digitar outros números, mostre três linhas: os textos juntos (`123.5`), a soma (`15.5`) e a frase `A soma é 15.5`.

=== Respostas: Tipos de dados

## 1. Fácil

```javascript
console.log(typeof "10");
console.log(typeof 10);
console.log(typeof 10.5);
console.log(typeof true);
```

```text
string
number
number
boolean
```

## 2. Fácil

```javascript
const texto = "25";
console.log(Number(texto) + 5);
```

```text
30
```

## 3. Médio

```javascript
console.log("3" + "4");
console.log(3 + 4);
console.log(Number("3") + 4);
console.log("3 + 4");
```

```text
34
7
7
3 + 4
```

Na última linha, a conta está entre aspas. Ela é só um texto, e nada é calculado.

## 4. Difícil

Aparece `73`, sem nenhum erro: `dias` guarda um texto, então o `+` junta em vez de somar. Com a conversão, funciona:

```javascript
const dias = "7";
console.log(Number(dias) + 3);
```

```text
10
```

## 5. Muito difícil

```javascript
const a = "12";
const b = "3.5";
const soma = Number(a) + Number(b);
console.log(a + b);
console.log(soma);
console.log(`A soma é ${soma}`);
```

```text
123.5
15.5
A soma é 15.5
```

`Number` serve para inteiros e para valores com casas decimais.

=== Conversar com o usuário

O comando `prompt` abre uma janelinha com uma pergunta, espera a pessoa digitar e entrega o que foi digitado:

```javascript
const nome = prompt("Qual é o seu nome?");
console.log(`Boas-vindas, ${nome}!`);
```

```text
Qual é o seu nome? Carla
Boas-vindas, Carla!
```

Neste exemplo, `Carla` foi digitado por quem usou o programa. Daqui em diante, os resultados mostram a pergunta e a resposta juntas, para você acompanhar. No navegador, a pergunta fica na janelinha, e só o que vem do `console.log` aparece no console.

## O prompt sempre entrega texto

Este é o engano mais comum de quem começa. Mesmo que a pessoa digite um número, ele chega como texto. Para fazer contas, converta:

```javascript
const ano = Number(prompt("Em que ano você nasceu?"));
const idade = 2027 - ano;
console.log(`Em 2027 você completa ${idade} anos.`);
```

```text
Em que ano você nasceu? 2005
Em 2027 você completa 22 anos.
```

## Entrada, processamento e saída, agora de verdade

```javascript
// Entrada
const nota1 = Number(prompt("Primeira nota:"));
const nota2 = Number(prompt("Segunda nota:"));

// Processamento
const media = (nota1 + nota2) / 2;

// Saída
console.log(`Média: ${media}`);
```

```text
Primeira nota: 7.5
Segunda nota: 9
Média: 8.25
```

É o mesmo algoritmo da aula 1. Se a pessoa digitar `7,5` com vírgula, a média vira `NaN`, porque o JavaScript espera o ponto.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Pergunte a comida favorita da pessoa e responda com ela na frase.

### 2. Fácil

Peça um número inteiro e mostre o número que vem depois dele.

### 3. Médio

Peça a largura e a altura de um terreno. Mostre a área e o perímetro. O sinal de multiplicação é `*`.

### 4. Difícil

Calcule o custo de uma viagem. Peça a distância, quantos quilômetros o carro faz por litro e o preço do litro. Com 120 km, 10 km por litro e R$ 6, o custo é 72.

### 5. Muito difícil

Calcule uma média ponderada. Peça três notas; a primeira tem peso 2, a segunda tem peso 3 e a terceira tem peso 5. Com 6, 8 e 9, a média é 8.1.

=== Respostas: Conversar com o usuário

## 1. Fácil

```javascript
const comida = prompt("Qual é a sua comida favorita?");
console.log(`Eu também gosto de ${comida}!`);
```

```text
Qual é a sua comida favorita? tacacá
Eu também gosto de tacacá!
```

## 2. Fácil

```javascript
const numero = Number(prompt("Número:"));
console.log(numero + 1);
```

```text
Número: 41
42
```

## 3. Médio

```javascript
const largura = Number(prompt("Largura:"));
const altura = Number(prompt("Altura:"));
const area = largura * altura;
const perimetro = largura + altura + largura + altura;
console.log(`Área: ${area}`);
console.log(`Perímetro: ${perimetro}`);
```

```text
Largura: 10
Altura: 25
Área: 250
Perímetro: 70
```

## 4. Difícil

```javascript
const distancia = Number(prompt("Distância em km:"));
const consumo = Number(prompt("Km por litro:"));
const preco = Number(prompt("Preço do litro:"));
const litros = distancia / consumo;
console.log(`Custo: R$ ${litros * preco}`);
```

```text
Distância em km: 120
Km por litro: 10
Preço do litro: 6
Custo: R$ 72
```

## 5. Muito difícil

```javascript
const nota1 = Number(prompt("Nota 1:"));
const nota2 = Number(prompt("Nota 2:"));
const nota3 = Number(prompt("Nota 3:"));
const media = (nota1 * 2 + nota2 * 3 + nota3 * 5) / 10;
console.log(`Média: ${media}`);
```

```text
Nota 1: 6
Nota 2: 8
Nota 3: 9
Média: 8.1
```

Cada nota é multiplicada pelo seu peso, e a soma é dividida pela soma dos pesos: 2 + 3 + 5 = 10.

=== Contas e operadores

- `+` soma e `-` subtrai.
- `*` multiplica.
- `/` divide.
- `%` dá o **resto** da divisão.
- `**` eleva a uma potência.
- `Math.floor( )` fica só com a parte inteira de um número positivo.

```javascript
console.log(10 / 4);
console.log(Math.floor(10 / 4));
console.log(10 % 4);
console.log(2 ** 3);
```

```text
2.5
2
2
8
```

## Para que serve o resto

O resto é mais útil do que parece. Um número é par quando o resto da divisão por 2 é zero. Ele também ajuda a separar horas e minutos:

```javascript
const total = 135;
const horas = Math.floor(total / 60);
const minutos = total % 60;
console.log(`${total} minutos são ${horas} h e ${minutos} min.`);
```

```text
135 minutos são 2 h e 15 min.
```

## Quem é calculado primeiro

Vale a regra da matemática: primeiro as potências, depois multiplicação e divisão, por fim soma e subtração. Os parênteses mudam a ordem:

```javascript
console.log(7 + 9 / 2);
console.log((7 + 9) / 2);
```

```text
11.5
8
```

Na dúvida, use parênteses.

## Casas decimais

Para mostrar um valor com duas casas, use `.toFixed(2)`:

```javascript
const conta = 100;
const pessoas = 3;
const parte = conta / pessoas;
console.log(`Cada um paga R$ ${parte.toFixed(2)}`);
```

```text
Cada um paga R$ 33.33
```

O `toFixed` entrega um **texto**. Use-o só na hora de mostrar, depois de terminar as contas.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Divida 17 balas entre 5 crianças. Mostre quantas cada uma recebe e quantas sobram.

### 2. Fácil

Uma conta de R$ 80 tem 10% de serviço. Mostre o total com duas casas decimais.

### 3. Médio

Peça um tempo em segundos e mostre em horas, minutos e segundos. Para 3725, a resposta é 1 h, 2 min e 5 s.

### 4. Difícil

Escreva em código o caixa eletrônico da aula 1: peça um valor múltiplo de 10 e mostre quantas notas de 50, 20 e 10 entregar, com o menor número de notas.

### 5. Muito difícil

Peça um número de três algarismos e mostre-o ao contrário, usando só contas. Para 472, a resposta é 274.

=== Respostas: Contas e operadores

## 1. Fácil

```javascript
console.log(Math.floor(17 / 5));
console.log(17 % 5);
```

```text
3
2
```

## 2. Fácil

```javascript
const conta = 80;
const total = conta + conta * 10 / 100;
console.log(`Total: R$ ${total.toFixed(2)}`);
```

```text
Total: R$ 88.00
```

## 3. Médio

```javascript
const total = Number(prompt("Segundos:"));
const horas = Math.floor(total / 3600);
const resto = total % 3600;
const minutos = Math.floor(resto / 60);
const segundos = resto % 60;
console.log(`${horas} h, ${minutos} min e ${segundos} s`);
```

```text
Segundos: 3725
1 h, 2 min e 5 s
```

## 4. Difícil

```javascript
const valor = Number(prompt("Valor:"));
const notas50 = Math.floor(valor / 50);
const resto = valor % 50;
const notas20 = Math.floor(resto / 20);
const notas10 = Math.floor(resto % 20 / 10);
console.log(`50: ${notas50}`);
console.log(`20: ${notas20}`);
console.log(`10: ${notas10}`);
```

```text
Valor: 280
50: 5
20: 1
10: 1
```

## 5. Muito difícil

```javascript
const numero = Number(prompt("Número:"));
const centena = Math.floor(numero / 100);
const dezena = Math.floor(numero / 10) % 10;
const unidade = numero % 10;
console.log(unidade * 100 + dezena * 10 + centena);
```

```text
Número: 472
274
```

O resto da divisão por 10 é sempre o último algarismo. Dividir por 10 e ficar com a parte inteira joga esse algarismo fora.

=== Exercícios da aula 2

Agora é no JavaScript. Antes de escrever o código, pense: qual é a entrada, o processamento e a saída?

## 1. Apresentação

Pergunte o nome e a cidade da pessoa e mostre uma frase com os dois, como `Carla mora em Manaus.`

## 2. Dobro e metade

Peça um número e mostre o dobro e a metade dele.

## 3. Troco

Peça o preço de um produto e o valor pago. Mostre o troco com duas casas decimais.

## 4. Semanas e dias

Peça uma quantidade de dias e mostre quantas semanas completas e quantos dias restantes ela tem. Para 17 dias, a resposta é 2 semanas e 3 dias.

## 5. Encontre o erro

Este programa deveria mostrar 30 quando a pessoa digita 10 e 20, mas mostra 1020. Por quê? Corrija.

```javascript
const a = prompt("Primeiro número:");
const b = prompt("Segundo número:");
console.log(a + b);
```

=== Respostas da aula 2

Existe mais de uma solução certa. Se a sua mostra o resultado esperado, ela vale.

## 1. Apresentação

```javascript
const nome = prompt("Nome:");
const cidade = prompt("Cidade:");
console.log(`${nome} mora em ${cidade}.`);
```

```text
Nome: Carla
Cidade: Manaus
Carla mora em Manaus.
```

## 2. Dobro e metade

```javascript
const numero = Number(prompt("Número:"));
console.log(`Dobro: ${numero * 2}`);
console.log(`Metade: ${numero / 2}`);
```

```text
Número: 9
Dobro: 18
Metade: 4.5
```

## 3. Troco

```javascript
const preco = Number(prompt("Preço:"));
const pago = Number(prompt("Valor pago:"));
const troco = pago - preco;
console.log(`Troco: R$ ${troco.toFixed(2)}`);
```

```text
Preço: 37.90
Valor pago: 50
Troco: R$ 12.10
```

## 4. Semanas e dias

```javascript
const dias = Number(prompt("Dias:"));
const semanas = Math.floor(dias / 7);
const resto = dias % 7;
console.log(`${semanas} semanas e ${resto} dias`);
```

```text
Dias: 17
2 semanas e 3 dias
```

## 5. Encontre o erro

O `prompt` entrega textos, e `+` com textos junta em vez de somar. Falta converter:

```javascript
const a = Number(prompt("Primeiro número:"));
const b = Number(prompt("Segundo número:"));
console.log(a + b);
```

```text
Primeiro número: 10
Segundo número: 20
30
```
