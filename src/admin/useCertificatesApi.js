import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAdminAuth } from "./useAdminAuth";

const ERRORS = {
  CAMPO_OBRIGATORIO: "Preencha os campos obrigatórios.",
  TEXTO_LONGO: "Um dos textos passou do limite de tamanho.",
  DATA_INVALIDA: "Informe uma data válida.",
  CARGA_INVALIDA: "A carga horária precisa ser um número inteiro de horas.",
  PREFIXO_INVALIDO: "O prefixo do código aceita de 2 a 8 letras ou números.",
  ASSINATURA_INVALIDA: "Não consegui usar esta imagem. Tente outra foto.",
  LISTA_LONGA: "Cole no máximo 300 nomes por vez.",
  CURSO_NAO_REALIZADO: "Os certificados só podem ser emitidos a partir do último dia do curso.",
  JA_EMITIDO: "Este aluno já tem certificado. Cancele o certificado em vez de mudar a matrícula.",
  EMAIL_INVALIDO: "Um dos e-mails não é válido. Confira e tente de novo.",
  EMAIL_DESLIGADO: "O envio por e-mail está desligado: faltam SMTP_USER e SMTP_PASS no Dokploy.",
  ERRO_ENVIO: "O servidor de e-mail não aceitou o envio. Confira as variáveis SMTP no Dokploy.",
  SEM_EMAIL: "Este aluno está sem e-mail. Inclua no cadastro dele.",
  EMAIL_EM_USO: "Este e-mail já é de outro aluno.",
  APROVADO_SEM_AVISO: "O cadastro foi aprovado, mas o e-mail de aviso não saiu.",
  JA_MATRICULADO: "Este aluno já está neste curso.",
  ALUNO_COM_CURSO: "Este aluno está em um curso. Remova a matrícula antes.",
  DATA_CHAMADA_INVALIDA: "A chamada aceita só hoje ou dias que já passaram.",
  DIA_FORA_DO_CURSO: "Este dia não está mais no curso. Recarregue a página.",
  DIA_COM_CHAMADA: "Um dos dias removidos ou trocados já tem chamada. Apague a chamada dele antes.",
  DIA_REPETIDO: "Há dois dias com a mesma data.",
  HORARIO_INVALIDO: "Confira os horários: cada dia precisa de início e fim, e o fim vem depois do início.",
  CHAMADA_INCOMPLETA: "Ainda há dias do curso sem chamada.",
  SEM_MATRICULADOS: "Não há alunos matriculados para a chamada.",
  LINK_INVALIDO: "Confira o endereço do link.",
  TIPO_DE_ARQUIVO: "Este tipo de arquivo não é aceito.",
  IMAGEM_INVALIDA: "Este arquivo não é uma imagem PNG, JPG, WebP ou GIF.",
  ARQUIVO_VAZIO: "O arquivo está vazio.",
  ARQUIVO_GRANDE: "O arquivo passou do limite de tamanho.",
  MATERIAL_NAO_ENCONTRADO: "Este material já foi removido. Recarregue a página.",
  SECAO_NAO_ENCONTRADA: "Esta seção já foi removida. Recarregue a página.",
  CURSO_LIVRE: "Este curso é livre: não tem data, chamada nem certificado.",
  CURSO_ENCERRADO: "O último dia deste curso já passou.",
  FORA_DO_CURSO: "Este aluno não está mais inscrito. Recarregue a página.",
  DATA_SEM_MUDANCA: "As datas do curso voltaram a ser as de antes. Recarregue a página.",
  CURSO_COM_CERTIFICADO: "Este curso já tem certificado emitido e não pode ser excluído. A página de validação depende dele.",
  CURSO_COM_ALUNOS: "Este curso tem alunos. Recarregue a página e digite o nome do curso para confirmar.",
  CURSO_NAO_ENCONTRADO: "Este curso não existe mais.",
  CSRF_INVALIDO: "Sua sessão mudou. Recarregue a página e tente de novo.",
};

/** Calls the admin API. Resolves to { ok, data, message } and never throws. */
export function useCertificatesApi() {
  const { csrfToken } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    async (path, { method = "GET", body, file } = {}) => {
      const headers = { Accept: "application/json" };
      if (method !== "GET") headers["X-CSRF-Token"] = csrfToken;
      if (body !== undefined) headers["Content-Type"] = "application/json";
      if (file) headers["Content-Type"] = "application/octet-stream";
      try {
        const response = await fetch(`/api/admin/certificados/${path}`, {
          method,
          credentials: "same-origin",
          headers,
          body: file ?? (body === undefined ? undefined : JSON.stringify(body)),
        });
        const data = await response.json();
        if (response.status === 401) navigate("/entrar", { replace: true, state: { from: location } });
        const ok = response.ok && data.ok === true;
        return { ok, data, message: ok ? "" : (ERRORS[data.error] ?? "Não foi possível concluir. Tente de novo.") };
      } catch {
        return { ok: false, data: {}, message: "O servidor não respondeu. Tente de novo." };
      }
    },
    [csrfToken, navigate, location],
  );
}
