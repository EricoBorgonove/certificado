# Aula 6: Coleções

=== Listas

Guardar 30 notas em 30 variáveis seria inviável. Uma **lista** guarda vários valores em um só nome, na ordem em que você colocou:

```python
notas = [7.5, 9.0, 6.0]
print(notas)
print(len(notas))
```

```text
[7.5, 9.0, 6.0]
3
```

`len` diz quantos itens há.

## A posição começa no zero

Cada item tem uma posição, chamada **índice**. A primeira é a **0**:

```python
frutas = ["açaí", "cupuaçu", "banana"]
print(frutas[0])
print(frutas[2])
print(frutas[-1])
```

```text
açaí
banana
banana
```

O índice `-1` é um atalho para o último item. Uma posição que não existe dá erro:

```python
frutas = ["açaí", "cupuaçu", "banana"]
print(frutas[3])
```

```text
IndexError: list index out of range
```

São três itens, mas as posições são 0, 1 e 2.

## Mudar a lista

```python
frutas = ["açaí", "cupuaçu"]
frutas.append("manga")
frutas[0] = "graviola"
frutas.remove("cupuaçu")
print(frutas)
```

```text
['graviola', 'manga']
```

- `append` coloca um item no fim.
- `lista[posição] = valor` troca um item.
- `remove` tira o item com aquele valor.

## Está na lista?

```python
frutas = ["açaí", "manga"]
print("manga" in frutas)
print("uva" in frutas)
```

```text
True
False
```

=== Percorrer listas

O `for` passa por todos os itens, um de cada vez:

```python
alunos = ["Ana", "Bruno", "Carla"]
for aluno in alunos:
    print(f"Presente: {aluno}")
```

```text
Presente: Ana
Presente: Bruno
Presente: Carla
```

O laço funciona com 3 ou com 3 mil nomes, sem mudar nada.

## Com a posição

`enumerate` entrega a posição junto com o item. O `start=1` faz a contagem começar no 1:

```python
alunos = ["Ana", "Bruno"]
for posicao, aluno in enumerate(alunos, start=1):
    print(f"{posicao}. {aluno}")
```

```text
1. Ana
2. Bruno
```

## Os padrões que você já conhece

O acumulador e o maior valor da aula anterior, agora com listas:

```python
notas = [7.5, 9.0, 6.0]
soma = 0
maior = notas[0]
for nota in notas:
    soma += nota
    if nota > maior:
        maior = nota
print(f"Média: {soma / len(notas)}")
print(f"Maior: {maior}")
```

```text
Média: 7.5
Maior: 9.0
```

Como isso é muito comum, o Python já traz pronto:

```python
notas = [7.5, 9.0, 6.0]
print(sum(notas) / len(notas))
print(max(notas))
print(min(notas))
print(sorted(notas))
```

```text
7.5
9.0
6.0
[6.0, 7.5, 9.0]
```

## Criar uma lista a partir de outra

Comece com uma lista vazia e acrescente só o que interessa:

```python
notas = [7.5, 4.0, 9.0, 5.5]
aprovadas = []
for nota in notas:
    if nota >= 6:
        aprovadas.append(nota)
print(aprovadas)
```

```text
[7.5, 9.0]
```

=== Tuplas e conjuntos

## Tupla: uma lista que não muda

Use **tupla**, com parênteses, para valores que andam juntos e não devem ser alterados:

```python
manaus = (-3.1, -60.0)
latitude, longitude = manaus
print(latitude)
print(longitude)
```

```text
-3.1
-60.0
```

A segunda linha separa a tupla em duas variáveis. Tentar trocar um item dá erro:

```python
manaus = (-3.1, -60.0)
manaus[0] = 5
```

```text
TypeError: 'tuple' object does not support item assignment
```

Uma função também pode retornar dois valores de uma vez, em uma tupla:

```python
def menor_e_maior(numeros):
    return min(numeros), max(numeros)

menor, maior = menor_e_maior([4, 9, 2])
print(menor, maior)
```

```text
2 9
```

## Conjunto: sem repetição

Um **conjunto**, com chaves, guarda cada valor uma única vez e não tem ordem:

```python
inscritos = ["Ana", "Bruno", "Ana", "Carla", "Bruno"]
unicos = set(inscritos)
print(len(inscritos))
print(len(unicos))
```

```text
5
3
```

Ele também compara grupos. O `sorted` abaixo serve para mostrar os nomes em ordem:

