# Aula 6: Coleções

=== Listas

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Crie uma lista com quatro cidades e mostre a primeira e a última.

### 2. Fácil

Comece com uma lista vazia, acrescente três frutas e mostre quantas há.

### 3. Médio

Troque de lugar o primeiro e o último item de uma lista. O programa deve funcionar com listas de qualquer tamanho a partir de 1.

### 4. Difícil

Peça 4 nomes e guarde em uma lista, sem repetir: se o nome já estiver nela, avise. No fim, mostre quantos foram guardados.

### 5. Muito difícil

Gire uma lista uma posição para a esquerda: `1, 2, 3, 4, 5` vira `2, 3, 4, 5, 1`. Trabalhe só com as posições, sem remover nem acrescentar itens.

=== Respostas: Listas

## 1. Fácil

```python
cidades = ["Manaus", "Belém", "Recife", "Natal"]
print(cidades[0])
print(cidades[-1])
```

```text
Manaus
Natal
```

## 2. Fácil

```python
frutas = []
frutas.append("açaí")
frutas.append("manga")
frutas.append("caju")
print(len(frutas))
```

```text
3
```

## 3. Médio

```python
numeros = [10, 20, 30, 40]
reserva = numeros[0]
numeros[0] = numeros[-1]
numeros[-1] = reserva
print(numeros)
```

```text
[40, 20, 30, 10]
```

## 4. Difícil

```python
nomes = []
for vez in range(4):
    nome = input("Nome: ")
    if nome in nomes:
        print("Já está na lista")
    else:
        nomes.append(nome)
print(f"Guardados: {len(nomes)}")
```

```text
Nome: Ana
Nome: Bruno
Nome: Ana
Já está na lista
Nome: Carla
Guardados: 3
```

## 5. Muito difícil

```python
numeros = [1, 2, 3, 4, 5]
primeiro = numeros[0]
for posicao in range(len(numeros) - 1):
    numeros[posicao] = numeros[posicao + 1]
numeros[-1] = primeiro
print(numeros)
```

```text
[2, 3, 4, 5, 1]
```

O laço para uma posição antes do fim. Se fosse até a última, `posicao + 1` ficaria fora da lista.

=== Percorrer listas

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Cumprimente cada pessoa da lista `Ana, Bruno, Carla` com `Oi, Ana!` e assim por diante.

### 2. Fácil

Some os preços `10, 25, 7` com um laço, sem usar `sum`.

### 3. Médio

A partir da lista `1, 2, 3, 4, 5, 6`, crie outra só com o dobro dos números pares.

### 4. Difícil

Crie a função `inverter`, que retorna uma nova lista com os itens de trás para a frente, sem usar uma função pronta para isso.

### 5. Muito difícil

Crie a função `ordenar`, que coloca uma lista de números em ordem crescente sem usar uma função pronta para isso. Uma ideia: para cada posição, procure o menor número dali em diante e troque os dois de lugar.

=== Respostas: Percorrer listas

## 1. Fácil

```python
nomes = ["Ana", "Bruno", "Carla"]
for nome in nomes:
    print(f"Oi, {nome}!")
```

```text
Oi, Ana!
Oi, Bruno!
Oi, Carla!
```

## 2. Fácil

```python
precos = [10, 25, 7]
total = 0
for preco in precos:
    total += preco
print(total)
```

```text
42
```

## 3. Médio

```python
numeros = [1, 2, 3, 4, 5, 6]
dobros = []
for numero in numeros:
    if numero % 2 == 0:
        dobros.append(numero * 2)
print(dobros)
```

```text
[4, 8, 12]
```

## 4. Difícil

```python
def inverter(lista):
    invertida = []
    for posicao in range(len(lista) - 1, -1, -1):
        invertida.append(lista[posicao])
    return invertida

print(inverter([1, 2, 3]))
```

```text
[3, 2, 1]
```

A última posição é o tamanho menos 1, e a contagem precisa chegar até a posição 0.

## 5. Muito difícil

```python
def ordenar(lista):
    for inicio in range(len(lista)):
        menor = inicio
        for posicao in range(inicio + 1, len(lista)):
            if lista[posicao] < lista[menor]:
                menor = posicao
        reserva = lista[inicio]
        lista[inicio] = lista[menor]
        lista[menor] = reserva
    return lista

print(ordenar([5, 2, 9, 1, 7]))
```

```text
[1, 2, 5, 7, 9]
```

`menor` guarda a **posição** do menor número, não o valor. Este método se chama ordenação por seleção.

=== Tuplas e conjuntos

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Um ponto do mapa é a tupla `(3, 4)`. Separe-o em `x` e `y` em uma só linha e mostre a soma dos dois.

### 2. Fácil

Quantas cores diferentes há em `azul, verde, azul, rosa, verde`? Use um conjunto.

### 3. Médio

Crie a função `resumo`, que recebe uma lista de números e retorna três valores de uma vez: o menor, o maior e a média.

### 4. Difícil

