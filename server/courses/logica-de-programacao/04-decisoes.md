# Aula 3: Decisões

=== Verdadeiro ou falso

Até aqui, os programas faziam sempre a mesma coisa. Para decidir, o programa faz uma pergunta cuja resposta só pode ser **verdadeiro** (`True`) ou **falso** (`False`).

## Comparações

- `==` é igual a
- `!=` é diferente de
- `>` é maior que
- `<` é menor que
- `>=` é maior ou igual a
- `<=` é menor ou igual a

```python
idade = 18
print(idade >= 18)
print(idade == 20)
print(idade != 20)
```

```text
True
False
True
```

## Um sinal de igual ou dois?

- `idade = 18` **guarda** 18 em `idade`.
- `idade == 18` **pergunta** se `idade` vale 18.

Trocar um pelo outro é um engano muito comum.

## Textos também podem ser comparados

```python
print("sim" == "sim")
print("Sim" == "sim")
```

```text
True
False
```

Maiúsculas fazem diferença. Para não depender de como a pessoa digitou, passe tudo para minúsculas com `.lower()`:

```python
resposta = "Sim"
print(resposta.lower() == "sim")
```

```text
True
```

=== if e else

`if` quer dizer **se**. O bloco abaixo dele só é executado quando a condição é verdadeira. `else` quer dizer **senão**, e o bloco dele é executado quando a condição é falsa.

```python
nota = float(input("Nota: "))

if nota >= 6:
    print("Aprovado")
else:
    print("Reprovado")

print("Fim")
```

```text
Nota: 7.5
Aprovado
Fim
```

## O recuo faz parte do código

Repare em dois detalhes:

- A linha do `if` e a do `else` terminam com **dois-pontos**.
- As linhas que pertencem a eles têm um **recuo** de quatro espaços.

É pelo recuo que o Python sabe o que está dentro do `if`. `print("Fim")` não tem recuo; por isso, é executado sempre, com qualquer nota.

Se faltar o recuo, o programa nem começa:

```python
nota = 8
if nota >= 6:
print("Aprovado")
```

```text
IndentationError: expected an indented block after 'if' statement on line 2
```

## O else é opcional

Quando não há nada a fazer no caso contrário, use só o `if`:

```python
total = 250
if total > 200:
    print("Você ganhou frete grátis.")
print(f"Total: R$ {total}")
```

```text
Você ganhou frete grátis.
Total: R$ 250
```

=== Mais de dois caminhos com elif

Quando há três ou mais possibilidades, use `elif`, que quer dizer **senão, se**:

```python
nota = 5.5

if nota >= 6:
    print("Aprovado")
elif nota >= 4:
    print("Recuperação")
else:
    print("Reprovado")
```

```text
Recuperação
```

O Python testa as condições de cima para baixo e executa **só a primeira verdadeira**. As outras são ignoradas, mesmo que também sejam verdadeiras.

## A ordem das condições importa

Veja o que acontece quando a condição mais ampla vem primeiro:

```python
nota = 9

if nota >= 4:
    print("Recuperação")
elif nota >= 6:
    print("Aprovado")
```

```text
Recuperação
```

A nota 9 deveria dar aprovado. Mas 9 também é maior que 4, e essa pergunta foi feita antes. Com `>=`, comece pelo maior valor.

## Teste os limites

Os erros costumam morar nas bordas. Neste caso, teste com 6, 5.9, 4 e 3.9, e não só com 10 e 0.

=== Juntar condições com and, or e not

- `and` (e): verdadeiro quando **as duas** condições são verdadeiras.
- `or` (ou): verdadeiro quando **pelo menos uma** é verdadeira.
- `not` (não): inverte o resultado.

```python
nota = 7
frequencia = 60

if nota >= 6 and frequencia >= 75:
    print("Aprovado")
else:
    print("Não aprovado")
```

```text
Não aprovado
```

A nota é suficiente, mas a frequência não. Com `and`, as duas precisam valer.

```python
idade = 70
estudante = False

if estudante or idade >= 60:
    print("Paga meia-entrada")
```

```text
Paga meia-entrada
```

Com `or`, bastou a idade.

```python
chovendo = False

if not chovendo:
    print("Vamos a pé")
```

```text
Vamos a pé
```

## Um engano comum

Em português dizemos "se a resposta for s ou sim". Em Python, a comparação precisa aparecer inteira dos dois lados:

```python
resposta = "não"

if resposta == "s" or resposta == "sim":
    print("Confirmado")
else:
    print("Cancelado")
```

```text
Cancelado
```

Se você escrever `if resposta == "s" or "sim":`, o programa não dá erro, mas a condição é sempre verdadeira. Para o Python, um texto que não está vazio vale como verdadeiro.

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

```python
temperatura = 38
if temperatura > 35:
    print("Normal")
elif temperatura >= 37.8:
    print("Febre")
```

=== Respostas da aula 3

## 1. Par ou ímpar

```python
numero = int(input("Número: "))
if numero % 2 == 0:
    print("Par")
else:
    print("Ímpar")
```

```text
Número: 7
Ímpar
```

## 2. O maior

```python
a = float(input("Primeiro: "))
b = float(input("Segundo: "))
if a > b:
    print(f"O maior é {a}")
elif b > a:
    print(f"O maior é {b}")
else:
    print("São iguais")
```

```text
Primeiro: 3
Segundo: 8
O maior é 8.0
```

## 3. Desconto

O teste começa pelo maior valor. Se começasse por 100, uma compra de R$ 400 receberia só 10%.

```python
valor = float(input("Valor da compra: "))
if valor >= 300:
    desconto = valor * 0.20
elif valor >= 100:
    desconto = valor * 0.10
else:
    desconto = 0
print(f"Total a pagar: R$ {valor - desconto:.2f}")
```

```text
Valor da compra: 400
Total a pagar: R$ 320.00
```

## 4. Login

```python
senha_certa = "abacaxi42"
usuario = input("Usuário: ")
senha = input("Senha: ")
if usuario == "admin" and senha == senha_certa:
    print("Acesso liberado")
else:
    print("Usuário ou senha incorretos")
```

```text
Usuário: admin
Senha: 1234
Usuário ou senha incorretos
```

É um exercício de lógica. Em um sistema de verdade, a senha nunca fica escrita no código.

## 5. Encontre o erro

Mostra `Normal`. A primeira condição já é verdadeira para 38, e o Python não chega à segunda. Basta inverter a ordem:

```python
temperatura = 38
if temperatura >= 37.8:
    print("Febre")
elif temperatura > 35:
    print("Normal")
```

```text
Febre
```
