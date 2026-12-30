# Aula 4: Repetições

=== Repetir com while

`while` quer dizer **enquanto**. O bloco se repete enquanto a condição for verdadeira:

```javascript
let contador = 1;
while (contador <= 3) {
  console.log(`Volta ${contador}`);
  contador += 1;
}
console.log("Acabou");
```

```text
Volta 1
Volta 2
Volta 3
Acabou
```

Uma estrutura que repete se chama **laço**, ou *loop*. O contador é criado com `let`, porque o valor muda.

## Teste de mesa

1. `contador` vale 1. 1 é menor ou igual a 3? Sim. Mostra e passa para 2.
2. Vale 2. Sim. Mostra e passa para 3.
3. Vale 3. Sim. Mostra e passa para 4.
4. Vale 4. Não. O laço termina.

## O laço infinito

Se você esquecer `contador += 1`, o contador vale 1 para sempre e o programa nunca para. No navegador, a página trava. Quando acontecer, feche a aba e abra outra.

> Todo `while` precisa de algo, dentro dele, que um dia torne a condição falsa.

## Quando usar

O `while` é ideal quando você **não sabe quantas vezes** vai repetir. Por exemplo, insistir até a resposta ser válida:

```javascript
let nota = Number(prompt("Nota de 0 a 10:"));
while (nota < 0 || nota > 10) {
  console.log("Nota inválida.");
  nota = Number(prompt("Nota de 0 a 10:"));
}
console.log(`Nota registrada: ${nota}`);
```

```text
Nota de 0 a 10: 15
Nota inválida.
Nota de 0 a 10: 8
Nota registrada: 8
```

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Mostre os números de 1 a 5 usando `while`.

### 2. Fácil

Conte de 10 até 0, de 2 em 2.

### 3. Médio

Peça uma senha até a pessoa digitar `abacaxi`. Só então mostre `Entrou`.

### 4. Difícil

Você investe R$ 1.000, e o valor cresce 10% por ano. Em quantos anos ele chega a pelo menos R$ 2.000?

### 5. Muito difícil

Peça um número inteiro maior que zero e siga esta regra: se ele for par, divida por 2; se for ímpar, multiplique por 3 e some 1. Repita até chegar a 1 e mostre quantos passos foram necessários. Para 6, são 8 passos.

=== Respostas: Repetir com while

## 1. Fácil

```javascript
let numero = 1;
while (numero <= 5) {
  console.log(numero);
  numero += 1;
}
```

```text
1
2
3
4
5
```

## 2. Fácil

```javascript
let numero = 10;
while (numero >= 0) {
  console.log(numero);
  numero -= 2;
}
```

```text
10
8
6
4
2
0
```

`numero -= 2` é o atalho de `numero = numero - 2`.

## 3. Médio

```javascript
let senha = prompt("Senha:");
while (senha !== "abacaxi") {
  console.log("Senha errada.");
  senha = prompt("Senha:");
}
console.log("Entrou");
```

```text
Senha: banana
Senha errada.
Senha: abacaxi
Entrou
```

## 4. Difícil

```javascript
let valor = 1000;
let anos = 0;
while (valor < 2000) {
  valor = valor + valor * 10 / 100;
  anos += 1;
}
console.log(`${anos} anos: R$ ${valor.toFixed(2)}`);
```

```text
8 anos: R$ 2143.59
```

Não são 10 anos, porque cada ano rende também sobre o rendimento dos anteriores.

## 5. Muito difícil

```javascript
let numero = Number(prompt("Número:"));
let passos = 0;
while (numero !== 1) {
  if (numero % 2 === 0) {
    numero = numero / 2;
  } else {
    numero = numero * 3 + 1;
  }
  passos += 1;
}
console.log(`${passos} passos`);
```

```text
Número: 6
8 passos
```

Este é o problema de Collatz. Ninguém conseguiu provar até hoje que ele chega a 1 com qualquer número.

=== Repetir com for

