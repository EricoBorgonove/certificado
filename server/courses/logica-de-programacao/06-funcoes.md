# Aula 5: Funções

=== O que é uma função

Uma **função** é um bloco de código com nome, que você usa quando quiser. Você já usa várias: `print`, `input`, `int` e `range` são funções prontas. Agora vai criar as suas.

```python
def mostrar_cabecalho():
    print("====================")
    print("  Boletim da turma")
    print("====================")

mostrar_cabecalho()
print("Ana: 8.0")
mostrar_cabecalho()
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

- **Definir** é ensinar: `def`, o nome, os parênteses, os dois-pontos e o bloco com recuo. Nada aparece na tela ainda.
- **Chamar** é usar: o nome com parênteses, `mostrar_cabecalho()`.

A definição vem antes da chamada, porque o Python lê de cima para baixo.

## Por que usar

- **Não repetir.** Se o cabeçalho mudar, você corrige em um lugar só.
- **Dividir o problema.** Várias funções pequenas são mais fáceis de entender do que um programa comprido.
- **Dar nome às ideias.** `calcular_media` explica o que o código faz, sem precisar ler o bloco.

Por isso, prefira nomes com verbos: `calcular_total`, `mostrar_menu`.

=== Parâmetros e retorno

## Parâmetros: o que a função recebe

```python
def saudar(nome):
    print(f"Olá, {nome}!")

saudar("Ana")
saudar("Bruno")
```

```text
Olá, Ana!
Olá, Bruno!
```

`nome` é o **parâmetro**: uma variável que recebe o valor na hora da chamada. Para mais de um, separe com vírgulas.

## Retorno: o que a função entrega

```python
def calcular_media(nota1, nota2):
    return (nota1 + nota2) / 2

media = calcular_media(7, 9)
print(f"Média: {media}")
```

```text
Média: 8.0
```

`return` entrega o resultado a quem chamou, que pode guardá-lo em uma variável. É a entrada, o processamento e a saída da aula 1 outra vez, agora dentro da função.

## Retornar não é mostrar

`print` mostra um valor para a pessoa. `return` entrega um valor para o programa. Uma função sem `return` entrega `None`, que quer dizer "nada":

```python
def dobro_mostrado(numero):
    print(numero * 2)

resultado = dobro_mostrado(5)
print(resultado)
```

```text
10
None
```

Prefira retornar. Assim, o mesmo cálculo serve para mostrar na tela, somar ou comparar.

## O return encerra a função

Nada depois dele é executado. Isso permite escrever decisões curtas:

```python
def situacao(media):
    if media >= 6:
        return "Aprovado"
    if media >= 4:
        return "Recuperação"
    return "Reprovado"

print(situacao(8))
print(situacao(5))
print(situacao(2))
```

```text
Aprovado
Recuperação
Reprovado
```

=== Valores padrão e variáveis locais

## Valor padrão

Um parâmetro pode ter um valor para quando ninguém informar outro:

```python
def aplicar_desconto(preco, percentual=10):
    return preco - preco * percentual / 100

print(aplicar_desconto(200))
print(aplicar_desconto(200, 25))
print(aplicar_desconto(200, percentual=50))
```

```text
180.0
150.0
100.0
```

Na última chamada, escrever `percentual=50` deixa claro o que é o 50. Os parâmetros com valor padrão ficam depois dos outros.

## O que acontece na função fica na função

As variáveis criadas dentro de uma função são **locais**: existem só enquanto ela é executada.

```python
def calcular_total(preco, quantidade):
    total = preco * quantidade
    return total

print(calcular_total(5, 3))
print(total)
```

```text
15
NameError: name 'total' is not defined
```

Fora da função, `total` não existe. Isso é bom: duas funções podem usar o mesmo nome sem uma atrapalhar a outra.

## Regra prática

Tudo de que a função precisa **entra pelos parâmetros**, e o resultado **sai pelo return**. Funções assim são fáceis de testar e de usar em outro programa.

## Uma função pode chamar outra

```python
def calcular_media(nota1, nota2):
    return (nota1 + nota2) / 2

def foi_aprovado(nota1, nota2):
    return calcular_media(nota1, nota2) >= 6

print(foi_aprovado(5, 8))
```

```text
True
```

=== Exercícios da aula 5

## 1. Área

Crie a função `calcular_area(largura, altura)`, que retorna a área de um retângulo.

## 2. Par

Crie a função `eh_par(numero)`, que retorna `True` ou `False`. Use-a para mostrar os números pares de 1 a 10.

## 3. Temperatura

Crie a função `para_fahrenheit(celsius)`. A conta é: celsius vezes 9, dividido por 5, mais 32. Teste com 0, que dá 32, e com 100, que dá 212.

## 4. Maior de três

Crie a função `maior_de_tres(a, b, c)`, que retorna o maior dos três números, sem usar a função pronta `max`.

## 5. Encontre o erro

Por que aparece `None` no fim?

```python
def somar(a, b):
    resultado = a + b

print(somar(2, 3))
```

=== Respostas da aula 5

## 1. Área

```python
def calcular_area(largura, altura):
    return largura * altura

print(calcular_area(4, 2.5))
```

```text
10.0
```

## 2. Par

```python
def eh_par(numero):
    return numero % 2 == 0

for numero in range(1, 11):
    if eh_par(numero):
        print(numero)
```

```text
2
4
6
8
10
```

A comparação já é `True` ou `False`; por isso, dá para retorná-la direto, sem `if`.

## 3. Temperatura

```python
def para_fahrenheit(celsius):
    return celsius * 9 / 5 + 32

print(para_fahrenheit(0))
print(para_fahrenheit(100))
```

```text
32.0
212.0
```

## 4. Maior de três

```python
def maior_de_tres(a, b, c):
    maior = a
    if b > maior:
        maior = b
    if c > maior:
        maior = c
    return maior

print(maior_de_tres(4, 9, 7))
```

```text
9
```

A ideia é supor que o primeiro é o maior e trocar sempre que aparecer um maior ainda. Ela vai voltar na aula de coleções.

## 5. Encontre o erro

A função calcula o resultado, mas não o entrega. Falta o `return`:

```python
def somar(a, b):
    return a + b

print(somar(2, 3))
```

```text
5
```
