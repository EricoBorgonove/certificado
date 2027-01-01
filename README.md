# Certificados

Aplicação de certificados.borgonove.com: valida o código, gera o PDF e tem a área do aluno e o painel de emissão.
O menu, o rodapé e o tema vêm do pacote [@borgonove/ui](https://github.com/EricoBorgonove/borgonove-ui),
o mesmo do site. O painel usa os usuários do admin do site.

## Desenvolvimento

```bash
npm install
npm run dev:server   # API na porta 3000; precisa das variáveis DB_* (.env.example)
npm run dev          # páginas em http://localhost:5175
npm test
```

## Publicar no Dokploy

1. **DNS**: `certificados.borgonove.com` apontando para a VPS.
2. **Aplicação** com este repositório, build pelo `Dockerfile`.
3. **Environment**: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` iguais aos do site.
   Para enviar por e-mail: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`,
   `MAIL_FROM` e `MAIL_TO`, como no site. Para a verificação da Cloudflare (Turnstile) no login e no cadastro:
   `TURNSTILE_SECRET`, também a do site. Opcionais: `LINKEDIN_ORGANIZATION_ID` e
   `NOTIFY_TO`, o endereço que recebe os avisos de nova inscrição e de comprovante (sem ela, vai para `contato@borgonove.com`).
4. **Domains**: `certificados.borgonove.com`, porta `3000`, HTTPS ligado.

As tabelas `cert_*` são criadas quando a aplicação inicia. `admin_users`, `admin_sessions` e `admin_tickets` são
do site (`npm run db:migrate` e `npm run admin:create`, lá). Na primeira vez, a lista de alunos da versão anterior vira cadastro e
matrícula; quem estava presente ganha a chamada do dia do curso.

## Uso

O painel abre pelo do site: em www.borgonove.com/admin, escolha **Certificados** e digite o código do aplicativo
autenticador. O site cria um bilhete (tabela `admin_tickets`), que vale 60 segundos e uma vez, e esta aplicação o troca por
uma sessão em `/admin/acesso`. Sem sessão, qualquer página de `/admin` leva ao painel do site. Os alunos entram em `/entrar`
("Área do aluno" no menu). Por enquanto, o usuário e a senha do admin também entram ali.

1. **Alunos** (`/admin/alunos`). Há três entradas, e em todas o aluno confirma o e-mail com um código e cria a senha. A lista tem 20 alunos por página e filtro por curso, que não conta matrícula cancelada:
   - **Você cadastra** todos os dados, em **Novo aluno**.
   - **Você pré-cadastra** só nome e e-mail, na página do curso: ele entra como pré-matriculado, recebe o convite
     e completa os dados.
   - **Ele se cadastra** em `/cadastro` e espera a sua aprovação, em **Aguardando aprovação** (`/admin/alunos/aguardando`). Matricular também aprova. Quem não confirma o
     e-mail em 7 dias sai do cadastro.
2. **Curso**: crie o curso e inclua os alunos, já cadastrados ou colando a lista.
   - **Página de inscrição** (`/inscricao/1`, com o número do curso): preencha horário, endereço e preço no painel do
     curso e marque **Inscrições abertas**. Quem se inscreve confirma o e-mail e entra como pré-matriculado.
     Mudar para Matriculado também aprova o cadastro e manda ao aluno um e-mail confirmando a matrícula. Ela fecha sozinha depois da data do curso.
     Cada nova inscrição manda um e-mail para você, com os dados do aluno e o link do curso no painel, e outro para o aluno,
     com o valor e como pagar. No curso livre, só você recebe.
     Na área do aluno, o pré-matriculado vê o QR Code e o código do Pix (`shared/pix.js`, sem valor: ele digita o preço)
     anexa o comprovante (PDF ou imagem, até 10 MB) ou combina o cartão pelo WhatsApp. O comprovante manda um e-mail para
     você e aparece em **Alunos do curso**, com **Ver comprovante** e **Dar baixa**, que muda para Matriculado e avisa o aluno.
   - **Página inicial do site**: o curso com horário, endereço e preço preenchidos aparece lá até a data dele, mesmo com
     as inscrições fechadas. **Ocultar da página inicial**, no mesmo bloco, tira o curso de lá. O site lê `GET /api/cursos`.
   - **Curso livre** (**Novo curso livre**): sem data, chamada e certificado. Quem se inscreve informa só nome e e-mail,
     autoriza o uso dos dados, responde se quer novidades, confirma o e-mail e entra direto como matriculado, com o cadastro aprovado. O tipo é escolhido na criação e não muda depois.
   - **QR Code da inscrição**, no topo da página do curso: abre o código na tela, para a turma apontar o celular, e baixa a
     imagem. Ele leva ao formulário de inscrição, que precisa estar aberto.
3. **Situação** da matrícula: Pré-matriculado (ainda não pagou), Matriculado, Finalizado ou Cancelado.
4. **Dias e chamada**: cada curso tem um ou mais dias, com data e horário. A chamada é uma por dia, com os matriculados e
   finalizados, e a frequência sai dela. Um dia com chamada só sai do curso depois que ela é apagada.
   - **Nova data**: ao salvar uma mudança de data ou de horário, em **Dados do curso**, o painel mostra o que mudou e pergunta se
     você quer avisar por e-mail os pré-matriculados e matriculados. Nada sai sem o seu clique. A opção vale até você sair da
     página, e não aparece se o último dia do curso já passou.
5. **Conteúdo do curso** (`/admin/cursos/1/conteudo`): seções, como "Aula 1", com quantos vídeos, textos, arquivos (até 25 MB) e links você
   quiser. As setas mudam a ordem, **Editar** troca o item de seção, e **Ocultar** guarda uma seção ou um item até ficar pronto.
   O aluno matriculado ou finalizado vê a mesma organização em `/aluno/cursos/1`; o pré-matriculado e o cancelado não veem.
   - **Vídeos do YouTube** tocam na página do aluno. O vídeo precisa estar Público ou Não listado.
   - Cada material abre em uma página própria (`/aluno/cursos/1/materiais/2`), com a lista do curso ao lado. PDF e imagem aparecem
     na página. O aluno marca o que concluiu, e o painel do curso mostra o andamento de cada um.
   - **Buscar material** vincula itens de outros cursos. O conteúdo é um só: editar muda em todos; ocultar, mover e remover valem só
     no curso em que você está. Se o curso de origem for excluído, o material continua nos outros.
   - **Ver**, nos textos, mostra a página como o aluno lê, mesmo se o item estiver oculto, e passa de um texto para outro.
   - **Imagens nos textos**: botão Imagem, colar ou arrastar. A imagem é reduzida antes do envio e fica no banco (até 5 MB). O endereço
     dela é aleatório e não pede login: quem o recebe consegue abrir a imagem. Clicar nela permite mudar a descrição ou remover.
   - Os textos usam o mesmo editor do blog, só em português, e são salvos como Markdown.
   - Na primeira vez, o texto e os materiais da versão anterior vão para uma seção chamada "Conteúdo".
   - **Cursos prontos**: os de `server/courses` são criados uma vez, quando a aplicação inicia, como curso livre e com as inscrições
     fechadas. Depois disso valem as mudanças feitas no painel: o arquivo não é lido de novo, e um curso excluído não volta.
     O que for acrescentado depois a um curso já criado fica em uma subpasta, listada em `additions` (`server/readyCourses.js`): entra uma vez, no fim de cada lição,
     sem apagar o que foi editado no painel.
6. **Clonar curso**, no topo da página do curso: cria outro com os dados, a assinatura, os textos da inscrição e uma cópia de todo o
   conteúdo, sem alunos. Mudar um não muda o outro, menos nos materiais vinculados. O novo começa com as inscrições fechadas e oculto da página inicial.
7. **Excluir curso**, no fim da página do curso: pede confirmação e apaga o curso com matrículas, chamadas e conteúdo; os
   alunos continuam no cadastro. Se houver alunos, é preciso digitar o nome do curso. Um curso com certificado emitido, mesmo
   cancelado, não pode ser excluído, porque a página de validação depende dele.
8. **Certificados**: **Emitir** vale para os finalizados, a partir da data do curso.

- **Código**: `IEC-2027-7K4M9Q`. O final é aleatório, para ninguém listar a turma trocando o número.
- **E-mail**: na lista, escreva `Ana Souza; ana@exemplo.com`. Envie um teste para você e depois
  para a turma. Cada aluno recebe o link e o PDF; quem já recebeu não entra no próximo envio.
- **CPF e e-mail**: depois de salvo, o CPF só muda pelo painel. O e-mail novo vale só depois do código enviado a ele. Se o aluno
  troca, entra com a mesma senha; se você troca, ele cria a senha de novo.
- **Resetar senha**: no cadastro do aluno, em **Senha de acesso**, manda um e-mail com um código, que vale por 24 horas, para ele cadastrar uma
  nova senha. A atual vale até a troca. O aluno também pede sozinho, em `/entrar`, **Primeiro acesso ou esqueci a senha**.
- **Senha do aluno**: pelo menos 10 caracteres, com letras e números, e difícil de adivinhar. São recusadas as que só juntam o nome, o e-mail, o CPF
  ou o telefone do aluno com datas, sequências e palavras comuns. Vale para senhas novas; as antigas seguem até a troca. As regras ficam em `shared/password.js`.
  Também são recusadas as que já vazaram, segundo o Pwned Passwords: sai do servidor só o começo de um código (hash) gerado da senha. Se o serviço não responder em
  3 segundos, a senha segue sem essa verificação, e o erro fica no log.
- **Duas etapas do aluno**: opcional, em **Segurança**, na área do aluno. Com ela, o login pede o código do aplicativo autenticador ou um dos
  8 códigos de recuperação, também depois de trocar a senha por e-mail. Se o aluno perder o celular e os códigos, desative no cadastro
  dele, em **Alunos**. Trocar o e-mail do aluno pelo painel também desativa.
- **Arquivos**: ficam no banco, sem volume no Dokploy, e entram no backup dele. Os tipos aceitos e o limite estão em
  `shared/materials.js`.
- **Divulgação**: ao completar o cadastro, ou na inscrição do curso livre, abaixo da autorização de uso dos dados, o aluno responde se quer receber novidades e ofertas (nada vem marcado), e muda a resposta quando quiser em **Meus dados** ou, sem o cadastro completo, em **Novidades por e-mail**. Em **Alunos**,
  **Copiar e-mails para divulgação** traz só quem aceitou e confirmou o e-mail.
- **Campos do cadastro**: a lista e os obrigatórios ficam em `shared/profile.js`.
- **Privacidade**: o banco guarda os dados pessoais do aluno, que só aparecem para ele e no painel. A página pública mostra o que está no
  certificado e não aparece em buscadores.
- **Robôs**: login, primeiro acesso, cadastro e inscrição passam pelo Cloudflare Turnstile. Sem `TURNSTILE_SECRET` a verificação
  fica desligada; se a Cloudflare não responder, o acesso segue só com os limites de tentativas.
- **Cancelar**: a página passa a dizer que o certificado não vale mais. O código não é reutilizado.
- **Assinatura**: enviada pelo painel e guardada no banco. Não coloque a imagem neste repositório,
  que é público.
