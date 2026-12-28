// The page of the panel that was asked for before the login, which happens in
// the site and comes back in another tab.
const KEY = "admin-return-page";
const MAX_AGE_MS = 10 * 60 * 1000;

export function saveReturnPage(path) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // Without storage the panel opens on its first page.
  }
}

export function takeReturnPage() {
  try {
    const { path, at } = JSON.parse(localStorage.getItem(KEY));
    localStorage.removeItem(KEY);
    return Date.now() - at < MAX_AGE_MS && path.startsWith("/admin") ? path : "/admin";
  } catch {
    return "/admin";
  }
}
