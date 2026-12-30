# Aula 4: Repetições

=== Repetir com while

`while` quer dizer **enquanto**. O bloco se repete enquanto a condição for verdadeira:

```python
contador = 1
while contador <= 3:
    print(f"Volta {contador}")
    contador += 1
print("Acabou")
```

```text
Volta 1
Volta 2
Volta 3
Acabou
```

Uma estrutura que repete se chama **laço**, ou *loop*.

## Teste de mesa

1. `contador` vale 1. 1 é menor ou igual a 3? Sim. Mostra e passa para 2.
2. Vale 2. Sim. Mostra e passa para 3.
3. Vale 3. Sim. Mostra e passa para 4.
4. Vale 4. Não. O laço termina.

## O laço infinito

Se você esquecer `contador += 1`, o contador vale 1 para sempre e o programa nunca para. Quando acontecer, clique no botão de parar, no Colab, ou aperte **Ctrl + C**, no computador.

> Todo `while` precisa de algo, dentro dele, que um dia torne a condição falsa.

## Quando usar

O `while` é ideal quando você **não sabe quantas vezes** vai repetir. Por exemplo, insistir até a resposta ser válida:

```python
nota = float(input("Nota de 0 a 10: "))
while nota < 0 or nota > 10:
    print("Nota inválida.")
    nota = float(input("Nota de 0 a 10: "))
print(f"Nota registrada: {nota}")
```

```text
Nota de 0 a 10: 15
Nota inválida.
Nota de 0 a 10: 8
Nota registrada: 8.0
```

=== Repetir com for e range

Quando você **sabe quantas vezes** quer repetir, o `for` é mais simples. Ele cuida do contador sozinho:

```python
for numero in range(5):
    print(numero)
```

```text
0
1
2
3
4
```

`range(5)` gera cinco números, mas **começa no 0 e para antes do 5**.

## Escolher o início e o passo

- `range(1, 6)` vai de 1 a 5: o último número fica sempre de fora.
- `range(0, 10, 2)` vai de 2 em 2: 0, 2, 4, 6 e 8.
- `range(3, 0, -1)` conta para trás: 3, 2 e 1.

```python
for segundo in range(3, 0, -1):
    print(segundo)
print("Já!")
```

```text
3
2
1
Já!
```

## A tabuada

```python
numero = 7
for vez in range(1, 11):
    print(f"{numero} x {vez} = {numero * vez}")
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

Sem o laço, seriam dez linhas de `print` quase iguais.

## O for percorre textos também

```python
for letra in "sol":
    print(letra)
```

```text
s
o
l
```

=== Contar e acumular

Dois padrões aparecem em quase todo programa com repetição.

## Acumulador: somar aos poucos

Crie a variável com zero **antes** do laço e some um valor a cada volta:

```python
total = 0
for dia in range(1, 4):
    gasto = float(input(f"Gasto do dia {dia}: "))
    total += gasto
print(f"Total: R$ {total:.2f}")
```

```text
Gasto do dia 1: 20
Gasto do dia 2: 15.50
Gasto do dia 3: 30
Total: R$ 65.50
```

## Contador: contar o que interessa

Some 1 só quando a condição for verdadeira:

```python
pares = 0
for numero in range(1, 11):
    if numero % 2 == 0:
        pares += 1
print(f"De 1 a 10 há {pares} números pares.")
```

```text
De 1 a 10 há 5 números pares.
```

Repare no recuo: o `if` está dentro do `for`, e `pares += 1` está dentro do `if`.

## O engano clássico

```python
for numero in range(1, 4):
    total = 0
    total += numero
print(total)
```

```text
3
```

A soma de 1, 2 e 3 deveria ser 6. Como `total = 0` está **dentro** do laço, a soma é zerada a cada volta, e só o último número sobra. O valor inicial fica antes do laço.

=== Parar antes e pular voltas

## break: sair do laço

`break` encerra a repetição na hora. Ele combina bem com `while True`, que repetiria para sempre:

```python
total = 0
while True:
    texto = input("Preço (ou fim): ")
    if texto == "fim":
        break
    total += float(texto)
print(f"Total: R$ {total:.2f}")
```

```text
Preço (ou fim): 10
Preço (ou fim): 5.50
Preço (ou fim): fim
Total: R$ 15.50
```

O teste vem **antes** da conversão. Se fosse depois, `float("fim")` daria erro.

## continue: pular para a próxima volta

`continue` deixa de lado o resto do bloco e segue para a próxima volta:

```python
for numero in range(1, 6):
    if numero == 3:
        continue
    print(numero)
```

```text
1
2
4
5
```

## Um laço dentro do outro

Para cada volta do laço de fora, o de dentro faz todas as voltas dele:

```python
for linha in range(1, 4):
    for coluna in range(1, 3):
        print(f"linha {linha}, coluna {coluna}")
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

Este programa deveria mostrar 1, 2 e 3, mas nunca termina. Por quê?

```python
numero = 1
while numero <= 3:
    print(numero)
numero += 1
```

=== Respostas da aula 4

## 1. Contagem regressiva

```python
for numero in range(10, 0, -1):
    print(numero)
print("Feliz ano novo!")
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

O fim do `range` é `n + 1`, porque o último número fica de fora.

```python
n = int(input("N: "))
soma = 0
for numero in range(1, n + 1):
    soma += numero
print(f"Soma: {soma}")
```

```text
N: 5
Soma: 15
```

## 3. Média da turma

```python
quantidade = int(input("Quantos alunos? "))
soma = 0
for aluno in range(1, quantidade + 1):
    soma += float(input(f"Nota do aluno {aluno}: "))
if quantidade > 0:
    print(f"Média: {soma / quantidade:.1f}")
```

```text
Quantos alunos? 3
Nota do aluno 1: 7
Nota do aluno 2: 8
Nota do aluno 3: 6
Média: 7.0
```

O `if` evita dividir por zero quando a turma está vazia.

## 4. Adivinhe o número

```python
secreto = 37
tentativas = 0
while True:
    palpite = int(input("Palpite: "))
    tentativas += 1
    if palpite == secreto:
        break
    if secreto > palpite:
        print("É maior.")
    else:
        print("É menor.")
print(f"Acertou em {tentativas} tentativas!")
```

```text
Palpite: 50
É menor.
Palpite: 30
É maior.
Palpite: 37
Acertou em 3 tentativas!
```

Para o computador sortear o número, escreva `import random` na primeira linha e troque a segunda por `secreto = random.randint(1, 100)`.

## 5. Encontre o erro

`numero += 1` está sem recuo, ou seja, **fora** do laço. Dentro dele, `numero` vale sempre 1. O certo:

```python
numero = 1
while numero <= 3:
    print(numero)
    numero += 1
```

```text
1
2
3
```
