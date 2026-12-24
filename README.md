# Certificados

Aplicação de certificados.borgonove.com: valida o código, gera o PDF e tem a área do aluno e o painel de emissão.
O menu, o rodapé e o tema vêm do pacote [@borgonove/ui](https://github.com/EricoBorgonove/borgonove-ui),
o mesmo do site. O login usa os usuários do admin do site.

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
   `MAIL_FROM` e `MAIL_TO`, como no site. Opcional: `LINKEDIN_ORGANIZATION_ID`.
4. **Domains**: `certificados.borgonove.com`, porta `3000`, HTTPS ligado.

As tabelas `cert_*` são criadas quando a aplicação inicia. `admin_users` e `admin_sessions` são
do site (`npm run db:migrate` e `npm run admin:create`, lá).

## Uso

Em `/admin`, entre com o usuário e a senha do admin do site. Crie o curso, cole a lista de
alunos, marque quem esteve presente e clique em **Emitir**. A emissão só abre na data do curso.

- **Código**: `IEC-2027-7K4M9Q`. O final é aleatório, para ninguém listar a turma trocando o número.
- **E-mail**: na lista, escreva `Ana Souza; ana@exemplo.com`. Envie um teste para você e depois
  para a turma. Cada aluno recebe o link e o PDF; quem já recebeu não entra no próximo envio.
- **Área do aluno**: em `/aluno`, o aluno digita o e-mail que está na lista e recebe um código de 6 dígitos,
  sem senha. Vê os cursos dele e baixa os certificados. Quem está na lista sem e-mail não consegue entrar.
  Precisa do envio de e-mail ligado. A sessão dura 7 dias e não tem relação com o login do admin.
- **Privacidade**: o banco guarda o nome e o e-mail do aluno; o e-mail só aparece no painel e para o próprio aluno. A página pública mostra o que está no
  certificado e não aparece em buscadores.
- **Cancelar**: a página passa a dizer que o certificado não vale mais. O código não é reutilizado.
- **Assinatura**: enviada pelo painel e guardada no banco. Não coloque a imagem neste repositório,
  que é público.
