# Aula 2: Primeiros programas em Python

=== Seu primeiro programa

O comando `print` mostra algo na tela:

```python
print("Olá, mundo!")
print("Estou aprendendo a programar.")
```

```text
Olá, mundo!
Estou aprendendo a programar.
```

O texto fica entre aspas. As aspas não aparecem no resultado: elas só dizem ao Python onde o texto começa e termina.

## A ordem importa

O Python executa uma linha de cada vez, de cima para baixo, como na receita da aula 1.

## Comentários

Tudo o que vem depois de `#` é ignorado pelo Python. Serve para deixar anotações para quem lê o código, inclusive você daqui a um mês:

```python
# Mostra o total de alunos nas duas turmas
print(20 + 15)
```

```text
35
```

## Erros são normais

Todo programador vê mensagens de erro todos os dias. Este programa tem um engano:

```python
print("Início")
prin("Fim")
```

```text
Início
NameError: name 'prin' is not defined. Did you mean: 'print'?
```

A mensagem completa é maior e indica também o número da linha. Leia sempre **a última linha primeiro**: ela diz o que aconteceu. Aqui, o Python não conhece o nome `prin` e até sugere o certo. Conforme a versão do Python, o texto muda um pouco.

=== Variáveis

Uma **variável** é um nome que guarda um valor. Pense em uma caixa com etiqueta: a etiqueta é o nome, e o conteúdo é o valor.

```python
nome = "Ana"
idade = 20
print(nome)
print(idade)
```

```text
Ana
20
```

O sinal `=` não quer dizer "é igual a". Ele quer dizer **guarde**: guarde o valor da direita no nome da esquerda.

## O valor pode mudar

```python
pontos = 10
pontos = pontos + 5
print(pontos)
```

```text
15
```

Na matemática, `pontos = pontos + 5` não faria sentido. Aqui, o Python primeiro calcula o lado direito (10 + 5) e depois guarda o resultado no mesmo nome. O valor antigo se perde.

Há um atalho para isso: `pontos += 5` faz a mesma coisa.

## Texto e variável na mesma linha

Coloque um `f` antes das aspas e o nome da variável entre chaves:

```python
nome = "Ana"
idade = 20
print(f"{nome} tem {idade} anos.")
```

```text
Ana tem 20 anos.
```

## Regras para os nomes

- Use letras, números e `_`, sem espaços: `nota_final`.
- Não comece com número: `nota1` pode, `1nota` não pode.
- Maiúsculas e minúsculas são diferentes: `Nota` e `nota` são duas variáveis.
- Escolha nomes que expliquem o conteúdo. `preco_total` ajuda; `x` não ajuda.

=== Tipos de dados

Cada valor tem um **tipo**, e o tipo define o que se pode fazer com ele. Estes são os quatro básicos:

- `str`: texto, sempre entre aspas, como `"Manaus"`.
- `int`: número inteiro, como `42`.
- `float`: número com casas decimais, como `7.5`. Em Python a separação é com **ponto**, não com vírgula.
- `bool`: verdadeiro ou falso, escritos `True` e `False`.

O comando `type` mostra o tipo:

```python
print(type("Manaus"))
print(type(42))
print(type(7.5))
print(type(True))
```

```text
<class 'str'>
<class 'int'>
<class 'float'>
<class 'bool'>
```

## Número ou texto?

`5` é um número. `"5"` é um texto que por acaso tem um algarismo. O mesmo sinal faz coisas diferentes com cada um:

```python
print(5 + 5)
print("5" + "5")
```

```text
10
55
```

Com números, `+` soma. Com textos, `+` junta.

## Misturar dá erro

```python
print("5" + 5)
```

```text
TypeError: can only concatenate str (not "int") to str
```

O Python não adivinha se você queria 10 ou 55. É preciso converter.

## Converter

- `int("5")` transforma o texto em número inteiro.
- `float("7.5")` transforma em número com casas decimais.
- `str(5)` transforma em texto.

```python
print(int("5") + 5)
```

```text
10
```

=== Conversar com o usuário

O comando `input` mostra uma pergunta, espera a pessoa digitar e entrega o que foi digitado:

```python
nome = input("Qual é o seu nome? ")
print(f"Boas-vindas, {nome}!")
```

```text
Qual é o seu nome? Carla
Boas-vindas, Carla!
```

Neste exemplo, `Carla` foi digitado por quem usou o programa.

## O input sempre entrega texto

Este é o engano mais comum de quem começa. Mesmo que a pessoa digite um número, ele chega como texto. Para fazer contas, converta:

