# Projeto final

=== Projeto: boletim da turma

Hora de juntar tudo. Você vai criar um programa que cadastra alunos com suas notas e mostra o boletim da turma. Como ele é maior, escreva em um arquivo `aula.html`, a opção 2 da preparação.

## O que o programa faz

- Mostra um menu com três opções: cadastrar aluno, ver boletim e sair.
- Ao cadastrar, pede o nome e duas notas de 0 a 10. Uma nota fora disso é recusada e pedida de novo.
- O boletim mostra a média e a situação de cada aluno, e a média da turma.
- Aprovado com média a partir de 6, recuperação a partir de 4 e reprovado abaixo disso.

## Como deve ficar

```text
1. Cadastrar aluno  2. Ver boletim  3. Sair: 1
Nome: Ana
Primeira nota: 8
Segunda nota: 9
Aluno cadastrado.
```

## Por onde começar

Não tente escrever tudo de uma vez. Faça uma parte, teste e só então passe para a próxima.

1. **Dados.** Que coleção liga o nome do aluno às notas dele? Um objeto resolve: `{ Ana: [8, 9] }`.
2. **Funções pequenas.** Comece por `calcularMedia(notas)` e `situacao(media)`. Teste cada uma com valores fixos.
3. **Leitura da nota.** Crie `lerNota(pergunta)`, que insiste até a nota ser válida.
4. **Boletim.** Crie `mostrarBoletim(turma)`. Lembre-se da turma vazia.
5. **Menu.** Por último, o `while (true)` que pergunta a opção e chama as funções.

Use `alert` no lugar de `console.log` para mostrar as mensagens entre uma pergunta e outra. Assim elas aparecem na hora, em uma janelinha.

Quando terminar, ou se travar, abra a próxima página.

=== Projeto: uma solução comentada

Compare com a sua. O importante é o programa cumprir o combinado, não ser idêntico.

```javascript
function calcularMedia(notas) {
  let soma = 0;
  for (const nota of notas) {
    soma += nota;
  }
  return soma / notas.length;
}

function situacao(media) {
  if (media >= 6) {
    return "Aprovado";
  }
  if (media >= 4) {
    return "Recuperação";
  }
  return "Reprovado";
}

function lerNota(pergunta) {
  let nota = Number(prompt(pergunta));
  while (!(nota >= 0 && nota <= 10)) {
    alert("A nota vai de 0 a 10.");
    nota = Number(prompt(pergunta));
  }
  return nota;
}

function cadastrar(turma) {
  const nome = prompt("Nome:");
  const nota1 = lerNota("Primeira nota:");
  const nota2 = lerNota("Segunda nota:");
  turma[nome] = [nota1, nota2];
  alert("Aluno cadastrado.");
}

function mostrarBoletim(turma) {
  const linhas = [];
  const medias = [];
  for (const [nome, notas] of Object.entries(turma)) {
    const media = calcularMedia(notas);
    medias.push(media);
    linhas.push(`${nome}: ${media.toFixed(1)} (${situacao(media)})`);
  }
  if (medias.length === 0) {
    alert("Nenhum aluno cadastrado.");
    return;
  }
  linhas.push(`Média da turma: ${calcularMedia(medias).toFixed(1)}`);
  alert(linhas.join("\n"));
}

const turma = {};
while (true) {
  const opcao = prompt("1. Cadastrar aluno  2. Ver boletim  3. Sair:");
  if (opcao === "1") {
    cadastrar(turma);
  } else if (opcao === "2") {
    mostrarBoletim(turma);
  } else if (opcao === "3" || opcao === null) {
    break;
  } else {
    alert("Opção inválida.");
  }
}
alert("Até logo!");
```

Uma execução, do começo ao fim:

```text
1. Cadastrar aluno  2. Ver boletim  3. Sair: 1
Nome: Ana
Primeira nota: 8
Segunda nota: 90
A nota vai de 0 a 10.
Segunda nota: 9
Aluno cadastrado.
1. Cadastrar aluno  2. Ver boletim  3. Sair: 1
Nome: Bruno
Primeira nota: 5
Segunda nota: 4
Aluno cadastrado.
1. Cadastrar aluno  2. Ver boletim  3. Sair: 2
Ana: 8.5 (Aprovado)
Bruno: 4.5 (Recuperação)
Média da turma: 6.5
1. Cadastrar aluno  2. Ver boletim  3. Sair: 3
Até logo!
```

## Três detalhes

- `!(nota >= 0 && nota <= 10)` recusa também o `NaN`, que aparece quando a pessoa digita letras.
- `"\n"` é uma quebra de linha. Com ela, o boletim inteiro cabe em uma janelinha só.
- `null` é o que o `prompt` entrega quando a pessoa clica em **Cancelar**. No menu, tratamos como sair.

## Onde está cada aula

- **Entrada, processamento e saída**: em `cadastrar` e `mostrarBoletim`.
- **Decisões**: em `situacao` e no menu.
- **Repetições**: em `lerNota`, no boletim e no menu.
- **Funções**: cada tarefa tem a sua, e `calcularMedia` serve para o aluno e para a turma.
- **Coleções**: um objeto com uma lista de notas para cada aluno.

## Para ir além

- Aceite três ou mais notas por aluno.
- Mostre o nome de quem tem a maior média.
- Crie uma opção para remover um aluno.

=== Próximos passos

Você saiu de "o que é um algoritmo" e chegou a um programa completo, com decisões, repetições, funções e coleções. Esses conceitos são os mesmos em quase todas as linguagens: muda a escrita, a lógica continua.

## Quando travar

1. Leia a mensagem de erro no console e o número da linha.
2. Faça um teste de mesa com um exemplo pequeno.
3. Coloque um `console.log` no meio do código para ver quanto vale cada variável.
4. Explique o problema em voz alta, linha por linha. Muitas vezes a resposta aparece no caminho.

## O que estudar depois

- **HTML e CSS**, para montar a página em que o seu programa aparece.
- **Eventos e páginas interativas**, para reagir a cliques e trocar o `prompt` por formulários.
- **Funções prontas de listas**, como `map`, `filter` e `reduce`, que encurtam muitos laços.

## Onde praticar

O [guia de JavaScript da MDN](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript/Guide) é gratuito e está em português. Mas o melhor treino é resolver um problema seu: organizar os gastos do mês, sortear grupos da turma, calcular a nota de que você precisa na prova final.

> Programar se aprende programando. Escolha algo pequeno e comece hoje.
