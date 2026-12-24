/** Calls the student API. Never throws: without an answer, `ok` is false. */
export async function studentApi(path = "", body, method = "POST") {
  try {
    const response = await fetch(`/api/aluno${path}`, {
      credentials: "same-origin",
      ...(body && { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    return await response.json();
  } catch {
    return { ok: false };
  }
}
