# Aula 6: Coleções

=== Listas

Guardar 30 notas em 30 variáveis seria inviável. Uma **lista** guarda vários valores em um só nome, na ordem em que você colocou. Em JavaScript, ela se chama **array**:

```javascript
const notas = [7.5, 9, 6];
console.log(notas.length);
console.log(notas.join(", "));
```

```text
3
7.5, 9, 6
```

`length` diz quantos itens há. `join` junta todos em um texto, com o separador que você escolher. Também é possível usar `console.log(notas)`, mas cada navegador mostra a lista de um jeito.

## A posição começa no zero

Cada item tem uma posição, chamada **índice**. A primeira é a **0**:

```javascript
const frutas = ["açaí", "cupuaçu", "banana"];
console.log(frutas[0]);
console.log(frutas[2]);
console.log(frutas[frutas.length - 1]);
console.log(frutas[3]);
```

```text
açaí
banana
banana
undefined
```

A última posição é sempre o tamanho menos 1. São três itens, mas as posições são 0, 1 e 2. A posição 3 não existe, e o JavaScript responde `undefined`, sem erro.

## Mudar a lista

```javascript
const frutas = ["açaí", "cupuaçu"];
frutas.push("manga");
frutas[0] = "graviola";
console.log(frutas.join(", "));
frutas.pop();
console.log(frutas.join(", "));
```

```text
graviola, cupuaçu, manga
graviola, cupuaçu
```

- `push` coloca um item no fim.
- `lista[posição] = valor` troca um item.
- `pop` tira o último item.

Repare que a lista é uma `const` e mesmo assim muda. `const` impede trocar a lista por outra, mas não impede mexer no que está dentro dela.

## Está na lista?

```javascript
const frutas = ["açaí", "manga"];
console.log(frutas.includes("manga"));
console.log(frutas.includes("uva"));
```

```text
true
false
```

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

```javascript
const cidades = ["Manaus", "Belém", "Recife", "Natal"];
console.log(cidades[0]);
console.log(cidades[cidades.length - 1]);
```

```text
Manaus
Natal
```

## 2. Fácil

```javascript
const frutas = [];
frutas.push("açaí");
frutas.push("manga");
frutas.push("caju");
console.log(frutas.length);
```

```text
3
```

## 3. Médio

```javascript
const numeros = [10, 20, 30, 40];
const ultimo = numeros.length - 1;
const reserva = numeros[0];
numeros[0] = numeros[ultimo];
numeros[ultimo] = reserva;
console.log(numeros.join(", "));
```

```text
40, 20, 30, 10
```

## 4. Difícil

```javascript
const nomes = [];
for (let vez = 1; vez <= 4; vez++) {
  const nome = prompt("Nome:");
  if (nomes.includes(nome)) {
    console.log("Já está na lista");
  } else {
    nomes.push(nome);
  }
}
console.log(`Guardados: ${nomes.length}`);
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

```javascript
const numeros = [1, 2, 3, 4, 5];
const primeiro = numeros[0];
for (let posicao = 0; posicao < numeros.length - 1; posicao++) {
  numeros[posicao] = numeros[posicao + 1];
}
numeros[numeros.length - 1] = primeiro;
console.log(numeros.join(", "));
```

```text
2, 3, 4, 5, 1
```

O laço para uma posição antes do fim. Se fosse até a última, `posicao + 1` ficaria fora da lista.

=== Percorrer listas

O `for...of` passa por todos os itens, um de cada vez:

```javascript
const alunos = ["Ana", "Bruno", "Carla"];
for (const aluno of alunos) {
  console.log(`Presente: ${aluno}`);
}
```

```text
Presente: Ana
Presente: Bruno
Presente: Carla
```

O laço funciona com 3 ou com 3 mil nomes, sem mudar nada.

## Com a posição

Quando a posição interessa, use o `for` com contador. Ele começa no 0 e vai enquanto for **menor** que o tamanho:

```javascript
const alunos = ["Ana", "Bruno"];
for (let posicao = 0; posicao < alunos.length; posicao++) {
  console.log(`${posicao + 1}. ${alunos[posicao]}`);
}
```

```text
1. Ana
2. Bruno
```

## Os padrões que você já conhece

O acumulador e o maior valor da aula anterior, agora com listas:

```javascript
const notas = [7.5, 9, 6];
let soma = 0;
let maior = notas[0];
for (const nota of notas) {
  soma += nota;
  if (nota > maior) {
    maior = nota;
  }
}
console.log(`Média: ${soma / notas.length}`);
console.log(`Maior: ${maior}`);
```

```text
Média: 7.5
Maior: 9
```

Para o maior e o menor, o JavaScript tem funções prontas. Os três pontos entregam os itens da lista um a um:

```javascript
const notas = [7.5, 9, 6];
console.log(Math.max(...notas));
console.log(Math.min(...notas));
```

```text
9
6
```

## Criar uma lista a partir de outra

Comece com uma lista vazia e acrescente só o que interessa:

```javascript
const notas = [7.5, 4, 9, 5.5];
const aprovadas = [];
for (const nota of notas) {
  if (nota >= 6) {
    aprovadas.push(nota);
  }
}
console.log(aprovadas.join(", "));
```

```text
7.5, 9
```

## Ordenar

`sort` coloca **textos** em ordem alfabética. Para números, é preciso dizer como comparar, senão ele os trata como textos:

```javascript
const nomes = ["Carla", "Ana", "Bruno"];
nomes.sort();
console.log(nomes.join(", "));

