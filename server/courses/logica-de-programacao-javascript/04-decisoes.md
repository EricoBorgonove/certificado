# Aula 3: Decisões

=== Verdadeiro ou falso

Até aqui, os programas faziam sempre a mesma coisa. Para decidir, o programa faz uma pergunta cuja resposta só pode ser **verdadeiro** (`true`) ou **falso** (`false`).

## Comparações

- `===` é igual a
- `!==` é diferente de
- `>` é maior que
- `<` é menor que
- `>=` é maior ou igual a
- `<=` é menor ou igual a

```javascript
const idade = 18;
console.log(idade >= 18);
console.log(idade === 20);
console.log(idade !== 20);
```

```text
true
false
true
```

## Um sinal de igual ou três?

- `idade = 18` **guarda** 18 em `idade`.
- `idade === 18` **pergunta** se `idade` vale 18.

Trocar um pelo outro é um engano muito comum.

Existe também o `==`, com dois sinais, que converte os valores antes de comparar e pode surpreender:

```javascript
console.log("5" == 5);
console.log("5" === 5);
```

```text
true
false
```

Com três sinais, um texto nunca é igual a um número. Use sempre `===` e `!==`.

## Textos também podem ser comparados

```javascript
console.log("sim" === "sim");
console.log("Sim" === "sim");
```

```text
true
false
```

Maiúsculas fazem diferença. Para não depender de como a pessoa digitou, passe tudo para minúsculas com `.toLowerCase()`:

```javascript
const resposta = "Sim";
console.log(resposta.toLowerCase() === "sim");
```

```text
true
```

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

O que aparece em cada linha? Responda antes de executar.

```javascript
console.log(5 > 3);
console.log(5 === 3);
console.log(5 !== 3);
console.log(5 <= 5);
```

### 2. Fácil

Peça a idade e mostre `true` se a pessoa tiver 18 anos ou mais, e `false` se não tiver.

### 3. Médio

Pergunte qual linguagem a pessoa está estudando e mostre se a resposta é `javascript`, sem se importar com maiúsculas e minúsculas.

### 4. Difícil

Peça um número. Na primeira linha, mostre se ele é múltiplo de 3; na segunda, se é múltiplo de 5.

### 5. Muito difícil

Peça um número de três algarismos e mostre se ele é igual de trás para a frente, como 363. Use só contas e uma comparação.

=== Respostas: Verdadeiro ou falso

## 1. Fácil

```javascript
console.log(5 > 3);
console.log(5 === 3);
console.log(5 !== 3);
console.log(5 <= 5);
```

```text
true
false
true
true
```

## 2. Fácil

```javascript
const idade = Number(prompt("Idade:"));
console.log(idade >= 18);
```

```text
Idade: 17
false
```

## 3. Médio

```javascript
const resposta = prompt("Linguagem:");
console.log(resposta.toLowerCase() === "javascript");
```

```text
Linguagem: JavaScript
true
```

## 4. Difícil

```javascript
const numero = Number(prompt("Número:"));
console.log(numero % 3 === 0);
console.log(numero % 5 === 0);
```

```text
Número: 9
true
false
```

Um número é múltiplo de outro quando o resto da divisão é zero.

## 5. Muito difícil

```javascript
const numero = Number(prompt("Número:"));
const primeiro = Math.floor(numero / 100);
const ultimo = numero % 10;
console.log(primeiro === ultimo);
```

```text
Número: 363
true
```

O algarismo do meio não importa: ele fica no mesmo lugar quando o número é invertido.

=== if e else

`if` quer dizer **se**. O bloco dele só é executado quando a condição é verdadeira. `else` quer dizer **senão**, e o bloco dele é executado quando a condição é falsa.

```javascript
const nota = Number(prompt("Nota:"));

if (nota >= 6) {
  console.log("Aprovado");
} else {
  console.log("Reprovado");
}

console.log("Fim");
```

```text
Nota: 7.5
Aprovado
Fim
```

## Parênteses e chaves

Repare em dois detalhes:

- A condição fica entre **parênteses**.
- O que pertence ao `if` e ao `else` fica entre **chaves**, `{` e `}`.

É pelas chaves que o JavaScript sabe o que está dentro do `if`. `console.log("Fim")` está fora delas; por isso, é executado sempre, com qualquer nota.

O recuo de dois espaços dentro das chaves não é obrigatório, mas mostra de relance o que está dentro de quê. Use sempre.

Se faltar uma chave, o programa nem começa: aparece um `SyntaxError`, que é um erro de escrita. Uma dica é abrir e fechar a chave na mesma hora e só depois escrever o que vai dentro.

## O else é opcional

Quando não há nada a fazer no caso contrário, use só o `if`:

