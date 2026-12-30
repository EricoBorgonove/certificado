# Aula 5: Funções

=== O que é uma função

Uma **função** é um bloco de código com nome, que você usa quando quiser. Você já usa várias: `prompt`, `Number` e `console.log` são funções prontas. Agora vai criar as suas.

```javascript
function mostrarCabecalho() {
  console.log("====================");
  console.log("  Boletim da turma");
  console.log("====================");
}

mostrarCabecalho();
console.log("Ana: 8.0");
mostrarCabecalho();
```

```text
====================
  Boletim da turma
====================
Ana: 8.0
====================
  Boletim da turma
====================
```

## Definir e chamar

- **Definir** é ensinar: `function`, o nome, os parênteses e o bloco entre chaves. Nada aparece na tela ainda.
- **Chamar** é usar: o nome com parênteses, `mostrarCabecalho()`.

Se você esquecer os parênteses na chamada, a função não é executada e nenhum erro aparece.

## Por que usar

- **Não repetir.** Se o cabeçalho mudar, você corrige em um lugar só.
- **Dividir o problema.** Várias funções pequenas são mais fáceis de entender do que um programa comprido.
- **Dar nome às ideias.** `calcularMedia` explica o que o código faz, sem precisar ler o bloco.

Por isso, prefira nomes com verbos: `calcularTotal`, `mostrarMenu`.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie uma função que mostra `Boas-vindas ao curso!` e chame-a duas vezes.

### 2. Fácil

Crie uma função que mostra uma linha de 20 traços. Use-a para colocar uma linha acima e outra abaixo da palavra `CARDÁPIO`.

### 3. Médio

Em que ordem as mensagens aparecem? Responda antes de executar.

```javascript
function primeira() {
  console.log("um");
}

function segunda() {
  console.log("dois");
}

segunda();
console.log("três");
primeira();
```

### 4. Difícil

Crie uma função que mostra uma linha de 10 sinais de igual e outra que mostra um cartão com o nome `Ana` entre duas linhas. A segunda deve usar a primeira. Mostre dois cartões.

### 5. Muito difícil

Crie um programa com menu: `1` mostra uma saudação, `2` faz uma contagem de 3 a 1 e `0` sai. O menu, a saudação e a contagem ficam cada um em sua função. Uma opção desconhecida mostra um aviso, e o menu volta até a pessoa sair.

=== Respostas: O que é uma função

## 1. Fácil

```javascript
function mostrarBoasVindas() {
  console.log("Boas-vindas ao curso!");
}

mostrarBoasVindas();
mostrarBoasVindas();
```

```text
Boas-vindas ao curso!
Boas-vindas ao curso!
```

## 2. Fácil

```javascript
function mostrarLinha() {
  console.log("-".repeat(20));
}

mostrarLinha();
console.log("CARDÁPIO");
mostrarLinha();
```

```text
--------------------
CARDÁPIO
--------------------
```

## 3. Médio

```javascript
function primeira() {
  console.log("um");
}

function segunda() {
  console.log("dois");
}

segunda();
console.log("três");
primeira();
```

```text
dois
três
um
```

O que vale é a ordem das **chamadas**, não a das definições.

## 4. Difícil

```javascript
function mostrarLinha() {
  console.log("=".repeat(10));
}

function mostrarCartao() {
  mostrarLinha();
  console.log("Ana");
  mostrarLinha();
}

mostrarCartao();
mostrarCartao();
```

```text
==========
Ana
==========
==========
Ana
==========
```

## 5. Muito difícil

```javascript
function mostrarMenu() {
  console.log("1. Saudação  2. Contagem  0. Sair");
}

function saudar() {
  console.log("Olá!");
}

function contar() {
  for (let numero = 3; numero >= 1; numero--) {
    console.log(numero);
  }
}

while (true) {
  mostrarMenu();
  const opcao = prompt("Opção:");
  if (opcao === "0") {
    break;
  } else if (opcao === "1") {
    saudar();
  } else if (opcao === "2") {
    contar();
  } else {
    console.log("Opção desconhecida");
  }
}
```