Quando você **sabe quantas vezes** quer repetir, o `for` é mais prático. Ele junta em uma linha tudo o que controla o contador:

```javascript
for (let numero = 1; numero <= 5; numero++) {
  console.log(numero);
}
```

```text
1
2
3
4
5
```

São três partes, separadas por ponto e vírgula:

1. `let numero = 1`: o começo, executado uma vez.
2. `numero <= 5`: a condição para continuar, testada antes de cada volta.
3. `numero++`: o que acontece no fim de cada volta. É o atalho de `numero += 1`.

## Escolher o passo

- `numero += 2` avança de 2 em 2.
- `numero--` conta para trás, de 1 em 1.

```javascript
for (let segundo = 3; segundo >= 1; segundo--) {
  console.log(segundo);
}
console.log("Já!");
```

```text
3
2
1
Já!
```

Para contar para trás, a condição também muda: agora é `>=`.

## A tabuada

```javascript
const numero = 7;
for (let vez = 1; vez <= 10; vez++) {
  console.log(`${numero} x ${vez} = ${numero * vez}`);
}
```

```text
7 x 1 = 7
7 x 2 = 14
7 x 3 = 21
7 x 4 = 28
7 x 5 = 35
7 x 6 = 42
7 x 7 = 49
7 x 8 = 56
7 x 9 = 63
7 x 10 = 70
```

Sem o laço, seriam dez linhas de `console.log` quase iguais.

## Percorrer um texto com for...of

Outra forma do `for` passa por cada letra, sem contador:

```javascript
for (const letra of "sol") {
  console.log(letra);
}
```

```text
s
o
l
```

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Mostre `Vou aprender a programar` 3 vezes, com um laço.

### 2. Fácil

Mostre os múltiplos de 3, de 3 até 15.

### 3. Médio

Peça um número e mostre a tabuada dele de trás para a frente, do 5 ao 1.

### 4. Difícil

Peça a altura e desenhe um triângulo de asteriscos: 1 na primeira linha, 2 na segunda e assim por diante. Dica: `"*".repeat(3)` resulta em `***`.

### 5. Muito difícil

Mostre os números de 1 a 15, com três trocas: no lugar dos múltiplos de 3, mostre `Fizz`; no lugar dos múltiplos de 5, `Buzz`; no lugar dos múltiplos dos dois, `FizzBuzz`.

=== Respostas: Repetir com for

## 1. Fácil

```javascript
for (let vez = 1; vez <= 3; vez++) {
  console.log("Vou aprender a programar");
}
```

```text
Vou aprender a programar
Vou aprender a programar
Vou aprender a programar
```

## 2. Fácil

```javascript
for (let numero = 3; numero <= 15; numero += 3) {
  console.log(numero);
}
```

```text
3
6
9
12
15
```

## 3. Médio

```javascript
const numero = Number(prompt("Número:"));
for (let vez = 5; vez >= 1; vez--) {
  console.log(`${numero} x ${vez} = ${numero * vez}`);
}
```

```text
Número: 4
4 x 5 = 20
4 x 4 = 16
4 x 3 = 12
4 x 2 = 8
4 x 1 = 4
```

## 4. Difícil

```javascript
const altura = Number(prompt("Altura:"));
for (let linha = 1; linha <= altura; linha++) {
  console.log("*".repeat(linha));
}
```

```text
Altura: 4
*
**
***
****
```

## 5. Muito difícil

```javascript
for (let numero = 1; numero <= 15; numero++) {
  if (numero % 3 === 0 && numero % 5 === 0) {
    console.log("FizzBuzz");
  } else if (numero % 3 === 0) {
    console.log("Fizz");
  } else if (numero % 5 === 0) {
    console.log("Buzz");
  } else {
    console.log(numero);
  }
}
```

```text
1
2
Fizz
4
Buzz
Fizz
7
8
Fizz
Buzz
11
Fizz
13
14
FizzBuzz
```

