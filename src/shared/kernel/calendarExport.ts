import type { QuestData } from "./quest";
import { generateSchedule } from "./questSelectors";
const escape = (value: string) =>
  value
    .replaceAll("\\", "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,");
function fold(line: string) {
  const encoder = new TextEncoder();
  let result = "",
    length = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (length + size > 75) {
      result += "\r\n ";
      length = 1;
    }
    result += character;
    length += size;
  }
  return result;
}
export function calendarIcs(data: QuestData, start: Date, count: number, stamp = new Date()) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Backlog Quest//Plan local//ES",
    "CALSCALE:GREGORIAN",
  ];
  const now = stamp
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  for (const day of generateSchedule(data, start, count))
    for (const item of day.missions) {
      if (item.game.private && data.preferences.hidePrivateByDefault) continue;
      const next = new Date(day.date + "T12:00:00");
      next.setDate(next.getDate() + 1);
      const end = `${next.getFullYear()}${String(next.getMonth() + 1).padStart(2, "0")}${String(next.getDate()).padStart(2, "0")}`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${escape(item.mission.id)}-${day.date}-${escape(item.slotId)}@backlog-quest.local`,
        `DTSTAMP:${now}`,
        `DTSTART;VALUE=DATE:${day.date.replaceAll("-", "")}`,
        `DTEND;VALUE=DATE:${end}`,
        `SUMMARY:${escape(item.game.title + " · " + item.label)}`,
        `DESCRIPTION:${escape("Franja: " + item.label + "\nDuración estimada: " + item.duration + "\nSin hora exacta configurada.")}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT"
      );
    }
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
