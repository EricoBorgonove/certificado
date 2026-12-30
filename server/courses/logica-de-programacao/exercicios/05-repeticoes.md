# Aula 4: Repetições

=== Repetir com while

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

```python
numero = 1
while numero <= 5:
    print(numero)
    numero += 1
```

```text
1
2
3
4
5
```

## 2. Fácil

```python
numero = 10
while numero >= 0:
    print(numero)
    numero -= 2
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

```python
senha = input("Senha: ")
while senha != "abacaxi":
    print("Senha errada.")
    senha = input("Senha: ")
print("Entrou")
```

```text
Senha: banana
Senha errada.
Senha: abacaxi
Entrou
```

## 4. Difícil

```python
valor = 1000
anos = 0
while valor < 2000:
    valor = valor + valor * 10 / 100
    anos += 1
print(f"{anos} anos: R$ {valor:.2f}")
```

```text
8 anos: R$ 2143.59
```

Não são 10 anos, porque cada ano rende também sobre o rendimento dos anteriores.

## 5. Muito difícil

```python
numero = int(input("Número: "))
passos = 0
while numero != 1:
    if numero % 2 == 0:
        numero = numero // 2
    else:
        numero = numero * 3 + 1
    passos += 1
print(f"{passos} passos")
```

```text
Número: 6
8 passos
```

Este é o problema de Collatz. Ninguém conseguiu provar até hoje que ele chega a 1 com qualquer número.

=== Repetir com for e range

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Mostre `Vou aprender a programar` 3 vezes, com um laço.

### 2. Fácil

Mostre os múltiplos de 3, de 3 até 15.

### 3. Médio

Peça um número e mostre a tabuada dele de trás para a frente, do 5 ao 1.

### 4. Difícil

Peça a altura e desenhe um triângulo de asteriscos: 1 na primeira linha, 2 na segunda e assim por diante. Dica: `"*" * 3` resulta em `***`.

### 5. Muito difícil

Mostre os números de 1 a 15, com três trocas: no lugar dos múltiplos de 3, mostre `Fizz`; no lugar dos múltiplos de 5, `Buzz`; no lugar dos múltiplos dos dois, `FizzBuzz`.

=== Respostas: Repetir com for e range

## 1. Fácil

```python
for vez in range(3):
    print("Vou aprender a programar")
```

```text
Vou aprender a programar
Vou aprender a programar
Vou aprender a programar
```

## 2. Fácil

```python
for numero in range(3, 16, 3):
    print(numero)
```

```text
3
6
9
12
15
```

## 3. Médio

```python
numero = int(input("Número: "))
for vez in range(5, 0, -1):
    print(f"{numero} x {vez} = {numero * vez}")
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

```python
altura = int(input("Altura: "))
for linha in range(1, altura + 1):
    print("*" * linha)
```

```text
Altura: 4
*
**
***
****
```

## 5. Muito difícil

```python
for numero in range(1, 16):
    if numero % 3 == 0 and numero % 5 == 0:
        print("FizzBuzz")
    elif numero % 3 == 0:
        print("Fizz")
    elif numero % 5 == 0:
        print("Buzz")
    else:
        print(numero)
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

```python
total = 0
for numero in range(1, 101):
    total += numero
print(total)
```

```text
5050
```

## 2. Fácil

```python
quantidade = 0
for numero in range(1, 101):
    if numero % 7 == 0:
        quantidade += 1
print(quantidade)
```

```text
14
```

## 3. Médio

```python
negativos = 0
soma = 0
for vez in range(4):
    numero = int(input("Número: "))
    if numero < 0:
        negativos += 1
    else:
        soma += numero
print(f"Negativos: {negativos}")
print(f"Soma dos positivos: {soma}")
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

```python
primeira = float(input("Temperatura: "))
maior = primeira
menor = primeira
for vez in range(4):
    temperatura = float(input("Temperatura: "))
    if temperatura > maior:
        maior = temperatura
    if temperatura < menor:
        menor = temperatura
print(f"Maior: {maior}")
print(f"Menor: {menor}")
```

```text
Temperatura: -3
Temperatura: -8
Temperatura: -1
Temperatura: -5
Temperatura: -4
Maior: -1.0
Menor: -8.0
```

Começar com `maior = 0` daria errado: nenhuma temperatura negativa passaria de zero. Por isso, o ponto de partida é a primeira temperatura.

## 5. Muito difícil

```python
atual = 1
proximo = 1
for vez in range(10):
    print(atual)
    soma = atual + proximo
    atual = proximo
    proximo = soma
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

```python
for numero in range(1, 11):
    if numero == 4:
        break
    print(numero)
```

```text
1
2
3
```

## 2. Fácil

```python
for numero in range(1, 11):
    if numero % 3 == 0:
        continue
    print(numero)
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

```python
quantidade = 0
soma = 0
while True:
    texto = input("Nota (ou fim): ")
    if texto == "fim":
        break
    soma += float(texto)
    quantidade += 1
if quantidade == 0:
    print("Nenhuma nota")
else:
    print(f"{quantidade} notas, média {soma / quantidade:.1f}")
```

```text
Nota (ou fim): 7
Nota (ou fim): 9
Nota (ou fim): fim
2 notas, média 8.0
```

## 4. Difícil

```python
for linha in range(1, 4):
    texto = ""
    for coluna in range(1, 6):
        texto += f"{linha * coluna} "
    print(texto)
```

```text
1 2 3 4 5
2 4 6 8 10
3 6 9 12 15
```

A variável `texto` começa vazia a cada linha. É um acumulador, só que de texto.

## 5. Muito difícil

```python
for numero in range(2, 31):
    primo = True
    for divisor in range(2, numero):
        if numero % divisor == 0:
            primo = False
            break
    if primo:
        print(numero)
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