const numeros = [10, 9, 100];
numeros.sort();
console.log(numeros.join(", "));
numeros.sort((a, b) => a - b);
console.log(numeros.join(", "));
```

```text
Ana, Bruno, Carla
10, 100, 9
9, 10, 100
```

Por enquanto, guarde a receita: `sort((a, b) => a - b)` ordena números do menor para o maior.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Cumprimente cada pessoa da lista `Ana, Bruno, Carla` com `Oi, Ana!` e assim por diante.

### 2. Fácil

Some os preços `10, 25, 7` com um laço.

### 3. Médio

A partir da lista `1, 2, 3, 4, 5, 6`, crie outra só com o dobro dos números pares.

### 4. Difícil

Crie a função `inverter`, que retorna uma nova lista com os itens de trás para a frente, sem usar uma função pronta para isso.

### 5. Muito difícil

Crie a função `ordenar`, que coloca uma lista de números em ordem crescente sem usar uma função pronta para isso. Uma ideia: para cada posição, procure o menor número dali em diante e troque os dois de lugar.

=== Respostas: Percorrer listas

## 1. Fácil

```javascript
const nomes = ["Ana", "Bruno", "Carla"];
for (const nome of nomes) {
  console.log(`Oi, ${nome}!`);
}
```

```text
Oi, Ana!
Oi, Bruno!
Oi, Carla!
```

## 2. Fácil

```javascript
const precos = [10, 25, 7];
let total = 0;
for (const preco of precos) {
  total += preco;
}
console.log(total);
```

```text
42
```

## 3. Médio

```javascript
const numeros = [1, 2, 3, 4, 5, 6];
const dobros = [];
for (const numero of numeros) {
  if (numero % 2 === 0) {
    dobros.push(numero * 2);
  }
}
console.log(dobros.join(", "));
```

```text
4, 8, 12
```

## 4. Difícil

```javascript
function inverter(lista) {
  const invertida = [];
  for (let posicao = lista.length - 1; posicao >= 0; posicao--) {
    invertida.push(lista[posicao]);
  }
  return invertida;
}

console.log(inverter([1, 2, 3]).join(", "));
```

```text
3, 2, 1
```

A última posição é o tamanho menos 1, e a contagem precisa chegar até a posição 0.

## 5. Muito difícil

```javascript
function ordenar(lista) {
  for (let inicio = 0; inicio < lista.length; inicio++) {
    let menor = inicio;
    for (let posicao = inicio + 1; posicao < lista.length; posicao++) {
      if (lista[posicao] < lista[menor]) {
        menor = posicao;
      }
    }
    const reserva = lista[inicio];
    lista[inicio] = lista[menor];
    lista[menor] = reserva;
  }
  return lista;
}

