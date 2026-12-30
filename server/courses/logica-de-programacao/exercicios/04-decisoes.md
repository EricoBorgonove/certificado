# Aula 3: Decisões

=== Verdadeiro ou falso

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

O que aparece em cada linha? Responda antes de executar.

```python
print(5 > 3)
print(5 == 3)
print(5 != 3)
print(5 <= 5)
```

### 2. Fácil

Peça a idade e mostre `True` se a pessoa tiver 18 anos ou mais, e `False` se não tiver.

### 3. Médio

Pergunte qual linguagem a pessoa está estudando e mostre se a resposta é `python`, sem se importar com maiúsculas e minúsculas.

### 4. Difícil

Peça um número. Na primeira linha, mostre se ele é múltiplo de 3; na segunda, se é múltiplo de 5.

### 5. Muito difícil

Peça um número de três algarismos e mostre se ele é igual de trás para a frente, como 363. Use só contas e uma comparação.

=== Respostas: Verdadeiro ou falso

## 1. Fácil

```python
print(5 > 3)
print(5 == 3)
print(5 != 3)
print(5 <= 5)
```

```text
True
False
True
True
```

## 2. Fácil

```python
idade = int(input("Idade: "))
print(idade >= 18)
```

```text
Idade: 17
False
```

## 3. Médio

```python
resposta = input("Linguagem: ")
print(resposta.lower() == "python")
```

```text
Linguagem: PYTHON
True
```

## 4. Difícil

```python
numero = int(input("Número: "))
print(numero % 3 == 0)
print(numero % 5 == 0)
```

```text
Número: 9
True
False
```

Um número é múltiplo de outro quando o resto da divisão é zero.

## 5. Muito difícil

```python
numero = int(input("Número: "))
primeiro = numero // 100
ultimo = numero % 10
print(primeiro == ultimo)
```

```text
Número: 363
True
```

O algarismo do meio não importa: ele fica no mesmo lugar quando o número é invertido.

=== if e else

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

```python
numero = float(input("Número: "))
if numero < 0:
    print("Negativo")
else:
    print("Zero ou positivo")
```

```text
Número: -4
Negativo
```

## 2. Fácil

```python
secreta = "sol"
palpite = input("Palpite: ")
if palpite == secreta:
    print("Acertou!")
else:
    print("Errou.")
```

```text
Palpite: lua
Errou.
```

## 3. Médio

```python
consumo = int(input("Consumo: "))
if consumo > 10:
    valor = 40 + (consumo - 10) * 5
else:
    valor = 40
print(f"R$ {valor}")
```

```text
Consumo: 14
R$ 60
```

## 4. Difícil

```python
a = int(input("Primeiro: "))
b = int(input("Segundo: "))
diferenca = a - b
if diferenca < 0:
    diferenca = -diferenca
print(diferenca)
```

```text
Primeiro: 3
Segundo: 10
7
```

## 5. Muito difícil

```python
hora = int(input("Hora: "))
minuto = int(input("Minuto: "))
duracao = int(input("Duração: "))
total = hora * 60 + minuto + duracao
if total >= 24 * 60:
    total = total - 24 * 60
print(f"{total // 60} h {total % 60} min")
```

```text
Hora: 22
Minuto: 50
Duração: 95
0 h 25 min
```

O truque é passar tudo para minutos, fazer a conta e só no fim voltar para horas.

=== Mais de dois caminhos com elif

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

=== Respostas: Mais de dois caminhos com elif

## 1. Fácil

```python
numero = float(input("Número: "))
if numero > 0:
    print("Positivo")
elif numero < 0:
    print("Negativo")
else:
    print("Zero")
```

```text
Número: 0
Zero
```

## 2. Fácil

```python
idade = int(input("Idade: "))
if idade >= 18:
    print("Adulto")
elif idade >= 12:
    print("Adolescente")
else:
    print("Criança")
```

```text
Idade: 15
Adolescente
```

## 3. Médio

```python
a = int(input("Primeiro: "))
operacao = input("Operação: ")
b = int(input("Segundo: "))
if operacao == "+":
    print(a + b)
elif operacao == "-":
    print(a - b)
elif operacao == "*":
    print(a * b)
else:
    print("Operação desconhecida")
```

```text
Primeiro: 6
Operação: *
Segundo: 7
42
```

## 4. Difícil

```python
horas = int(input("Horas: "))
if horas <= 1:
    valor = 8
elif horas <= 3:
    valor = 12
else:
    valor = 12 + (horas - 3) * 3
print(f"R$ {valor}")
```

```text
Horas: 5
R$ 18
```

## 5. Muito difícil

```python
salario = float(input("Salário: "))
if salario <= 2000:
    imposto = 0
elif salario <= 4000:
    imposto = (salario - 2000) * 10 / 100
else:
    imposto = 200 + (salario - 4000) * 20 / 100
print(f"Imposto: R$ {imposto:.2f}")
```

```text
Salário: 5000
Imposto: R$ 400.00
```

Quem passa de R$ 4.000 já paga 200 pela faixa do meio inteira: 10% de 2.000. Os 20% valem só para o que excede.

=== Juntar condições com and, or e not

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

=== Respostas: Juntar condições com and, or e not

## 1. Fácil

```python
numero = int(input("Número: "))
if numero >= 10 and numero <= 20:
    print("Está entre 10 e 20")
else:
    print("Está fora")
```

```text
Número: 20
Está entre 10 e 20
```

## 2. Fácil

```python
dia = input("Dia: ")
if dia == "sábado" or dia == "domingo":
    print("Fim de semana")
else:
    print("Dia de semana")
```

```text
Dia: domingo
Fim de semana
```

## 3. Médio

```python
idade = int(input("Idade: "))
if idade < 16:
    print("Não vota")
elif idade < 18 or idade > 70:
    print("Voto opcional")
else:
    print("Voto obrigatório")
```

```text
Idade: 16
Voto opcional
```

## 4. Difícil

```python
a = float(input("Lado 1: "))
b = float(input("Lado 2: "))
c = float(input("Lado 3: "))
if a >= b + c or b >= a + c or c >= a + b:
    print("Não é um triângulo")
elif a == b and b == c:
    print("Equilátero")
elif a == b or b == c or a == c:
    print("Isósceles")
else:
    print("Escaleno")
```

```text
Lado 1: 5
Lado 2: 5
Lado 3: 8
Isósceles
```

## 5. Muito difícil

```python
ano = int(input("Ano: "))
if (ano % 4 == 0 and ano % 100 != 0) or ano % 400 == 0:
    print("Bissexto")
else:
    print("Não é bissexto")
```

```text
Ano: 1900
Não é bissexto
```