```python
ano = int(input("Em que ano você nasceu? "))
idade = 2027 - ano
print(f"Em 2027 você completa {idade} anos.")
```

```text
Em que ano você nasceu? 2005
Em 2027 você completa 22 anos.
```

Use `int` para números inteiros e `float` para valores que podem ter casas decimais, como preço, peso e nota.

## Entrada, processamento e saída, agora de verdade

```python
# Entrada
nota1 = float(input("Primeira nota: "))
nota2 = float(input("Segunda nota: "))

# Processamento
media = (nota1 + nota2) / 2

# Saída
print(f"Média: {media}")
```

```text
Primeira nota: 7.5
Segunda nota: 9
Média: 8.25
```

É o mesmo algoritmo da aula 1. Se a pessoa digitar `7,5` com vírgula, o programa para com erro, porque o Python espera o ponto.

=== Contas e operadores

- `+` soma e `-` subtrai.
- `*` multiplica.
- `/` divide. O resultado sempre tem casas decimais.
- `//` divide e fica só com a parte inteira.
- `%` dá o **resto** da divisão.
- `**` eleva a uma potência.

```python
print(10 / 4)
print(10 // 4)
print(10 % 4)
print(2 ** 3)
```

```text
2.5
2
2
8
```

## Para que serve o resto

O resto é mais útil do que parece. Um número é par quando o resto da divisão por 2 é zero. Ele também ajuda a separar horas e minutos:

```python
total = 135
horas = total // 60
minutos = total % 60
print(f"{total} minutos são {horas} h e {minutos} min.")
```

```text
135 minutos são 2 h e 15 min.
```

## Quem é calculado primeiro

Vale a regra da matemática: primeiro as potências, depois multiplicação e divisão, por fim soma e subtração. Os parênteses mudam a ordem:

```python
print(7 + 9 / 2)
print((7 + 9) / 2)
```

```text
11.5
8.0
```

Na dúvida, use parênteses.

## Casas decimais

Para mostrar um valor com duas casas, escreva `:.2f` depois do nome, dentro das chaves:

```python
conta = 100
pessoas = 3
print(f"Cada um paga R$ {conta / pessoas:.2f}")
```

```text
Cada um paga R$ 33.33
```

=== Exercícios da aula 2

Agora é no Python. Antes de escrever o código, pense: qual é a entrada, o processamento e a saída?

## 1. Apresentação

Pergunte o nome e a cidade da pessoa e mostre uma frase com os dois, como `Carla mora em Manaus.`

## 2. Dobro e metade

Peça um número e mostre o dobro e a metade dele.

## 3. Troco

Peça o preço de um produto e o valor pago. Mostre o troco com duas casas decimais.

## 4. Semanas e dias

Peça uma quantidade de dias e mostre quantas semanas completas e quantos dias restantes ela tem. Para 17 dias, a resposta é 2 semanas e 3 dias.

## 5. Encontre o erro

Este programa deveria mostrar 30 quando a pessoa digita 10 e 20, mas mostra 1020. Por quê? Corrija.

```python
a = input("Primeiro número: ")
b = input("Segundo número: ")
print(a + b)
```

=== Respostas da aula 2

Existe mais de uma solução certa. Se a sua mostra o resultado esperado, ela vale.

## 1. Apresentação

```python
nome = input("Nome: ")
cidade = input("Cidade: ")
print(f"{nome} mora em {cidade}.")
```

```text
Nome: Carla
Cidade: Manaus
Carla mora em Manaus.
```

## 2. Dobro e metade

```python
numero = float(input("Número: "))
print(f"Dobro: {numero * 2}")
print(f"Metade: {numero / 2}")
```

```text
Número: 9
Dobro: 18.0
Metade: 4.5
```

## 3. Troco

```python
preco = float(input("Preço: "))
pago = float(input("Valor pago: "))
troco = pago - preco
print(f"Troco: R$ {troco:.2f}")
```

```text
Preço: 37.90
Valor pago: 50
Troco: R$ 12.10
```

## 4. Semanas e dias

```python
dias = int(input("Dias: "))
semanas = dias // 7
resto = dias % 7
print(f"{semanas} semanas e {resto} dias")
```

```text
Dias: 17
2 semanas e 3 dias
```

## 5. Encontre o erro

O `input` entrega textos, e `+` com textos junta em vez de somar. Falta converter:

```python
a = int(input("Primeiro número: "))
b = int(input("Segundo número: "))
print(a + b)
```

```text
Primeiro número: 10
Segundo número: 20
30
```