```javascript
const total = 250;
if (total > 200) {
  console.log("Você ganhou frete grátis.");
}
console.log(`Total: R$ ${total}`);
```

```text
Você ganhou frete grátis.
Total: R$ 250
```

## Variáveis e chaves

Uma variável criada com `const` ou `let` dentro das chaves só existe ali dentro. Se você precisa dela depois, crie-a antes, com `let`:

```javascript
let preco = 100;
const estudante = true;
if (estudante) {
  preco = 50;
}
console.log(preco);
```

```text
50
```

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Peça um número. Mostre `Negativo` se ele for menor que zero e `Zero ou positivo` se não for.

### 2. Fácil

Guarde uma palavra secreta em uma variável e peça um palpite. Diga se a pessoa acertou.

### 3. Médio

A conta de água custa R$ 40 para até 10 metros cúbicos. Cada metro a mais custa R$ 5. Peça o consumo e mostre o valor. Para 14, a resposta é R$ 60.

### 4. Difícil

Peça dois números e mostre a diferença entre eles, sem nunca mostrar um valor negativo. A diferença entre 3 e 10 é 7, assim como entre 10 e 3.

### 5. Muito difícil

Peça a hora e o minuto em que um filme começa e a duração em minutos, menor que 24 horas. Mostre a que horas ele termina, mesmo que passe da meia-noite. Um filme de 95 minutos que começa às 22:50 termina às 0 h 25 min.

=== Respostas: if e else

## 1. Fácil

```javascript
const numero = Number(prompt("Número:"));
if (numero < 0) {
  console.log("Negativo");
} else {
  console.log("Zero ou positivo");
}
```

```text
Número: -4
Negativo
```

## 2. Fácil

```javascript
const secreta = "sol";
const palpite = prompt("Palpite:");
if (palpite === secreta) {
  console.log("Acertou!");
} else {
  console.log("Errou.");
}
```

```text
Palpite: lua
Errou.
```

## 3. Médio

```javascript
const consumo = Number(prompt("Consumo:"));
let valor = 40;
if (consumo > 10) {
  valor = 40 + (consumo - 10) * 5;
}
console.log(`R$ ${valor}`);
```

```text
Consumo: 14
R$ 60
```

## 4. Difícil

```javascript
const a = Number(prompt("Primeiro:"));
const b = Number(prompt("Segundo:"));
let diferenca = a - b;
if (diferenca < 0) {
  diferenca = -diferenca;
}
console.log(diferenca);
```

```text
Primeiro: 3
Segundo: 10
7
```

## 5. Muito difícil

```javascript
const hora = Number(prompt("Hora:"));
const minuto = Number(prompt("Minuto:"));
const duracao = Number(prompt("Duração:"));
let total = hora * 60 + minuto + duracao;
if (total >= 24 * 60) {
  total = total - 24 * 60;
}
console.log(`${Math.floor(total / 60)} h ${total % 60} min`);
```

```text
Hora: 22
Minuto: 50
Duração: 95
0 h 25 min
```

O truque é passar tudo para minutos, fazer a conta e só no fim voltar para horas.

=== Mais de dois caminhos com else if

Quando há três ou mais possibilidades, use `else if`, que quer dizer **senão, se**:

```javascript
const nota = 5.5;

if (nota >= 6) {
  console.log("Aprovado");
} else if (nota >= 4) {
  console.log("Recuperação");
} else {
  console.log("Reprovado");
}
```

```text
Recuperação
```

O JavaScript testa as condições de cima para baixo e executa **só a primeira verdadeira**. As outras são ignoradas, mesmo que também sejam verdadeiras.

## A ordem das condições importa

Veja o que acontece quando a condição mais ampla vem primeiro:

```javascript
const nota = 9;

if (nota >= 4) {
  console.log("Recuperação");
} else if (nota >= 6) {
  console.log("Aprovado");
}
```

```text
Recuperação
```

A nota 9 deveria dar aprovado. Mas 9 também é maior que 4, e essa pergunta foi feita antes. Com `>=`, comece pelo maior valor.

## Teste os limites

Os erros costumam morar nas bordas. Neste caso, teste com 6, 5.9, 4 e 3.9, e não só com 10 e 0.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Peça um número e diga se ele é positivo, negativo ou zero.

### 2. Fácil

Peça a idade e mostre a faixa: `Criança` até 11 anos, `Adolescente` de 12 a 17 e `Adulto` a partir de 18.

### 3. Médio

Faça uma calculadora: peça um número, uma operação (`+`, `-` ou `*`) e outro número, e mostre o resultado. Se a operação for outra, avise.

### 4. Difícil

Um estacionamento cobra R$ 8 até 1 hora, R$ 12 até 3 horas e, acima disso, R$ 12 mais R$ 3 por hora que passar de 3. Peça as horas e mostre o valor. Para 5 horas, a resposta é R$ 18.

