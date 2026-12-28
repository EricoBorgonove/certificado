async function call(url, body, method) {
  try {
    const response = await fetch(url, {
      credentials: "same-origin",
      ...(body && { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    return await response.json();
  } catch {
    return { ok: false };
  }
}

/** Calls the student API. Never throws: without an answer, `ok` is false. */
export function studentApi(path = "", body, method = "POST") {
  return call(`/api/aluno${path}`, body, method);
}

/** Login of the students. */
export function signIn(body) {
  return call("/api/entrar", body, "POST");
}
