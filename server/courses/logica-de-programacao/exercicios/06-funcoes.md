# Aula 5: Funções

=== O que é uma função

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie uma função que mostra `Boas-vindas ao curso!` e chame-a duas vezes.

### 2. Fácil

Crie uma função que mostra uma linha de 20 traços. Use-a para colocar uma linha acima e outra abaixo da palavra `CARDÁPIO`.

### 3. Médio

Em que ordem as mensagens aparecem? Responda antes de executar.

```python
def primeira():
    print("um")

def segunda():
    print("dois")

segunda()
print("três")
primeira()
```

### 4. Difícil

Crie uma função que mostra uma linha de 10 sinais de igual e outra que mostra um cartão com o nome `Ana` entre duas linhas. A segunda deve usar a primeira. Mostre dois cartões.

### 5. Muito difícil

Crie um programa com menu: `1` mostra uma saudação, `2` faz uma contagem de 3 a 1 e `0` sai. O menu, a saudação e a contagem ficam cada um em sua função. Uma opção desconhecida mostra um aviso, e o menu volta até a pessoa sair.

=== Respostas: O que é uma função

## 1. Fácil

```python
def mostrar_boas_vindas():
    print("Boas-vindas ao curso!")

mostrar_boas_vindas()
mostrar_boas_vindas()
```

```text
Boas-vindas ao curso!
Boas-vindas ao curso!
```

## 2. Fácil

```python
def mostrar_linha():
    print("-" * 20)

mostrar_linha()
print("CARDÁPIO")
mostrar_linha()
```

```text
--------------------
CARDÁPIO
--------------------
```

## 3. Médio

```python
def primeira():
    print("um")

def segunda():
    print("dois")

segunda()
print("três")
primeira()
```

```text
dois
três
um
```

O que vale é a ordem das **chamadas**, não a das definições.

## 4. Difícil

```python
def mostrar_linha():
    print("=" * 10)

def mostrar_cartao():
    mostrar_linha()
    print("Ana")
    mostrar_linha()

mostrar_cartao()
mostrar_cartao()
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

```python
def mostrar_menu():
    print("1. Saudação  2. Contagem  0. Sair")

def saudar():
    print("Olá!")

def contar():
    for numero in range(3, 0, -1):
        print(numero)

while True:
    mostrar_menu()
    opcao = input("Opção: ")
    if opcao == "0":
        break
    elif opcao == "1":
        saudar()
    elif opcao == "2":
        contar()
    else:
        print("Opção desconhecida")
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

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie a função `triplo`, que recebe um número e retorna o triplo dele.

### 2. Fácil

Crie a função `calcular_troco`, que recebe o preço e o valor pago e retorna o troco. Se o valor pago não for suficiente, retorne 0.

### 3. Médio

Crie a função `contar_vogais`, que recebe uma palavra em letras minúsculas e sem acentos e retorna quantas vogais ela tem. Dica: `letra in "aeiou"` diz se a letra é uma vogal.

### 4. Difícil

Crie a função `eh_primo`, que recebe um número e retorna `True` ou `False`. Use-a para mostrar os primos até 20. Lembre-se de que 1 não é primo.

### 5. Muito difícil

Simplifique frações. Crie a função `mdc`, com o algoritmo de Euclides da aula 1, e a função `simplificar`, que recebe o numerador e o denominador e retorna o texto da fração simplificada. Para 18 e 24, o texto é `3/4`.

=== Respostas: Parâmetros e retorno

## 1. Fácil

```python
def triplo(numero):
    return numero * 3

print(triplo(7))
```

```text
21
```

## 2. Fácil

```python
def calcular_troco(preco, pago):
    if pago < preco:
        return 0
    return pago - preco

print(calcular_troco(35, 50))
print(calcular_troco(35, 20))
```

```text
15
0
```

## 3. Médio