### 5. Muito difícil

Um imposto inventado funciona por faixas: até R$ 2.000 não se paga nada; sobre a parte entre R$ 2.000 e R$ 4.000, paga-se 10%; sobre a parte acima de R$ 4.000, 20%. Peça o salário e mostre o imposto. Para 5000, a resposta é R$ 400.

=== Respostas: Mais de dois caminhos com else if

## 1. Fácil

```javascript
const numero = Number(prompt("Número:"));
if (numero > 0) {
  console.log("Positivo");
} else if (numero < 0) {
  console.log("Negativo");
} else {
  console.log("Zero");
}
```

```text
Número: 0
Zero
```

## 2. Fácil

```javascript
const idade = Number(prompt("Idade:"));
if (idade >= 18) {
  console.log("Adulto");
} else if (idade >= 12) {
  console.log("Adolescente");
} else {
  console.log("Criança");
}
```

```text
Idade: 15
Adolescente
```

## 3. Médio

```javascript
const a = Number(prompt("Primeiro:"));
const operacao = prompt("Operação:");
const b = Number(prompt("Segundo:"));
if (operacao === "+") {
  console.log(a + b);
} else if (operacao === "-") {
  console.log(a - b);
} else if (operacao === "*") {
  console.log(a * b);
} else {
  console.log("Operação desconhecida");
}
```

```text
Primeiro: 6
Operação: *
Segundo: 7
42
```

## 4. Difícil

```javascript
const horas = Number(prompt("Horas:"));
let valor;
if (horas <= 1) {
  valor = 8;
} else if (horas <= 3) {
  valor = 12;
} else {
  valor = 12 + (horas - 3) * 3;
}
console.log(`R$ ${valor}`);
```

```text
Horas: 5
R$ 18
```

## 5. Muito difícil

```javascript
const salario = Number(prompt("Salário:"));
let imposto = 0;
if (salario > 4000) {
  imposto = 200 + (salario - 4000) * 20 / 100;
} else if (salario > 2000) {
  imposto = (salario - 2000) * 10 / 100;
}
console.log(`Imposto: R$ ${imposto.toFixed(2)}`);
```

```text
Salário: 5000
Imposto: R$ 400.00
```

Quem passa de R$ 4.000 já paga 200 pela faixa do meio inteira: 10% de 2.000. Os 20% valem só para o que excede.

=== Juntar condições com &&, || e !

- `&&` (e): verdadeiro quando **as duas** condições são verdadeiras.
- `||` (ou): verdadeiro quando **pelo menos uma** é verdadeira.
- `!` (não): inverte o resultado.

```javascript
const nota = 7;
const frequencia = 60;

if (nota >= 6 && frequencia >= 75) {
  console.log("Aprovado");
} else {
  console.log("Não aprovado");
}
```

```text
Não aprovado
```

A nota é suficiente, mas a frequência não. Com `&&`, as duas precisam valer.

```javascript
const idade = 70;
const estudante = false;

if (estudante || idade >= 60) {
  console.log("Paga meia-entrada");
}
```

```text
Paga meia-entrada
```

Com `||`, bastou a idade.

```javascript
const chovendo = false;

if (!chovendo) {
  console.log("Vamos a pé");
}
```

```text
Vamos a pé
```

## Um engano comum

Em português dizemos "se a resposta for s ou sim". Em JavaScript, a comparação precisa aparecer inteira dos dois lados:

```javascript
const resposta = "não";

if (resposta === "s" || resposta === "sim") {
  console.log("Confirmado");
} else {
  console.log("Cancelado");
}
```

```text
Cancelado
```

Se você escrever `if (resposta === "s" || "sim")`, o programa não dá erro, mas a condição é sempre verdadeira. Para o JavaScript, um texto que não está vazio vale como verdadeiro.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Peça um número e diga se ele está entre 10 e 20, incluindo os dois.

### 2. Fácil

Peça o dia da semana e diga se é fim de semana.

### 3. Médio

Em uma regra simplificada, o voto é obrigatório de 18 a 70 anos, opcional para quem tem 16 ou 17 ou mais de 70, e quem tem menos de 16 não vota. Peça a idade e mostre o caso.

### 4. Difícil

Peça três medidas. Diga se elas formam um triângulo, o que só acontece quando cada lado é menor que a soma dos outros dois. Se formarem, diga se ele é equilátero (três lados iguais), isósceles (dois iguais) ou escaleno (todos diferentes).

### 5. Muito difícil

Peça um ano e diga se ele é bissexto. É bissexto o ano divisível por 4, exceto os divisíveis por 100; mas os divisíveis por 400 são bissextos. Teste com 2024 (sim), 1900 (não) e 2000 (sim).

