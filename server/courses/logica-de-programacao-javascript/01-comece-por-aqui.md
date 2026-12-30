# Comece por aqui

=== Como este curso funciona

Este curso é para quem nunca programou. Você não precisa saber nada de computação nem ser bom em matemática: as contas que aparecem aqui são as do dia a dia, como somar preços e calcular médias.

## O que você vai aprender

Lógica de programação é a habilidade de organizar uma solução em passos que um computador consegue seguir. JavaScript é a linguagem que vamos usar para escrever esses passos. É a linguagem que os navegadores entendem, presente em quase todos os sites.

1. O que é um algoritmo e como transformar um problema em passos.
2. Como guardar informações, fazer contas e conversar com quem usa o programa.
3. Como fazer o programa tomar decisões.
4. Como repetir tarefas sem repetir código.
5. Como dividir o programa em funções.
6. Como guardar muitos dados em coleções: listas, conjuntos e objetos.

No fim, você junta tudo em um projeto.

## Como estudar

- **Siga a ordem.** Cada aula usa o que foi visto na anterior.
- **Digite os exemplos.** Copiar e colar ensina pouco. Digitando, você erra, lê a mensagem e aprende.
- **Mude os exemplos.** Troque um número, apague uma linha e veja o que acontece. Você não vai estragar nada.
- **Faça os exercícios antes de abrir as respostas.** Tente por pelo menos dez minutos. Travar faz parte.

Ao terminar cada página, clique em **Concluir e continuar**. Assim você sempre volta ao ponto em que parou.

## Como ler os exemplos

Primeiro aparece o código:

```javascript
console.log("Olá!");
```

Depois, o que ele mostra:

```text
Olá!
```

## Os exercícios

Cada lição das aulas 1 a 6 termina com cinco exercícios: dois fáceis, um médio, um difícil e um muito difícil. As respostas ficam sempre na página seguinte. No fim de cada aula, há mais cinco, que misturam tudo o que foi visto.

O exercício muito difícil é um desafio de verdade. Se ele não sair, siga em frente e volte depois de algumas aulas.

=== Prepare o seu JavaScript

Você já tem o que precisa: um computador com navegador, como Chrome, Edge ou Firefox. Há duas formas de executar os programas. Comece pela primeira.

## Opção 1: no console do navegador

1. Abra uma aba nova e digite `about:blank` na barra de endereço. É uma página vazia.
2. Aperte **F12**. No Mac, aperte **Command + Option + J** no Chrome ou **Command + Option + K** no Firefox.
3. Escolha a aba **Console**.
4. Digite o código e aperte **Enter** para executar.

Para escrever um programa de várias linhas, pule de linha com **Shift + Enter** e só aperte **Enter** no fim.

Depois do resultado, o console costuma mostrar a palavra `undefined`. Pode ignorar: ela só diz que o comando não devolveu um valor.

## Opção 2: em um arquivo

Melhor para programas maiores, porque o código fica salvo.

1. Abra um editor de texto simples, como o Bloco de Notas ou o VS Code.
2. Digite o conteúdo abaixo e salve com o nome `aula.html`.
3. Abra o arquivo no navegador e aperte **F12** para ver o resultado no **Console**.
4. Mudou o código? Salve o arquivo e recarregue a página.

```html
<meta charset="utf-8">
<script>
  console.log("Meu JavaScript está funcionando");
  console.log(2 + 3);
</script>
```

O código JavaScript fica entre `<script>` e `</script>`. Nos próximos exemplos, só essa parte aparece.

## Faça o teste

Se aparecer isto no console, está tudo pronto:

```text
Meu JavaScript está funcionando
5
```

## Se não funcionou

Confira os três enganos mais comuns:

- `Console` com letra maiúscula. O certo é `console.log`, tudo em minúsculas.
- Faltou fechar as aspas ou o parêntese.
- O arquivo foi salvo como `aula.html.txt`. No Bloco de Notas, escolha **Todos os arquivos** ao salvar.