```text
1. Saudação  2. Contagem  0. Sair
Opção: 2
3
2
1
1. Saudação  2. Contagem  0. Sair
Opção: 9
Opção desconhecida
1. Saudação  2. Contagem  0. Sair
Opção: 0
```

Repare como o laço principal fica fácil de ler: os nomes das funções contam a história.

=== Parâmetros e retorno

## Parâmetros: o que a função recebe

```javascript
function saudar(nome) {
  console.log(`Olá, ${nome}!`);
}

saudar("Ana");
saudar("Bruno");
```

```text
Olá, Ana!
Olá, Bruno!
```

`nome` é o **parâmetro**: uma variável que recebe o valor na hora da chamada. Para mais de um, separe com vírgulas.

## Retorno: o que a função entrega

```javascript
function calcularMedia(nota1, nota2) {
  return (nota1 + nota2) / 2;
}

const media = calcularMedia(7, 9);
console.log(`Média: ${media}`);
```

```text
Média: 8
```

`return` entrega o resultado a quem chamou, que pode guardá-lo em uma variável. É a entrada, o processamento e a saída da aula 1 outra vez, agora dentro da função.

## Retornar não é mostrar

`console.log` mostra um valor para a pessoa. `return` entrega um valor para o programa. Uma função sem `return` entrega `undefined`, que quer dizer "não definido":

```javascript
function mostrarDobro(numero) {
  console.log(numero * 2);
}

const resultado = mostrarDobro(5);
console.log(resultado);
```

```text
10
undefined
```

Prefira retornar. Assim, o mesmo cálculo serve para mostrar na tela, somar ou comparar.

## O return encerra a função

Nada depois dele é executado. Isso permite escrever decisões curtas:

```javascript
function situacao(media) {
  if (media >= 6) {
    return "Aprovado";
  }
  if (media >= 4) {
    return "Recuperação";
  }
  return "Reprovado";
}

console.log(situacao(8));
console.log(situacao(5));
console.log(situacao(2));
```

```text
Aprovado
Recuperação
Reprovado
```

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie a função `triplo`, que recebe um número e retorna o triplo dele.

### 2. Fácil

Crie a função `calcularTroco`, que recebe o preço e o valor pago e retorna o troco. Se o valor pago não for suficiente, retorne 0.

### 3. Médio

Crie a função `contarVogais`, que recebe uma palavra em letras minúsculas e sem acentos e retorna quantas vogais ela tem. Dica: `"aeiou".includes(letra)` diz se a letra é uma vogal.

### 4. Difícil

Crie a função `ehPrimo`, que recebe um número e retorna `true` ou `false`. Use-a para mostrar os primos até 20. Lembre-se de que 1 não é primo.

### 5. Muito difícil

Simplifique frações. Crie a função `mdc`, com o algoritmo de Euclides da aula 1, e a função `simplificar`, que recebe o numerador e o denominador e retorna o texto da fração simplificada. Para 18 e 24, o texto é `3/4`.

=== Respostas: Parâmetros e retorno

## 1. Fácil

```javascript
function triplo(numero) {
  return numero * 3;
}

console.log(triplo(7));
```

```text
21
```

## 2. Fácil

```javascript
function calcularTroco(preco, pago) {
  if (pago < preco) {
    return 0;
  }
  return pago - preco;
}

console.log(calcularTroco(35, 50));
console.log(calcularTroco(35, 20));
```

```text
15
0
```

## 3. Médio

```javascript
function contarVogais(palavra) {
  let quantidade = 0;
  for (const letra of palavra) {
    if ("aeiou".includes(letra)) {
      quantidade += 1;
    }
  }
  return quantidade;
}

console.log(contarVogais("programa"));
console.log(contarVogais("sol"));
```

```text
3
1
```

## 4. Difícil

