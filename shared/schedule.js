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

/**
 * What changed between two lists of class days, or null. `kind` is "date", or "time" when only the times did;
 * `old` has the days that no longer hold, and each one of `days`, the current ones, says what is new in it.
 * Times filled in where there were none are not a change.
 */
export function scheduleChange(before, after) {
  const sameTimes = (a, b) => !a.start || !a.end || (a.start === b.start && a.end === b.end);
  const on = (days, date) => days.find((day) => day.date === date);
  const days = after.map((day) => {
    const previous = on(before, day.date);
    return { ...day, changed: !previous ? "date" : sameTimes(previous, day) ? null : "time" };
  });
  const old = before.filter((day) => !on(after, day.date) || on(days, day.date).changed);
  if (old.length === 0 && days.every((day) => !day.changed)) return null;
  const sameDates = before.length === after.length && days.every((day) => day.changed !== "date");
  return { kind: sameDates ? "time" : "date", old, days };
}