```python
sexta = {"Ana", "Bruno", "Carla"}
sabado = {"Bruno", "Carla", "Davi"}
print(sorted(sexta & sabado))
print(sorted(sexta | sabado))
print(sorted(sexta - sabado))
```

```text
['Bruno', 'Carla']
['Ana', 'Bruno', 'Carla', 'Davi']
['Ana']
```

- `&` traz quem está nos dois.
- `|` traz todos, sem repetir.
- `-` traz quem está só no primeiro.

=== Dicionários

Na lista, você encontra um valor pela posição. No **dicionário**, encontra por uma **chave**, como quem procura uma palavra e acha o significado:

```python
aluno = {"nome": "Ana", "idade": 20, "cidade": "Manaus"}
print(aluno["nome"])
print(aluno["idade"])
```

```text
Ana
20
```

Cada item é um par: a chave, dois-pontos e o valor.

## Incluir, trocar e apagar

```python
estoque = {"caneta": 10, "caderno": 4}
estoque["lápis"] = 25
estoque["caneta"] = 8
del estoque["caderno"]
print(estoque)
```

```text
{'caneta': 8, 'lápis': 25}
```

Se a chave não existe, o Python cria. Se já existe, troca o valor.

## Quando a chave pode não existir

`estoque["borracha"]` daria erro (`KeyError`). Com `get`, você escolhe a resposta para esse caso:

```python
estoque = {"caneta": 8}
print(estoque.get("borracha", 0))
print("caneta" in estoque)
```

```text
0
True
```

## Percorrer

`items` entrega a chave e o valor:

```python
notas = {"Ana": 8.5, "Bruno": 5.0}
for nome, nota in notas.items():
    print(f"{nome}: {nota}")
```

```text
Ana: 8.5
Bruno: 5.0
```

## Contar com um dicionário

```python
votos = ["sim", "não", "sim", "sim"]
contagem = {}
for voto in votos:
    contagem[voto] = contagem.get(voto, 0) + 1
print(contagem)
```

```text
{'sim': 3, 'não': 1}
```

## Qual coleção escolher?

- **Lista**: vários itens em ordem, que podem mudar. É a escolha mais comum.
- **Tupla**: poucos valores que andam juntos e não mudam.
- **Conjunto**: quando não pode haver repetição.
- **Dicionário**: quando você quer encontrar um valor pelo nome.

=== Exercícios da aula 6

## 1. Lista de compras

Peça itens até a pessoa digitar `fim`. Depois, mostre a lista numerada.

## 2. Acima da média

Com a lista `[5, 8, 7, 10, 4]`, mostre a média e quantas notas ficaram acima dela.

## 3. Sem repetição

Crie a função `contar_diferentes(lista)`, que retorna quantos valores diferentes há em uma lista.

## 4. Agenda

Com o dicionário `{"Ana": "9999-1111", "Bruno": "9999-2222"}`, peça um nome e mostre o telefone. Se o nome não estiver na agenda, mostre `Contato não encontrado`.

## 5. Encontre o erro

Este programa deveria mostrar o último nome, mas dá erro. Por quê?

```python
nomes = ["Ana", "Bruno", "Carla"]
print(nomes[len(nomes)])
```

=== Respostas da aula 6

## 1. Lista de compras

```python
compras = []
while True:
    item = input("Item (ou fim): ")
    if item == "fim":
        break
    compras.append(item)

for posicao, item in enumerate(compras, start=1):
    print(f"{posicao}. {item}")
```

```text
Item (ou fim): arroz
Item (ou fim): café
Item (ou fim): fim
1. arroz
2. café
```

## 2. Acima da média

```python
notas = [5, 8, 7, 10, 4]
media = sum(notas) / len(notas)
acima = 0
for nota in notas:
    if nota > media:
        acima += 1
print(f"Média: {media}")
print(f"Acima da média: {acima}")
```

```text
Média: 6.8
Acima da média: 3
```

## 3. Sem repetição

```python
def contar_diferentes(lista):
    return len(set(lista))

print(contar_diferentes([1, 2, 2, 3, 1]))
```

```text
3
```

## 4. Agenda

```python
agenda = {"Ana": "9999-1111", "Bruno": "9999-2222"}
nome = input("Nome: ")
print(agenda.get(nome, "Contato não encontrado"))
```

```text
Nome: Davi
Contato não encontrado
```

## 5. Encontre o erro

`len(nomes)` é 3, mas as posições vão de 0 a 2. A última é `len(nomes) - 1` ou, mais simples, `-1`:

```python
nomes = ["Ana", "Bruno", "Carla"]
print(nomes[-1])
```

```text
Carla
```