console.log(ordenar([5, 2, 9, 1, 7]).join(", "));
```

```text
1, 2, 5, 7, 9
```

`menor` guarda a **posição** do menor número, não o valor. Este método se chama ordenação por seleção.

=== Conjuntos e desestruturação

## Conjunto: sem repetição

Um **conjunto**, criado com `new Set`, guarda cada valor uma única vez:

```javascript
const inscritos = ["Ana", "Bruno", "Ana", "Carla", "Bruno"];
const unicos = new Set(inscritos);
console.log(inscritos.length);
console.log(unicos.size);
```

```text
5
3
```

Na lista, o tamanho é `length`. No conjunto, é `size`.

- `add` acrescenta um valor. Se ele já estiver lá, nada muda.
- `has` diz se o valor está no conjunto.
- `for...of` percorre os valores, como em uma lista.

```javascript
const sexta = new Set(["Ana", "Bruno"]);
const sabado = new Set(["Bruno", "Davi"]);
sexta.add("Bruno");
sexta.add("Carla");
for (const nome of sexta) {
  if (sabado.has(nome)) {
    console.log(`${nome} veio nos dois dias`);
  } else {
    console.log(`${nome} veio só na sexta`);
  }
}
```

```text
Ana veio só na sexta
Bruno veio nos dois dias
Carla veio só na sexta
```

Para transformar um conjunto em lista, use os três pontos: `[...sexta]`.

## Desestruturação: separar uma lista em variáveis

Quando uma lista tem poucos valores com posição certa, dá para separar tudo em uma linha:

```javascript
const manaus = [-3.1, -60];
const [latitude, longitude] = manaus;
console.log(latitude);
console.log(longitude);
```

```text
-3.1
-60
```

Com isso, uma função pode entregar dois valores de uma vez:

```javascript
function menorEMaior(numeros) {
  return [Math.min(...numeros), Math.max(...numeros)];
}

const [menor, maior] = menorEMaior([4, 9, 2]);
console.log(menor);
console.log(maior);
```

```text
2
9
```

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Um ponto do mapa é a lista `[3, 4]`. Separe-o em `x` e `y` em uma só linha e mostre a soma dos dois.

### 2. Fácil

Quantas cores diferentes há em `azul, verde, azul, rosa, verde`? Use um conjunto.

### 3. Médio

Crie a função `resumo`, que recebe uma lista de números e retorna três valores de uma vez: o menor, o maior e a média.

### 4. Difícil

Inscreveram-se Ana, Bruno, Carla e Davi. Compareceram Bruno, Davi e Eva. Mostre, em ordem alfabética, quem faltou e quem veio sem inscrição.

### 5. Muito difícil

Crie a função `repetidos`, que retorna, em ordem crescente, os números que aparecem mais de uma vez em uma lista, cada um uma única vez. Percorra a lista só uma vez. Para `3, 5, 3, 8, 5, 3`, a resposta é `3, 5`. Dica: `add` acrescenta um valor a um conjunto.

=== Respostas: Conjuntos e desestruturação

## 1. Fácil

```javascript
const ponto = [3, 4];
const [x, y] = ponto;
console.log(x + y);
```

```text
7
```

## 2. Fácil

```javascript
const cores = ["azul", "verde", "azul", "rosa", "verde"];
console.log(new Set(cores).size);
```

```text
3
```

## 3. Médio

```javascript
function resumo(numeros) {
  let menor = numeros[0];
  let maior = numeros[0];
  let soma = 0;
  for (const numero of numeros) {
    if (numero < menor) {
      menor = numero;
    }
    if (numero > maior) {
      maior = numero;
    }
    soma += numero;
  }
  return [menor, maior, soma / numeros.length];
}

const [menor, maior, media] = resumo([4, 10, 7]);
console.log(menor);
console.log(maior);
console.log(media);
```

```text
4
10
7
```

## 4. Difícil

```javascript
const inscritos = new Set(["Ana", "Bruno", "Carla", "Davi"]);
const presentes = new Set(["Bruno", "Davi", "Eva"]);

function soNoPrimeiro(primeiro, segundo) {
  const resultado = [];
  for (const nome of primeiro) {
    if (!segundo.has(nome)) {
      resultado.push(nome);
    }
  }
  return resultado.sort();
}