```javascript
function ehPrimo(numero) {
  if (numero < 2) {
    return false;
  }
  for (let divisor = 2; divisor < numero; divisor++) {
    if (numero % divisor === 0) {
      return false;
    }
  }
  return true;
}

for (let numero = 1; numero <= 20; numero++) {
  if (ehPrimo(numero)) {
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
```

O `return` encerra a função na hora. Por isso, não é preciso `break` nem uma variável auxiliar.

## 5. Muito difícil

```javascript
function mdc(a, b) {
  while (b !== 0) {
    const resto = a % b;
    a = b;
    b = resto;
  }
  return a;
}

function simplificar(numerador, denominador) {
  const divisor = mdc(numerador, denominador);
  return `${numerador / divisor}/${denominador / divisor}`;
}

console.log(simplificar(18, 24));
console.log(simplificar(7, 13));
```

```text
3/4
7/13
```

Dividir em duas funções ajuda a testar: confira primeiro se `mdc(18, 24)` dá 6.

=== Valores padrão e variáveis locais

## Valor padrão

Um parâmetro pode ter um valor para quando ninguém informar outro:

```javascript
function aplicarDesconto(preco, percentual = 10) {
  return preco - preco * percentual / 100;
}

console.log(aplicarDesconto(200));
console.log(aplicarDesconto(200, 25));
```

```text
180
150
```

Os parâmetros com valor padrão ficam depois dos outros.

Cuidado: se faltar um valor que **não** tem padrão, o JavaScript não avisa. O parâmetro fica `undefined`, e a conta costuma virar `NaN`.

## O que acontece na função fica na função

As variáveis criadas dentro de uma função são **locais**: existem só enquanto ela é executada.

```javascript
function calcularTotal(preco, quantidade) {
  const total = preco * quantidade;
  return total;
}

console.log(calcularTotal(5, 3));
console.log(total);
```

```text
15
ReferenceError: total is not defined
```

Fora da função, `total` não existe. Isso é bom: duas funções podem usar o mesmo nome sem uma atrapalhar a outra.

## Regra prática

Tudo de que a função precisa **entra pelos parâmetros**, e o resultado **sai pelo return**. Funções assim são fáceis de testar e de usar em outro programa.

## Uma função pode chamar outra

```javascript
function calcularMedia(nota1, nota2) {
  return (nota1 + nota2) / 2;
}

function foiAprovado(nota1, nota2) {
  return calcularMedia(nota1, nota2) >= 6;
}

console.log(foiAprovado(5, 8));
```

```text
true
```

## Outra forma de escrever

Em códigos de outras pessoas, você vai encontrar funções escritas com uma seta. Esta faz o mesmo que uma `function` com `return`:

```javascript
const dobro = (numero) => numero * 2;

console.log(dobro(8));
```

```text
16
```

Neste curso, usamos quase sempre `function`. Por enquanto, basta reconhecer a seta.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie a função `saudar`, que recebe um nome e uma saudação. Se a saudação não for informada, use `Olá`.

### 2. Fácil

O que aparece? Responda antes de executar.

```javascript
let x = 10;

function mudar() {
  let x = 5;
  console.log(x);
}

mudar();
console.log(x);
```

### 3. Médio

Crie a função `calcularFrete`, que recebe o peso e o valor por quilo, que é 4 quando não informado. O frete nunca é menor que 10.

### 4. Difícil

Crie a função `potencia`, que recebe a base e o expoente, com expoente padrão 2, sem usar o operador `**`. Teste também com expoente 0, que sempre dá 1.

### 5. Muito difícil

Crie a função `calcularParcela`, que recebe o total, o número de parcelas (padrão 1) e o juro por parcela em porcentagem (padrão 2). Até 3 parcelas não há juros. Acima disso, soma-se ao total o juro vezes o número de parcelas. Para R$ 600 em 6 vezes, a parcela é R$ 112.

=== Respostas: Valores padrão e variáveis locais

## 1. Fácil

```javascript
function saudar(nome, saudacao = "Olá") {
  console.log(`${saudacao}, ${nome}!`);
}

saudar("Ana");
saudar("Bruno", "Bom dia");
```

