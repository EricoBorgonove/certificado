# Projeto final

=== Projeto: boletim da turma

Hora de juntar tudo. Você vai criar um programa que cadastra alunos com suas notas e mostra o boletim da turma.

## O que o programa faz

- Mostra um menu com três opções: cadastrar aluno, ver boletim e sair.
- Ao cadastrar, pede o nome e duas notas de 0 a 10. Uma nota fora disso é recusada e pedida de novo.
- O boletim mostra a média e a situação de cada aluno, e a média da turma.
- Aprovado com média a partir de 6, recuperação a partir de 4 e reprovado abaixo disso.

## Como deve ficar

```text
1. Cadastrar aluno
2. Ver boletim
3. Sair
Opção: 1
Nome: Ana
Primeira nota: 8
Segunda nota: 9
Aluno cadastrado.
```

## Por onde começar

Não tente escrever tudo de uma vez. Faça uma parte, teste e só então passe para a próxima.

1. **Dados.** Que coleção liga o nome do aluno às notas dele? Um dicionário resolve: `{"Ana": [8.0, 9.0]}`.
2. **Funções pequenas.** Comece por `calcular_media(notas)` e `situacao(media)`. Teste cada uma com valores fixos.
3. **Leitura da nota.** Crie `ler_nota(pergunta)`, que insiste até a nota ser válida.
4. **Boletim.** Crie `mostrar_boletim(turma)`. Lembre-se da turma vazia.
5. **Menu.** Por último, o `while True` que mostra as opções e chama as funções.

Quando terminar, ou se travar, abra a próxima página.

=== Projeto: uma solução comentada

Compare com a sua. O importante é o programa cumprir o combinado, não ser idêntico.

```python
def calcular_media(notas):
    return sum(notas) / len(notas)


def situacao(media):
    if media >= 6:
        return "Aprovado"
    if media >= 4:
        return "Recuperação"
    return "Reprovado"


def ler_nota(pergunta):
    nota = float(input(pergunta))
    while nota < 0 or nota > 10:
        print("A nota vai de 0 a 10.")
        nota = float(input(pergunta))
    return nota


def cadastrar(turma):
    nome = input("Nome: ")
    nota1 = ler_nota("Primeira nota: ")
    nota2 = ler_nota("Segunda nota: ")
    turma[nome] = [nota1, nota2]
    print("Aluno cadastrado.")


def mostrar_boletim(turma):
    if len(turma) == 0:
        print("Nenhum aluno cadastrado.")
        return
    medias = []
    for nome, notas in turma.items():
        media = calcular_media(notas)
        medias.append(media)
        print(f"{nome}: {media:.1f} ({situacao(media)})")
    print(f"Média da turma: {calcular_media(medias):.1f}")


turma = {}
while True:
    print("1. Cadastrar aluno")
    print("2. Ver boletim")
    print("3. Sair")
    opcao = input("Opção: ")
    if opcao == "1":
        cadastrar(turma)
    elif opcao == "2":
        mostrar_boletim(turma)
    elif opcao == "3":
        break
    else:
        print("Opção inválida.")
print("Até logo!")
```

Uma execução, do começo ao fim:

```text
1. Cadastrar aluno
2. Ver boletim
3. Sair
Opção: 1
Nome: Ana
Primeira nota: 8
Segunda nota: 90
A nota vai de 0 a 10.
Segunda nota: 9
Aluno cadastrado.
1. Cadastrar aluno
2. Ver boletim
3. Sair
Opção: 1
Nome: Bruno
Primeira nota: 5
Segunda nota: 4
Aluno cadastrado.
1. Cadastrar aluno
2. Ver boletim
3. Sair
Opção: 2
Ana: 8.5 (Aprovado)
Bruno: 4.5 (Recuperação)
Média da turma: 6.5
1. Cadastrar aluno
2. Ver boletim
3. Sair
Opção: 3
Até logo!
```

## Onde está cada aula

- **Entrada, processamento e saída**: em `cadastrar` e `mostrar_boletim`.
- **Decisões**: em `situacao` e no menu.
- **Repetições**: em `ler_nota`, no boletim e no menu.
- **Funções**: cada tarefa tem a sua, e `calcular_media` serve para o aluno e para a turma.
- **Coleções**: um dicionário com uma lista de notas para cada aluno.

## Para ir além

- Aceite três ou mais notas por aluno.
- Mostre o nome de quem tem a maior média.
- Crie uma opção para remover um aluno.

=== Próximos passos

Você saiu de "o que é um algoritmo" e chegou a um programa completo, com decisões, repetições, funções e coleções. Esses conceitos são os mesmos em quase todas as linguagens: muda a escrita, a lógica continua.

## Quando travar

1. Leia a última linha da mensagem de erro e o número da linha.
2. Faça um teste de mesa com um exemplo pequeno.
3. Coloque um `print` no meio do código para ver quanto vale cada variável.
4. Explique o problema em voz alta, linha por linha. Muitas vezes a resposta aparece no caminho.

## O que estudar depois

- **Tratamento de erros**, com `try` e `except`, para o programa não parar quando alguém digita letras no lugar de números.
- **Arquivos**, para guardar os dados depois que o programa fecha.
- **Bibliotecas**, que são funções prontas para planilhas, gráficos, sites e muito mais.

## Onde praticar

O [tutorial oficial do Python](https://docs.python.org/pt-br/3/tutorial/) é gratuito e está em português. Mas o melhor treino é resolver um problema seu: organizar os gastos do mês, sortear grupos da turma, calcular a nota de que você precisa na prova final.

> Programar se aprende programando. Escolha algo pequeno e comece hoje.