Inscreveram-se Ana, Bruno, Carla e Davi. Compareceram Bruno, Davi e Eva. Mostre, em ordem alfabética, quem faltou e quem veio sem inscrição.

### 5. Muito difícil

Crie a função `repetidos`, que retorna, em ordem crescente, os números que aparecem mais de uma vez em uma lista, cada um uma única vez. Percorra a lista só uma vez. Para `3, 5, 3, 8, 5, 3`, a resposta é `3, 5`. Dica: `add` acrescenta um valor a um conjunto.

=== Respostas: Tuplas e conjuntos

## 1. Fácil

```python
ponto = (3, 4)
x, y = ponto
print(x + y)
```

```text
7
```

## 2. Fácil

```python
cores = ["azul", "verde", "azul", "rosa", "verde"]
print(len(set(cores)))
```

```text
3
```

## 3. Médio

```python
def resumo(numeros):
    return min(numeros), max(numeros), sum(numeros) / len(numeros)

menor, maior, media = resumo([4, 10, 7])
print(menor)
print(maior)
print(media)
```

```text
4
10
7.0
```

## 4. Difícil

```python
inscritos = {"Ana", "Bruno", "Carla", "Davi"}
presentes = {"Bruno", "Davi", "Eva"}
print("Faltaram:", sorted(inscritos - presentes))
print("Sem inscrição:", sorted(presentes - inscritos))
```

```text
Faltaram: ['Ana', 'Carla']
Sem inscrição: ['Eva']
```

A ordem importa: `inscritos - presentes` e `presentes - inscritos` são perguntas diferentes.

## 5. Muito difícil

```python
def repetidos(lista):
    vistos = set()
    repetidos_na_lista = set()
    for numero in lista:
        if numero in vistos:
            repetidos_na_lista.add(numero)
        vistos.add(numero)
    return sorted(repetidos_na_lista)

print(repetidos([3, 5, 3, 8, 5, 3]))
```

```text
[3, 5]
```

Um conjunto guarda o que já passou, e o outro, o que passou de novo.

=== Dicionários

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Guarde o título, o autor e o ano de um livro em um dicionário. Mostre o título e o ano.

### 2. Fácil

Comece com os preços `café: 5` e `suco: 8`. Mude o café para 6, acrescente `bolo: 7` e mostre todos.

### 3. Médio

Conte quantas vezes cada letra aparece na palavra `banana`.

### 4. Difícil

Um dicionário guarda os preços (`arroz: 6`, `café: 15`, `leite: 5`) e outro guarda as quantidades compradas (`arroz: 2`, `café: 1`, `queijo: 1`). Mostre o total da compra e avise quando um produto não tiver preço.

### 5. Muito difícil

Uma lista guarda vendas, cada uma com vendedor e valor: Ana 100, Bruno 250, Ana 200, Carla 90. Mostre o total de cada vendedor e, no fim, quem vendeu mais.

=== Respostas: Dicionários

## 1. Fácil

```python
livro = {"titulo": "Dom Casmurro", "autor": "Machado de Assis", "ano": 1899}
print(livro["titulo"])
print(livro["ano"])
```

```text
Dom Casmurro
1899
```

## 2. Fácil

```python
precos = {"café": 5, "suco": 8}
precos["café"] = 6
precos["bolo"] = 7
for produto, preco in precos.items():
    print(f"{produto}: R$ {preco}")
```

```text
café: R$ 6
suco: R$ 8
bolo: R$ 7
```

## 3. Médio

```python
contagem = {}
for letra in "banana":
    contagem[letra] = contagem.get(letra, 0) + 1
for letra, vezes in contagem.items():
    print(f"{letra}: {vezes}")
```

```text
b: 1
a: 3
n: 2
```

## 4. Difícil

```python
precos = {"arroz": 6, "café": 15, "leite": 5}
compra = {"arroz": 2, "café": 1, "queijo": 1}
total = 0
for produto, quantidade in compra.items():
    if produto in precos:
        total += precos[produto] * quantidade
    else:
        print(f"Sem preço: {produto}")
print(f"Total: R$ {total}")
```

```text
Sem preço: queijo
Total: R$ 27
```

## 5. Muito difícil

```python
vendas = [
    {"vendedor": "Ana", "valor": 100},
    {"vendedor": "Bruno", "valor": 250},
    {"vendedor": "Ana", "valor": 200},
    {"vendedor": "Carla", "valor": 90},
]

totais = {}
for venda in vendas:
    nome = venda["vendedor"]
    totais[nome] = totais.get(nome, 0) + venda["valor"]

melhor = ""
maior = 0
for nome, total in totais.items():
    print(f"{nome}: {total}")
    if total > maior:
        maior = total
        melhor = nome
print(f"Quem vendeu mais: {melhor}")
```

```text
Ana: 300
Bruno: 250
Carla: 90
Quem vendeu mais: Ana
```

O problema tem duas etapas: primeiro juntar as vendas de cada pessoa, depois procurar o maior total. Bruno fez a maior venda, mas Ana vendeu mais no total.