```python
def contar_vogais(palavra):
    quantidade = 0
    for letra in palavra:
        if letra in "aeiou":
            quantidade += 1
    return quantidade

print(contar_vogais("programa"))
print(contar_vogais("sol"))
```

```text
3
1
```

## 4. Difícil

```python
def eh_primo(numero):
    if numero < 2:
        return False
    for divisor in range(2, numero):
        if numero % divisor == 0:
            return False
    return True

for numero in range(1, 21):
    if eh_primo(numero):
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
```

O `return` encerra a função na hora. Por isso, não é preciso `break` nem uma variável auxiliar.

## 5. Muito difícil

```python
def mdc(a, b):
    while b != 0:
        resto = a % b
        a = b
        b = resto
    return a

def simplificar(numerador, denominador):
    divisor = mdc(numerador, denominador)
    return f"{numerador // divisor}/{denominador // divisor}"

print(simplificar(18, 24))
print(simplificar(7, 13))
```

```text
3/4
7/13
```

Dividir em duas funções ajuda a testar: confira primeiro se `mdc(18, 24)` dá 6.

=== Valores padrão e variáveis locais

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie a função `saudar`, que recebe um nome e uma saudação. Se a saudação não for informada, use `Olá`.

### 2. Fácil

O que aparece? Responda antes de executar.

```python
x = 10

def mudar():
    x = 5
    print(x)

mudar()
print(x)
```

### 3. Médio

Crie a função `calcular_frete`, que recebe o peso e o valor por quilo, que é 4 quando não informado. O frete nunca é menor que 10.

### 4. Difícil

Crie a função `potencia`, que recebe a base e o expoente, com expoente padrão 2, sem usar o operador `**`. Teste também com expoente 0, que sempre dá 1.

### 5. Muito difícil

Crie a função `calcular_parcela`, que recebe o total, o número de parcelas (padrão 1) e o juro por parcela em porcentagem (padrão 2). Até 3 parcelas não há juros. Acima disso, soma-se ao total o juro vezes o número de parcelas. Para R$ 600 em 6 vezes, a parcela é R$ 112.

=== Respostas: Valores padrão e variáveis locais

## 1. Fácil

```python
def saudar(nome, saudacao="Olá"):
    print(f"{saudacao}, {nome}!")

saudar("Ana")
saudar("Bruno", "Bom dia")
```

```text
Olá, Ana!
Bom dia, Bruno!
```

## 2. Fácil

```python
x = 10

def mudar():
    x = 5
    print(x)

mudar()
print(x)
```

```text
5
10
```

São duas variáveis diferentes com o mesmo nome. A de dentro da função é local e não altera a de fora.

## 3. Médio

```python
def calcular_frete(peso, valor_por_quilo=4):
    frete = peso * valor_por_quilo
    if frete < 10:
        return 10
    return frete

print(calcular_frete(5))
print(calcular_frete(1))
print(calcular_frete(5, 6))
```

```text
20
10
30
```

## 4. Difícil

```python
def potencia(base, expoente=2):
    resultado = 1
    for vez in range(expoente):
        resultado *= base
    return resultado

print(potencia(5))
print(potencia(2, 10))
print(potencia(7, 0))
```

```text
25
1024
1
```

Em uma multiplicação acumulada, o valor inicial é 1. Se fosse 0, o resultado seria sempre 0.

## 5. Muito difícil

```python
def calcular_parcela(total, parcelas=1, juros=2):
    if parcelas > 3:
        total = total + total * juros * parcelas / 100
    return total / parcelas

print(f"{calcular_parcela(600):.2f}")
print(f"{calcular_parcela(600, 3):.2f}")
print(f"{calcular_parcela(600, 6):.2f}")
print(f"{calcular_parcela(600, 6, juros=0):.2f}")
```

```text
600.00
200.00
112.00
100.00
```

A função muda `total`, mas só a cópia local dela. Quem chamou continua com o valor original.