=== Respostas: Juntar condições com &&, || e !

## 1. Fácil

```javascript
const numero = Number(prompt("Número:"));
if (numero >= 10 && numero <= 20) {
  console.log("Está entre 10 e 20");
} else {
  console.log("Está fora");
}
```

```text
Número: 20
Está entre 10 e 20
```

## 2. Fácil

```javascript
const dia = prompt("Dia:");
if (dia === "sábado" || dia === "domingo") {
  console.log("Fim de semana");
} else {
  console.log("Dia de semana");
}
```

```text
Dia: domingo
Fim de semana
```

## 3. Médio

```javascript
const idade = Number(prompt("Idade:"));
if (idade < 16) {
  console.log("Não vota");
} else if (idade < 18 || idade > 70) {
  console.log("Voto opcional");
} else {
  console.log("Voto obrigatório");
}
```

```text
Idade: 16
Voto opcional
```

## 4. Difícil

```javascript
const a = Number(prompt("Lado 1:"));
const b = Number(prompt("Lado 2:"));
const c = Number(prompt("Lado 3:"));
if (a >= b + c || b >= a + c || c >= a + b) {
  console.log("Não é um triângulo");
} else if (a === b && b === c) {
  console.log("Equilátero");
} else if (a === b || b === c || a === c) {
  console.log("Isósceles");
} else {
  console.log("Escaleno");
}
```

```text
Lado 1: 5
Lado 2: 5
Lado 3: 8
Isósceles
```

## 5. Muito difícil

```javascript
const ano = Number(prompt("Ano:"));
if ((ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0) {
  console.log("Bissexto");
} else {
  console.log("Não é bissexto");
}
```

```text
Ano: 1900
Não é bissexto
```

=== Exercícios da aula 3

## 1. Par ou ímpar

Peça um número inteiro e diga se ele é par ou ímpar.

## 2. O maior

Peça dois números e mostre o maior. Se forem iguais, avise.

## 3. Desconto

Uma loja dá 10% de desconto em compras a partir de R$ 100 e 20% a partir de R$ 300. Peça o valor da compra e mostre quanto a pessoa paga.

## 4. Login

Guarde uma senha em uma variável. Peça o usuário e a senha e mostre `Acesso liberado` só se o usuário for `admin` e a senha estiver certa.

## 5. Encontre o erro

Com a temperatura 38, este programa deveria mostrar `Febre`. O que ele mostra, e por quê?

```javascript
const temperatura = 38;
if (temperatura > 35) {
  console.log("Normal");
} else if (temperatura >= 37.8) {
  console.log("Febre");
}
```

=== Respostas da aula 3

## 1. Par ou ímpar

```javascript
const numero = Number(prompt("Número:"));
if (numero % 2 === 0) {
  console.log("Par");
} else {
  console.log("Ímpar");
}
```

```text
Número: 7
Ímpar
```

## 2. O maior

```javascript
const a = Number(prompt("Primeiro:"));
const b = Number(prompt("Segundo:"));
if (a > b) {
  console.log(`O maior é ${a}`);
} else if (b > a) {
  console.log(`O maior é ${b}`);
} else {
  console.log("São iguais");
}
```

```text
Primeiro: 3
Segundo: 8
O maior é 8
```

## 3. Desconto

O teste começa pelo maior valor. Se começasse por 100, uma compra de R$ 400 receberia só 10%.

```javascript
const valor = Number(prompt("Valor da compra:"));
let desconto = 0;
if (valor >= 300) {
  desconto = valor * 0.20;
} else if (valor >= 100) {
  desconto = valor * 0.10;
}
const total = valor - desconto;
console.log(`Total a pagar: R$ ${total.toFixed(2)}`);
```

```text
Valor da compra: 400
Total a pagar: R$ 320.00
```

## 4. Login

```javascript
const senhaCerta = "abacaxi42";
const usuario = prompt("Usuário:");
const senha = prompt("Senha:");
if (usuario === "admin" && senha === senhaCerta) {
  console.log("Acesso liberado");
} else {
  console.log("Usuário ou senha incorretos");
}
```

```text
Usuário: admin
Senha: 1234
Usuário ou senha incorretos
```

É um exercício de lógica. Em um site de verdade, a senha nunca fica escrita no código, porque qualquer visitante pode ler o JavaScript da página.

## 5. Encontre o erro

Mostra `Normal`. A primeira condição já é verdadeira para 38, e o JavaScript não chega à segunda. Basta inverter a ordem:

```javascript
const temperatura = 38;
if (temperatura >= 37.8) {
  console.log("Febre");
} else if (temperatura > 35) {
  console.log("Normal");
}
```

```text
Febre
```