console.log(`Faltaram: ${soNoPrimeiro(inscritos, presentes).join(", ")}`);
console.log(`Sem inscrição: ${soNoPrimeiro(presentes, inscritos).join(", ")}`);
```

```text
Faltaram: Ana, Carla
Sem inscrição: Eva
```

A mesma função responde às duas perguntas: basta trocar a ordem dos conjuntos.

## 5. Muito difícil

```javascript
function repetidos(lista) {
  const vistos = new Set();
  const repetidosNaLista = new Set();
  for (const numero of lista) {
    if (vistos.has(numero)) {
      repetidosNaLista.add(numero);
    }
    vistos.add(numero);
  }
  return [...repetidosNaLista].sort((a, b) => a - b);
}

console.log(repetidos([3, 5, 3, 8, 5, 3]).join(", "));
```

```text
3, 5
```

Um conjunto guarda o que já passou, e o outro, o que passou de novo. Os três pontos em `[...conjunto]` transformam o conjunto em lista.

=== Objetos

Na lista, você encontra um valor pela posição. No **objeto**, encontra por um nome, chamado **chave**, como quem procura uma palavra e acha o significado:

```javascript
const aluno = { nome: "Ana", idade: 20, cidade: "Manaus" };
console.log(aluno.nome);
console.log(aluno["idade"]);
```

```text
Ana
20
```

Cada item é um par: a chave, dois-pontos e o valor. Há duas formas de ler:

- `aluno.nome`, com ponto, quando você sabe a chave.
- `aluno[variavel]`, com colchetes, quando a chave está em uma variável ou tem espaços.

## Incluir, trocar e apagar

```javascript
const estoque = { caneta: 10, caderno: 4 };
estoque.borracha = 25;
estoque.caneta = 8;
delete estoque.caderno;
for (const [produto, quantidade] of Object.entries(estoque)) {
  console.log(`${produto}: ${quantidade}`);
}
```

```text
caneta: 8
borracha: 25
```

Se a chave não existe, o JavaScript cria. Se já existe, troca o valor.

`Object.entries` entrega os pares, um por volta, e a desestruturação separa a chave do valor.

## Quando a chave pode não existir

Uma chave que não existe vale `undefined`. Com `??`, você escolhe a resposta para esse caso. Com `in`, pergunta se ela existe:

```javascript
const estoque = { caneta: 8 };
console.log(estoque.borracha);
console.log(estoque.borracha ?? 0);
console.log("caneta" in estoque);
```

```text
undefined
0
true
```

## Contar com um objeto

```javascript
const votos = ["sim", "não", "sim", "sim"];
const contagem = {};
for (const voto of votos) {
  contagem[voto] = (contagem[voto] ?? 0) + 1;
}
console.log(contagem["sim"]);
console.log(contagem["não"]);
```

```text
3
1
```

## Qual coleção escolher?

- **Lista**: vários itens em ordem. É a escolha mais comum.
- **Conjunto**: quando não pode haver repetição.
- **Objeto**: quando você quer encontrar um valor pelo nome.

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Guarde o título, o autor e o ano de um livro em um objeto. Mostre o título e o ano.

### 2. Fácil

Comece com os preços `café: 5` e `suco: 8`. Mude o café para 6, acrescente `bolo: 7` e mostre todos.

### 3. Médio

Conte quantas vezes cada letra aparece na palavra `banana`.

### 4. Difícil

Um objeto guarda os preços (`arroz: 6`, `café: 15`, `leite: 5`) e outro guarda as quantidades compradas (`arroz: 2`, `café: 1`, `queijo: 1`). Mostre o total da compra e avise quando um produto não tiver preço.

### 5. Muito difícil

Uma lista guarda vendas, cada uma com vendedor e valor: Ana 100, Bruno 250, Ana 200, Carla 90. Mostre o total de cada vendedor e, no fim, quem vendeu mais.

=== Respostas: Objetos

## 1. Fácil

```javascript
const livro = { titulo: "Dom Casmurro", autor: "Machado de Assis", ano: 1899 };
console.log(livro.titulo);
console.log(livro.ano);
```

```text
Dom Casmurro
1899
```

## 2. Fácil

```javascript
const precos = { café: 5, suco: 8 };
precos["café"] = 6;
precos["bolo"] = 7;
for (const [produto, preco] of Object.entries(precos)) {
  console.log(`${produto}: R$ ${preco}`);
}
```

```text
café: R$ 6
suco: R$ 8
bolo: R$ 7
```

## 3. Médio

```javascript
const contagem = {};
for (const letra of "banana") {
  contagem[letra] = (contagem[letra] ?? 0) + 1;
}
for (const [letra, vezes] of Object.entries(contagem)) {
  console.log(`${letra}: ${vezes}`);
}
```

```text
b: 1
a: 3
n: 2
```

## 4. Difícil

```javascript
const precos = { arroz: 6, café: 15, leite: 5 };
const compra = { arroz: 2, café: 1, queijo: 1 };
let total = 0;
for (const [produto, quantidade] of Object.entries(compra)) {
  if (produto in precos) {
    total += precos[produto] * quantidade;
  } else {
    console.log(`Sem preço: ${produto}`);
  }
}
console.log(`Total: R$ ${total}`);
```

```text
Sem preço: queijo
Total: R$ 27
```

## 5. Muito difícil

```javascript
const vendas = [
  { vendedor: "Ana", valor: 100 },
  { vendedor: "Bruno", valor: 250 },
  { vendedor: "Ana", valor: 200 },
  { vendedor: "Carla", valor: 90 },
];