A condição dos dois juntos vem primeiro. Se ficasse por último, o 15 pararia em `Fizz`. Este exercício é famoso em entrevistas de emprego.

=== Contar e acumular

Dois padrões aparecem em quase todo programa com repetição.

## Acumulador: somar aos poucos

Crie a variável com zero **antes** do laço e some um valor a cada volta:

```javascript
let total = 0;
for (let dia = 1; dia <= 3; dia++) {
  const gasto = Number(prompt(`Gasto do dia ${dia}:`));
  total += gasto;
}
console.log(`Total: R$ ${total.toFixed(2)}`);
```

```text
Gasto do dia 1: 20
Gasto do dia 2: 15.50
Gasto do dia 3: 30
Total: R$ 65.50
```

## Contador: contar o que interessa

Some 1 só quando a condição for verdadeira:

```javascript
let pares = 0;
for (let numero = 1; numero <= 10; numero++) {
  if (numero % 2 === 0) {
    pares += 1;
  }
}
console.log(`De 1 a 10 há ${pares} números pares.`);
```

```text
De 1 a 10 há 5 números pares.
```

Repare nas chaves: o `if` está dentro do `for`, e `pares += 1` está dentro do `if`.

## O engano clássico

```javascript
let total;
for (let numero = 1; numero <= 3; numero++) {
  total = 0;
  total += numero;
}
console.log(total);
```

```text
3
```

A soma de 1, 2 e 3 deveria ser 6. Como `total = 0` está **dentro** do laço, a soma é zerada a cada volta, e só o último número sobra. O valor inicial fica antes do laço.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Some todos os números de 1 a 100 e mostre o total.

### 2. Fácil

Quantos múltiplos de 7 existem de 1 a 100?

### 3. Médio

Peça 4 números. Mostre quantos são negativos e a soma dos positivos.

### 4. Difícil

Peça 5 temperaturas e mostre a maior e a menor. Cuidado: o programa precisa funcionar mesmo que todas sejam negativas.

### 5. Muito difícil

Na sequência de Fibonacci, os dois primeiros números são 1 e 1, e cada um dos seguintes é a soma dos dois anteriores. Mostre os 10 primeiros.

=== Respostas: Contar e acumular

## 1. Fácil

```javascript
let total = 0;
for (let numero = 1; numero <= 100; numero++) {
  total += numero;
}
console.log(total);
```

```text
5050
```

## 2. Fácil

```javascript
let quantidade = 0;
for (let numero = 1; numero <= 100; numero++) {
  if (numero % 7 === 0) {
    quantidade += 1;
  }
}
console.log(quantidade);
```

```text
14
```

## 3. Médio

```javascript
let negativos = 0;
let soma = 0;
for (let vez = 1; vez <= 4; vez++) {
  const numero = Number(prompt("Número:"));
  if (numero < 0) {
    negativos += 1;
  } else {
    soma += numero;
  }
}
console.log(`Negativos: ${negativos}`);
console.log(`Soma dos positivos: ${soma}`);
```

```text
Número: 5
Número: -2
Número: 8
Número: -1
Negativos: 2
Soma dos positivos: 13
```

## 4. Difícil

```javascript
const primeira = Number(prompt("Temperatura:"));
let maior = primeira;
let menor = primeira;
for (let vez = 1; vez <= 4; vez++) {
  const temperatura = Number(prompt("Temperatura:"));
  if (temperatura > maior) {
    maior = temperatura;
  }
  if (temperatura < menor) {
    menor = temperatura;
  }
}
console.log(`Maior: ${maior}`);
console.log(`Menor: ${menor}`);
```

```text
Temperatura: -3
Temperatura: -8
Temperatura: -1
Temperatura: -5
Temperatura: -4
Maior: -1
Menor: -8
```

Começar com `maior = 0` daria errado: nenhuma temperatura negativa passaria de zero. Por isso, o ponto de partida é a primeira temperatura.

## 5. Muito difícil

