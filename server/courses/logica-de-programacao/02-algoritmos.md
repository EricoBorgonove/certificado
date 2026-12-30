# Aula 1: O que é um algoritmo

=== O que é um algoritmo

Um **algoritmo** é uma sequência de passos, clara e com fim, para resolver um problema ou realizar uma tarefa.

Você já segue algoritmos todos os dias. Uma receita é um deles:

1. Ferva 200 ml de água.
2. Coloque uma colher de pó de café no filtro.
3. Despeje a água sobre o pó.
4. Espere a água passar.
5. Sirva.

## O que faz um bom algoritmo

- **Ordem.** Trocar os passos muda o resultado. Servir antes de passar o café não funciona.
- **Clareza.** Cada passo tem um só significado. "Coloque um pouco de pó" deixa dúvida; "coloque uma colher" não deixa.
- **Fim.** Em algum momento o algoritmo termina.

## Por que o computador exige tanta clareza

Uma pessoa completa o que falta. Se a receita não diz para pegar a xícara, você pega mesmo assim. O computador não: ele faz exatamente o que está escrito, na ordem em que está escrito, e nada além disso.

Por isso, quando um programa dá errado, quase sempre o computador fez o que mandamos. Nós é que mandamos algo diferente do que queríamos.

## Algoritmo, programa e linguagem

- **Algoritmo** é a ideia: os passos da solução. Pode estar no papel.
- **Linguagem de programação** é o idioma em que escrevemos os passos para o computador. Python é uma delas.
- **Programa** é o algoritmo escrito em uma linguagem.

> Primeiro pense nos passos, depois escreva o código. Quem começa pelo código costuma travar no meio.

=== Entrada, processamento e saída

Quase todo programa pode ser dividido em três partes:

- **Entrada**: os dados de que ele precisa.
- **Processamento**: o que ele faz com esses dados.
- **Saída**: o resultado que ele entrega.

## Um exemplo

Problema: calcular a média de duas notas.

- Entrada: a primeira nota e a segunda nota.
- Processamento: somar as duas notas e dividir por 2.
- Saída: a média.

Agora os passos, em português:

```text
Leia a primeira nota
Leia a segunda nota
Calcule a média: (primeira nota + segunda nota) dividido por 2
Mostre a média
```

Escrever os passos assim, em linguagem comum mas organizada, chama-se **pseudocódigo**. Ele não roda no computador. Serve para você pensar sem se preocupar com as regras da linguagem.

## O mesmo algoritmo em Python

Não se preocupe em entender cada detalhe agora. Repare só como as linhas acompanham o pseudocódigo:

```python
primeira = 7.0
segunda = 9.0
media = (primeira + segunda) / 2
print(media)
```

```text
8.0
```

## Três perguntas para começar qualquer problema

1. O que eu recebo?
2. O que eu preciso entregar?
3. Que passos levam de um ao outro?

=== Teste de mesa

O **teste de mesa** é executar o algoritmo no papel, fazendo o papel do computador: um passo por vez, anotando os valores. É a melhor forma de achar um erro de lógica.

## Um algoritmo para testar

```text
Comece com total valendo 0
Some 10 ao total
Some 5 ao total
Dobre o total
Mostre o total
```

Anote o valor de `total` depois de cada passo:

1. Comece com total valendo 0: total é **0**.
2. Some 10: total é **10**.
3. Some 5: total é **15**.
4. Dobre: total é **30**.
5. Mostre: aparece **30**.

## E se a ordem mudar?

Se dobrarmos antes de somar o 5, o resultado é outro:

1. Comece com 0: total é **0**.
2. Some 10: total é **10**.
3. Dobre: total é **20**.
4. Some 5: total é **25**.

Os passos são os mesmos, mas em outra ordem. O computador não avisa que você se enganou: ele mostra 25 e segue em frente. É o teste de mesa que revela o problema.

=== Exercícios da aula 1

Resolva no papel ou em um editor de texto. Ainda não é hora de usar Python.

## 1. Passos do dia a dia

Escreva um algoritmo para escovar os dentes, com 6 a 10 passos. Depois releia fingindo ser alguém que nunca viu uma escova. O que ficou faltando?

## 2. Entrada, processamento e saída

Diga o que é entrada, processamento e saída em cada caso:

- a) Calcular o troco de uma compra.
- b) Descobrir a idade de uma pessoa a partir do ano em que nasceu.

## 3. Pseudocódigo

Escreva o pseudocódigo que calcula quanto cada pessoa paga em uma conta de restaurante dividida igualmente.

## 4. Teste de mesa

Qual número aparece no fim?

```text
Comece com x valendo 4
Some 6 a x
Divida x por 2
Subtraia 1 de x
Mostre x
```

## 5. Encontre o erro

Este algoritmo deveria mostrar a média de duas notas. O que está errado?

```text
Leia a primeira nota
Mostre a média
Leia a segunda nota
Calcule a média: primeira nota + segunda nota dividido por 2
```

=== Respostas da aula 1

As respostas dos exercícios 1 e 3 podem ser diferentes das suas e estar igualmente certas.

## 1. Passos do dia a dia

```text
Pegue a escova e a pasta
Abra a pasta
Coloque pasta na escova
Feche a pasta
Escove todos os dentes por dois minutos
Enxágue a boca
Lave a escova
Guarde a escova e a pasta
```

É comum esquecer passos como abrir a pasta. Para o computador, um passo esquecido é um passo que não acontece.

## 2. Entrada, processamento e saída

- a) Entrada: o preço e o valor pago. Processamento: valor pago menos o preço. Saída: o troco.
- b) Entrada: o ano de nascimento e o ano atual. Processamento: ano atual menos ano de nascimento. Saída: a idade que a pessoa completa neste ano.

## 3. Pseudocódigo

```text
Leia o valor da conta
Leia o número de pessoas
Calcule a parte: valor da conta dividido pelo número de pessoas
Mostre a parte
```

## 4. Teste de mesa

Aparece **4**. O valor de x passa por 4, 10, 5 e 4.

## 5. Encontre o erro

Há dois erros:

- **Ordem**: a média é mostrada antes de a segunda nota ser lida e de a conta ser feita. Mostrar tem de ser o último passo.
- **Conta**: sem parênteses, só a segunda nota é dividida por 2. O certo é (primeira nota + segunda nota) dividido por 2.
