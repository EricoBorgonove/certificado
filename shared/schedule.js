/** "08:30" -> "8h30" in Portuguese; as it is in English. */
export function formatTime(time, language = "pt") {
  if (language === "en") return time;
  const [hours, minutes] = time.split(":");
  return `${Number(hours)}h${minutes === "00" ? "" : minutes}`;
}

/** "das 8h às 17h", or "" while the day has no times. */
export function formatHours({ start, end }, language = "pt") {
  if (!start || !end) return "";
  const [from, to] = [formatTime(start, language), formatTime(end, language)];
  return language === "en" ? `${from} to ${to}` : `das ${from} às ${to}`;
}

/** False for a course older than the times, until it is saved again. */
export function hasTimes(days) {
  return days.every((day) => day.start && day.end);
}
