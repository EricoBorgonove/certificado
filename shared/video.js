const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]);
const ID = /^[\w-]{11}$/;

/** "90", "90s" or "1h2m3s" in seconds. */
function seconds(value) {
  const [, hours = 0, minutes = 0, rest = 0] = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value ?? "") ?? [];
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(rest);
}

/** The player address of a YouTube video, whatever the kind of link, or null when it is another address. */
export function youtubeEmbedUrl(value) {
  const url = URL.canParse(value ?? "") ? new URL(value) : null;
  if (!url || !["http:", "https:"].includes(url.protocol)) return null;
  const [first, second] = url.pathname.split("/").filter(Boolean);
  let id = null;
  if (url.hostname === "youtu.be") id = first;
  else if (HOSTS.has(url.hostname)) id = ["embed", "shorts", "live", "v"].includes(first) ? second : first === "watch" ? url.searchParams.get("v") : null;
  if (!ID.test(id ?? "")) return null;
  const start = seconds(url.searchParams.get("t") ?? url.searchParams.get("start"));
  // The address without cookies until the video is played; rel=0 suggests only videos of the same channel.
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0${start ? `&start=${start}` : ""}`;
}