```text
Olá, Ana!
Bom dia, Bruno!
```

## 2. Fácil

```javascript
let x = 10;

function mudar() {
  let x = 5;
  console.log(x);
}

mudar();
console.log(x);
```

```text
5
10
```

São duas variáveis diferentes com o mesmo nome. A de dentro da função é local e não altera a de fora.

## 3. Médio

```javascript
function calcularFrete(peso, valorPorQuilo = 4) {
  const frete = peso * valorPorQuilo;
  if (frete < 10) {
    return 10;
  }
  return frete;
}

console.log(calcularFrete(5));
console.log(calcularFrete(1));
console.log(calcularFrete(5, 6));
```

```text
20
10
30
```

## 4. Difícil

```javascript
function potencia(base, expoente = 2) {
  let resultado = 1;
  for (let vez = 1; vez <= expoente; vez++) {
    resultado *= base;
  }
  return resultado;
}

console.log(potencia(5));
console.log(potencia(2, 10));
console.log(potencia(7, 0));
```

```text
25
1024
1
```

Em uma multiplicação acumulada, o valor inicial é 1. Se fosse 0, o resultado seria sempre 0.

## 5. Muito difícil

```javascript
function calcularParcela(total, parcelas = 1, juros = 2) {
  if (parcelas > 3) {
    total = total + total * juros * parcelas / 100;
  }
  return total / parcelas;
}

console.log(calcularParcela(600).toFixed(2));
console.log(calcularParcela(600, 3).toFixed(2));
console.log(calcularParcela(600, 6).toFixed(2));
console.log(calcularParcela(600, 6, 0).toFixed(2));
```

```text
600.00
200.00
112.00
100.00
```

A função muda `total`, mas só a cópia local dela. Quem chamou continua com o valor original.

=== Exercícios da aula 5

## 1. Área

Crie a função `calcularArea(largura, altura)`, que retorna a área de um retângulo.

## 2. Par

Crie a função `ehPar(numero)`, que retorna `true` ou `false`. Use-a para mostrar os números pares de 1 a 10.

## 3. Temperatura

Crie a função `paraFahrenheit(celsius)`. A conta é: celsius vezes 9, dividido por 5, mais 32. Teste com 0, que dá 32, e com 100, que dá 212.

## 4. Maior de três

Crie a função `maiorDeTres(a, b, c)`, que retorna o maior dos três números, sem usar a função pronta `Math.max`.

## 5. Encontre o erro

Por que aparece `undefined`?

```javascript
function somar(a, b) {
  const resultado = a + b;
}

console.log(somar(2, 3));
```

=== Respostas da aula 5

## 1. Área

```javascript
function calcularArea(largura, altura) {
  return largura * altura;
}

console.log(calcularArea(4, 2.5));
```

```text
10
```

## 2. Par

```javascript
function ehPar(numero) {
  return numero % 2 === 0;
}

for (let numero = 1; numero <= 10; numero++) {
  if (ehPar(numero)) {
    console.log(numero);
  }
}
```

```text
2
4
6
8
10
```

A comparação já é `true` ou `false`; por isso, dá para retorná-la direto, sem `if`.

## 3. Temperatura

```javascript
function paraFahrenheit(celsius) {
  return celsius * 9 / 5 + 32;
}

console.log(paraFahrenheit(0));
console.log(paraFahrenheit(100));
```

```text
32
212
```

## 4. Maior de três

```javascript
function maiorDeTres(a, b, c) {
  let maior = a;
  if (b > maior) {
    maior = b;
  }
  if (c > maior) {
    maior = c;
  }
  return maior;
}

console.log(maiorDeTres(4, 9, 7));
```

```text
9
```

A ideia é supor que o primeiro é o maior e trocar sempre que aparecer um maior ainda. Ela vai voltar na aula de coleções.

## 5. Encontre o erro

A função calcula o resultado, mas não o entrega. Falta o `return`:

```javascript
function somar(a, b) {
  return a + b;
}

console.log(somar(2, 3));
```

```text
5
```
