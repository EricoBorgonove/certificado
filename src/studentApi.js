/** Calls the student API; the body may be a file. Never throws: without an answer, `ok` is false. */
export async function studentApi(path = "", body, method = "POST") {
  const isFile = body instanceof Blob;
  try {
    const response = await fetch(`/api/aluno${path}`, {
      credentials: "same-origin",
      ...(body && { method, headers: { "Content-Type": isFile ? "application/octet-stream" : "application/json" }, body: isFile ? body : JSON.stringify(body) }),
    });
    return await response.json();
  } catch {
    return { ok: false };
  }
}