const totais = {};
for (const venda of vendas) {
  const nome = venda.vendedor;
  totais[nome] = (totais[nome] ?? 0) + venda.valor;
}

let melhor = "";
let maior = 0;
for (const [nome, total] of Object.entries(totais)) {
  console.log(`${nome}: ${total}`);
  if (total > maior) {
    maior = total;
    melhor = nome;
  }
}
console.log(`Quem vendeu mais: ${melhor}`);
```

```text
Ana: 300
Bruno: 250
Carla: 90
Quem vendeu mais: Ana
```

O problema tem duas etapas: primeiro juntar as vendas de cada pessoa, depois procurar o maior total. Bruno fez a maior venda, mas Ana vendeu mais no total.

=== Exercícios da aula 6

## 1. Lista de compras

Peça itens até a pessoa digitar `fim`. Depois, mostre a lista numerada.

## 2. Acima da média

Com a lista `[5, 8, 7, 10, 4]`, mostre a média e quantas notas ficaram acima dela.

## 3. Sem repetição

Crie a função `contarDiferentes(lista)`, que retorna quantos valores diferentes há em uma lista.

## 4. Agenda

Com o objeto `{ Ana: "9999-1111", Bruno: "9999-2222" }`, peça um nome e mostre o telefone. Se o nome não estiver na agenda, mostre `Contato não encontrado`.

## 5. Encontre o erro

Este programa deveria mostrar o último nome, mas mostra `undefined`. Por quê?

```javascript
const nomes = ["Ana", "Bruno", "Carla"];
console.log(nomes[nomes.length]);
```

=== Respostas da aula 6

## 1. Lista de compras

```javascript
const compras = [];
while (true) {
  const item = prompt("Item (ou fim):");
  if (item === "fim") {
    break;
  }
  compras.push(item);
}

for (let posicao = 0; posicao < compras.length; posicao++) {
  console.log(`${posicao + 1}. ${compras[posicao]}`);
}
```

```text
Item (ou fim): arroz
Item (ou fim): café
Item (ou fim): fim
1. arroz
2. café
```

## 2. Acima da média

```javascript
const notas = [5, 8, 7, 10, 4];
let soma = 0;
for (const nota of notas) {
  soma += nota;
}
const media = soma / notas.length;

let acima = 0;
for (const nota of notas) {
  if (nota > media) {
    acima += 1;
  }
}
console.log(`Média: ${media}`);
console.log(`Acima da média: ${acima}`);
```

```text
Média: 6.8
Acima da média: 3
```

## 3. Sem repetição

```javascript
function contarDiferentes(lista) {
  return new Set(lista).size;
}

console.log(contarDiferentes([1, 2, 2, 3, 1]));
```

```text
3
```

## 4. Agenda

```javascript
const agenda = { Ana: "9999-1111", Bruno: "9999-2222" };
const nome = prompt("Nome:");
console.log(agenda[nome] ?? "Contato não encontrado");
```

```text
Nome: Davi
Contato não encontrado
```

## 5. Encontre o erro

`nomes.length` é 3, mas as posições vão de 0 a 2. A última é `nomes.length - 1`:

```javascript
const nomes = ["Ana", "Bruno", "Carla"];
console.log(nomes[nomes.length - 1]);
```

```text
Carla
```
