# Aula 2: Primeiros programas em Python

=== Seu primeiro programa

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Mostre o seu nome em uma linha e a sua cidade em outra.

### 2. Fácil

Mostre o resultado de 12 + 30, deixando o computador fazer a conta. Escreva um comentário explicando o que o programa faz.

### 3. Médio

Há um erro em cada linha. Encontre os três.

```python
Print("Bom dia")
print("Tudo bem?)
print(Até logo)
```

### 4. Difícil

Mostre exatamente esta linha, com as aspas: `Ela disse: "Programar é legal!"`. Dica: um texto também pode ficar entre aspas simples.

### 5. Muito difícil

Desenhe uma moldura com o texto `Lógica 2027` bem no centro. A moldura tem 21 caracteres de largura e 5 linhas, contando as bordas.

=== Respostas: Seu primeiro programa

## 1. Fácil

```python
print("Carla")
print("Manaus")
```

```text
Carla
Manaus
```

## 2. Fácil

```python
# Soma os alunos das duas turmas
print(12 + 30)
```

```text
42
```

## 3. Médio

Na primeira linha, `Print` está com letra maiúscula. Na segunda, falta fechar as aspas. Na terceira, faltam as aspas do texto.

```python
print("Bom dia")
print("Tudo bem?")
print("Até logo")
```

```text
Bom dia
Tudo bem?
Até logo
```

## 4. Difícil

```python
print('Ela disse: "Programar é legal!"')
```

```text
Ela disse: "Programar é legal!"
```

Com aspas simples por fora, as duplas viram parte do texto.

## 5. Muito difícil

```python
print("+-------------------+")
print("|                   |")
print("|    Lógica 2027    |")
print("|                   |")
print("+-------------------+")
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

```python
titulo = "Dom Casmurro"
paginas = 256
print(f"{titulo} tem {paginas} páginas.")
```

```text
Dom Casmurro tem 256 páginas.
```

## 2. Fácil

```python
pontos = 10
pontos = pontos + 5
pontos = pontos - 3
print(pontos)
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

```python
a = 10
b = 20
reserva = a
a = b
b = reserva
print(a)
print(b)
```

```text
20
10
```

Sem a variável `reserva`, o primeiro valor se perderia, como no teste de mesa da aula 1.

## 5. Muito difícil

```python
a = 1
b = 2
c = 3
reserva = a
a = b
b = c
c = reserva
print(f"{a} {b} {c}")
```

```text
2 3 1
```

Só o primeiro valor precisa de reserva: cada um dos outros é copiado antes de ser substituído.

=== Tipos de dados

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Qual é o tipo de cada valor: `"10"`, `10`, `10.5` e `True`? Responda antes de conferir no programa.

### 2. Fácil

A variável `texto` guarda `"25"`. Converta para número, some 5 e mostre 30.

### 3. Médio

O que aparece em cada linha? Responda antes de executar.

```python
print("3" + "4")
print(3 + 4)
print(int("3") + 4)
print("3 + 4")
```

### 4. Difícil

Este programa deveria mostrar 10. O que acontece, e por quê? Corrija.

```python
dias = "7"
print(dias + 3)
```

### 5. Muito difícil

As variáveis `a` e `b` guardam os textos `"12"` e `"3.5"`. Sem digitar outros números, mostre três linhas: os textos juntos (`123.5`), a soma (`15.5`) e a frase `A soma é 15.5`.

=== Respostas: Tipos de dados

## 1. Fácil

```python
print(type("10"))
print(type(10))
print(type(10.5))
print(type(True))
```

```text
<class 'str'>
<class 'int'>
<class 'float'>
<class 'bool'>
```

## 2. Fácil

```python
texto = "25"
print(int(texto) + 5)
```

```text
30
```

## 3. Médio

```python
print("3" + "4")
print(3 + 4)
print(int("3") + 4)
print("3 + 4")
```

```text
34
7
7
3 + 4
```

Na última linha, a conta está entre aspas. Ela é só um texto, e nada é calculado.

## 4. Difícil

Dá `TypeError`: `dias` guarda um texto, e o Python não soma texto com número. Com a conversão, funciona:

```python
dias = "7"
print(int(dias) + 3)
```

```text
10
```

## 5. Muito difícil

```python
a = "12"
b = "3.5"
soma = float(a) + float(b)
print(a + b)
print(soma)
print(f"A soma é {soma}")
```

```text
123.5
15.5
A soma é 15.5
```

`int("3.5")` daria erro, porque o texto tem casas decimais. Por isso a conversão é com `float`.

=== Conversar com o usuário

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

```python
comida = input("Qual é a sua comida favorita? ")
print(f"Eu também gosto de {comida}!")
```

```text
Qual é a sua comida favorita? tacacá
Eu também gosto de tacacá!
```

## 2. Fácil

```python
numero = int(input("Número: "))
print(numero + 1)
```

```text
Número: 41
42
```

## 3. Médio

```python
largura = float(input("Largura: "))
altura = float(input("Altura: "))
area = largura * altura
perimetro = largura + altura + largura + altura
print(f"Área: {area}")
print(f"Perímetro: {perimetro}")
```

```text
Largura: 10
Altura: 25
Área: 250.0
Perímetro: 70.0
```

## 4. Difícil

```python
distancia = float(input("Distância em km: "))
consumo = float(input("Km por litro: "))
preco = float(input("Preço do litro: "))
litros = distancia / consumo
print(f"Custo: R$ {litros * preco}")
```

```text
Distância em km: 120
Km por litro: 10
Preço do litro: 6
Custo: R$ 72.0
```

## 5. Muito difícil

```python
nota1 = float(input("Nota 1: "))
nota2 = float(input("Nota 2: "))
nota3 = float(input("Nota 3: "))
media = (nota1 * 2 + nota2 * 3 + nota3 * 5) / 10
print(f"Média: {media}")
```

```text
Nota 1: 6
Nota 2: 8
Nota 3: 9
Média: 8.1
```

Cada nota é multiplicada pelo seu peso, e a soma é dividida pela soma dos pesos: 2 + 3 + 5 = 10.

=== Contas e operadores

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

```python
print(17 // 5)
print(17 % 5)
```

```text
3
2
```

## 2. Fácil

```python
conta = 80
total = conta + conta * 10 / 100
print(f"Total: R$ {total:.2f}")
```

```text
Total: R$ 88.00
```

## 3. Médio

```python
total = int(input("Segundos: "))
horas = total // 3600
resto = total % 3600
minutos = resto // 60
segundos = resto % 60
print(f"{horas} h, {minutos} min e {segundos} s")
```

```text
Segundos: 3725
1 h, 2 min e 5 s
```

## 4. Difícil

```python
valor = int(input("Valor: "))
notas50 = valor // 50
resto = valor % 50
notas20 = resto // 20
notas10 = resto % 20 // 10
print(f"50: {notas50}")
print(f"20: {notas20}")
print(f"10: {notas10}")
```

```text
Valor: 280
50: 5
20: 1
10: 1
```

## 5. Muito difícil

```python
numero = int(input("Número: "))
centena = numero // 100
dezena = numero // 10 % 10
unidade = numero % 10
print(unidade * 100 + dezena * 10 + centena)
```

```text
Número: 472
274
```

O resto da divisão por 10 é sempre o último algarismo. Dividir por 10 e ficar com a parte inteira joga esse algarismo fora.