```javascript
let atual = 1;
let proximo = 1;
for (let vez = 1; vez <= 10; vez++) {
  console.log(atual);
  const soma = atual + proximo;
  atual = proximo;
  proximo = soma;
}
```

```text
1
1
2
3
5
8
13
21
34
55
```

Se travar, faça o teste de mesa das três primeiras voltas anotando `atual`, `proximo` e `soma`.

=== Parar antes e pular voltas

## break: sair do laço

`break` encerra a repetição na hora. Ele combina bem com `while (true)`, que repetiria para sempre:

```javascript
let total = 0;
while (true) {
  const texto = prompt("Preço (ou fim):");
  if (texto === "fim") {
    break;
  }
  total += Number(texto);
}
console.log(`Total: R$ ${total.toFixed(2)}`);
```

```text
Preço (ou fim): 10
Preço (ou fim): 5.50
Preço (ou fim): fim
Total: R$ 15.50
```

O teste vem **antes** da conversão. Se fosse depois, `Number("fim")` daria `NaN`, e o total também viraria `NaN`.

## continue: pular para a próxima volta

`continue` deixa de lado o resto do bloco e segue para a próxima volta:

```javascript
for (let numero = 1; numero <= 5; numero++) {
  if (numero === 3) {
    continue;
  }
  console.log(numero);
}
```

```text
1
2
4
5
```

## Um laço dentro do outro

Para cada volta do laço de fora, o de dentro faz todas as voltas dele:

```javascript
for (let linha = 1; linha <= 3; linha++) {
  for (let coluna = 1; coluna <= 2; coluna++) {
    console.log(`linha ${linha}, coluna ${coluna}`);
  }
}
```

```text
linha 1, coluna 1
linha 1, coluna 2
linha 2, coluna 1
linha 2, coluna 2
linha 3, coluna 1
linha 3, coluna 2
```

São 3 vezes 2, ou seja, 6 linhas no total.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Escreva um laço de 1 a 10 que para quando chega ao 4, sem mostrar o 4.

### 2. Fácil

Mostre os números de 1 a 10, pulando os múltiplos de 3 com `continue`.

### 3. Médio

Peça notas até a pessoa digitar `fim`. Depois, mostre quantas foram digitadas e a média. Se não houver nenhuma, avise.

### 4. Difícil

Mostre uma tabela com 3 linhas e 5 colunas em que cada valor é o número da linha vezes o da coluna. A segunda linha é `2 4 6 8 10`. Dica: monte cada linha em uma variável de texto.

### 5. Muito difícil

Mostre todos os números primos de 2 a 30. Um número é primo quando só pode ser dividido por 1 e por ele mesmo.

=== Respostas: Parar antes e pular voltas

## 1. Fácil

```javascript
for (let numero = 1; numero <= 10; numero++) {
  if (numero === 4) {
    break;
  }
  console.log(numero);
}
```

```text
1
2
3
```

## 2. Fácil

```javascript
for (let numero = 1; numero <= 10; numero++) {
  if (numero % 3 === 0) {
    continue;
  }
  console.log(numero);
}
```

```text
1
2
4
5
7
8
10
```

## 3. Médio

```javascript
let quantidade = 0;
let soma = 0;
while (true) {
  const texto = prompt("Nota (ou fim):");
  if (texto === "fim") {
    break;
  }
  soma += Number(texto);
  quantidade += 1;
}
if (quantidade === 0) {
  console.log("Nenhuma nota");
} else {
  console.log(`${quantidade} notas, média ${(soma / quantidade).toFixed(1)}`);
}
```

```text
Nota (ou fim): 7
Nota (ou fim): 9
Nota (ou fim): fim
2 notas, média 8.0
```

## 4. Difícil

```javascript
for (let linha = 1; linha <= 3; linha++) {
  let texto = "";
  for (let coluna = 1; coluna <= 5; coluna++) {
    texto += `${linha * coluna} `;
  }
  console.log(texto);
}
```

