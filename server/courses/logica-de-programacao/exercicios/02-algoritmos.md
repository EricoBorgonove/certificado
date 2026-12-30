# Aula 1: O que é um algoritmo

=== O que é um algoritmo

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Quais destes são algoritmos? Explique.

- a) "Seja mais organizado."
- b) "Desligue o disjuntor. Retire a lâmpada queimada. Coloque a nova. Ligue o disjuntor."
- c) "Arroz, feijão, café e açúcar."

### 2. Fácil

Coloque os passos na ordem certa para enviar uma carta: feche o envelope; escreva a carta; entregue no correio; coloque a carta no envelope; escreva o endereço no envelope.

### 3. Médio

Reescreva cada passo para que não deixe dúvida: "asse por um tempo", "coloque um pouco de sal" e "espere esfriar".

### 4. Difícil

Há uma pilha de cartas numeradas, viradas para baixo. Você só pode olhar uma carta por vez e só pode guardar uma na mão. Escreva um algoritmo para terminar com a maior carta na mão.

### 5. Muito difícil

Um barqueiro precisa atravessar um rio com um lobo, uma cabra e um repolho. No barco cabem ele e mais um. Sem ele por perto, o lobo come a cabra e a cabra come o repolho. Escreva os passos para levar os três ao outro lado.

=== Respostas: O que é um algoritmo

## 1. Fácil

Só o **b**: tem passos claros, em ordem, e termina. O **a** é um conselho, sem passos. O **c** é uma lista de itens, não de ações.

## 2. Fácil

1. Escreva a carta.
2. Coloque a carta no envelope.
3. Feche o envelope.
4. Escreva o endereço no envelope.
5. Entregue no correio.

O endereço também pode vir antes. O que não pode é fechar o envelope vazio.

## 3. Médio

Uma solução possível:

- Asse por 40 minutos a 180 graus.
- Coloque uma colher de chá de sal.
- Espere 15 minutos fora do forno.

Os números podem ser outros. O importante é que duas pessoas façam a mesma coisa ao ler o passo.

## 4. Difícil

```text
Pegue a primeira carta e fique com ela na mão
Enquanto houver cartas na pilha:
    Vire a próxima carta
    Se ela for maior que a da mão, troque: fique com ela e descarte a outra
    Senão, descarte a carta virada
A carta na mão é a maior
```

É assim que um programa encontra o maior valor de uma lista, como você verá na aula 6.

## 5. Muito difícil

1. Leve a cabra.
2. Volte sozinho.
3. Leve o lobo.
4. Volte com a cabra.
5. Leve o repolho.
6. Volte sozinho.
7. Leve a cabra.

O segredo está no passo 4: às vezes é preciso desfazer uma parte para avançar. Trocar o lobo e o repolho de lugar também funciona.

=== Entrada, processamento e saída

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Um programa calcula a área de uma parede. Diga o que é entrada, processamento e saída.

### 2. Fácil

Um programa deve dizer quanto você vai gastar de gasolina em uma viagem. De quais dados ele precisa?

### 3. Médio

Escreva o pseudocódigo que converte um valor em reais para dólares. A cotação também é informada pela pessoa.

### 4. Difícil

Escreva o pseudocódigo que calcula o pagamento de quem recebe por hora, com desconto de 10%. Confira com 100 horas a R$ 20: a resposta é R$ 1.800.

### 5. Muito difícil

Um caixa eletrônico tem notas de 50, 20 e 10. Escreva o pseudocódigo que entrega um valor com o menor número de notas. O valor é sempre múltiplo de 10. Confira com R$ 180.

=== Respostas: Entrada, processamento e saída

## 1. Fácil

- Entrada: a largura e a altura.
- Processamento: largura vezes altura.
- Saída: a área.

## 2. Fácil

Da distância, de quantos quilômetros o carro faz por litro e do preço do litro. Se faltar um deles, não há como fazer a conta.

## 3. Médio

```text
Leia o valor em reais
Leia a cotação do dólar
Calcule dólares: valor em reais dividido pela cotação
Mostre dólares
```

## 4. Difícil

```text
Leia as horas trabalhadas
Leia o valor da hora
Calcule o bruto: horas vezes valor da hora
Calcule o desconto: bruto vezes 10 dividido por 100
Calcule o líquido: bruto menos desconto
Mostre o líquido
```

Com 100 e 20: bruto 2.000, desconto 200, líquido 1.800.

## 5. Muito difícil

```text
Leia o valor
Calcule notas de 50: parte inteira de valor dividido por 50
Calcule o resto: valor menos (notas de 50 vezes 50)
Calcule notas de 20: parte inteira de resto dividido por 20
Calcule o novo resto: resto menos (notas de 20 vezes 20)
Calcule notas de 10: novo resto dividido por 10
Mostre as três quantidades
```

Com 180: 3 notas de 50, sobram 30; 1 nota de 20, sobram 10; 1 nota de 10.

=== Teste de mesa

## Exercícios

As respostas estão na próxima página. Tente resolver antes de abrir.

### 1. Fácil

Qual número aparece?

```text
Guarde 3 em a
Guarde em b o valor de a
Guarde 10 em a
Mostre b
```

### 2. Fácil

Qual número aparece?

```text
Comece com x valendo 5
Dobre x
Subtraia 3 de x
Dobre x
Mostre x
```

### 3. Médio

Este algoritmo deveria trocar os valores de `a` e `b`. Faça o teste de mesa, diga o que dá errado e corrija.

```text
Guarde 1 em a
Guarde 2 em b
Guarde em a o valor de b
Guarde em b o valor de a
```

### 4. Difícil

Qual número aparece? Anote `total` e `n` a cada volta.

```text
Comece com total valendo 0
Comece com n valendo 4
Enquanto n for maior que 0:
    Some n ao total
    Subtraia 1 de n
Mostre o total
```

### 5. Muito difícil

Faça o teste de mesa com `a` valendo 48 e `b` valendo 18. Depois, com outros números, descubra o que o algoritmo calcula.

```text
Enquanto b for diferente de 0:
    Calcule r: resto da divisão de a por b
    Guarde em a o valor de b
    Guarde em b o valor de r
Mostre a
```

=== Respostas: Teste de mesa

## 1. Fácil

Aparece **3**. `b` recebeu uma cópia do valor que `a` tinha naquele momento. Mudar `a` depois não muda `b`.

## 2. Fácil

Aparece **14**. O valor de x passa por 5, 10, 7 e 14.

## 3. Médio

No fim, os dois valem **2**. O valor 1 se perde na terceira linha. A solução é guardá-lo antes em outro lugar:

```text
Guarde 1 em a
Guarde 2 em b
Guarde em reserva o valor de a
Guarde em a o valor de b
Guarde em b o valor de reserva
```

## 4. Difícil

Aparece **10**.

- Volta 1: total 4, n 3.
- Volta 2: total 7, n 2.
- Volta 3: total 9, n 1.
- Volta 4: total 10, n 0. A repetição para.

## 5. Muito difícil

Aparece **6**.

- Volta 1: r é 12, a passa a 18, b passa a 12.
- Volta 2: r é 6, a passa a 12, b passa a 6.
- Volta 3: r é 0, a passa a 6, b passa a 0.

Ele calcula o **maior divisor comum**: 6 é o maior número que divide 48 e 18. É o algoritmo de Euclides, com mais de dois mil anos.
