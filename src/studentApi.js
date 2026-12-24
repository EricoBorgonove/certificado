/** Calls the student API. Never throws: without an answer, `ok` is false. */
export async function studentApi(path = "", body) {
  try {
    const response = await fetch(`/api/aluno${path}`, {
      credentials: "same-origin",
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    return await response.json();
  } catch {
    return { ok: false };
  }
}