```text
1 2 3 4 5
2 4 6 8 10
3 6 9 12 15
```

A variável `texto` começa vazia a cada linha. É um acumulador, só que de texto.

## 5. Muito difícil

```javascript
for (let numero = 2; numero <= 30; numero++) {
  let primo = true;
  for (let divisor = 2; divisor < numero; divisor++) {
    if (numero % divisor === 0) {
      primo = false;
      break;
    }
  }
  if (primo) {
    console.log(numero);
  }
}
```

```text
2
3
5
7
11
13
17
19
23
29
```

O programa supõe que o número é primo até achar um divisor. O `break` sai só do laço de dentro.

=== Exercícios da aula 4

## 1. Contagem regressiva

Mostre os números de 10 a 1 e, no fim, `Feliz ano novo!`.

## 2. Soma até N

Peça um número N e mostre a soma de 1 até N. Para 5, a resposta é 15.

## 3. Média da turma

Pergunte quantos alunos há na turma, peça a nota de cada um e mostre a média.

## 4. Adivinhe o número

Guarde um número secreto em uma variável. Peça palpites até a pessoa acertar, dizendo se o número secreto é maior ou menor. No fim, mostre quantas tentativas foram usadas.

## 5. Encontre o erro

Este programa deveria mostrar 1, 2 e 3, mas nunca termina. Por quê? Responda sem executar, para não travar a página.

```javascript
let numero = 1;
while (numero <= 3) {
  console.log(numero);
}
numero += 1;
```

=== Respostas da aula 4

## 1. Contagem regressiva

```javascript
for (let numero = 10; numero >= 1; numero--) {
  console.log(numero);
}
console.log("Feliz ano novo!");
```

```text
10
9
8
7
6
5
4
3
2
1
Feliz ano novo!
```

## 2. Soma até N

```javascript
const n = Number(prompt("N:"));
let soma = 0;
for (let numero = 1; numero <= n; numero++) {
  soma += numero;
}
console.log(`Soma: ${soma}`);
```

```text
N: 5
Soma: 15
```

## 3. Média da turma

```javascript
const quantidade = Number(prompt("Quantos alunos?"));
let soma = 0;
for (let aluno = 1; aluno <= quantidade; aluno++) {
  soma += Number(prompt(`Nota do aluno ${aluno}:`));
}
if (quantidade > 0) {
  const media = soma / quantidade;
  console.log(`Média: ${media.toFixed(1)}`);
}
```

```text
Quantos alunos? 3
Nota do aluno 1: 7
Nota do aluno 2: 8
Nota do aluno 3: 6
Média: 7.0
```

O `if` evita dividir por zero quando a turma está vazia. Em JavaScript, essa divisão não dá erro: o resultado seria `NaN`.

## 4. Adivinhe o número

```javascript
const secreto = 37;
let tentativas = 0;
while (true) {
  const palpite = Number(prompt("Palpite:"));
  tentativas += 1;
  if (palpite === secreto) {
    break;
  }
  if (secreto > palpite) {
    console.log("É maior.");
  } else {
    console.log("É menor.");
  }
}
console.log(`Acertou em ${tentativas} tentativas!`);
```

```text
Palpite: 50
É menor.
Palpite: 30
É maior.
Palpite: 37
Acertou em 3 tentativas!
```

No navegador, as dicas podem só aparecer no console depois. Para vê-las na hora, troque `console.log` por `alert`, que mostra o texto em uma janelinha.

Para o computador sortear o número, troque a primeira linha por `const secreto = Math.floor(Math.random() * 100) + 1;`, que dá um número de 1 a 100.

## 5. Encontre o erro

`numero += 1` está depois da chave que fecha o `while`, ou seja, **fora** do laço. Dentro dele, `numero` vale sempre 1. O certo:

```javascript
let numero = 1;
while (numero <= 3) {
  console.log(numero);
  numero += 1;
}
```

```text
1
2
3
```
