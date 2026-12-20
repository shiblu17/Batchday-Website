export type CapsuleDurationYears = 1 | 5 | 10;

export function getCapsuleUnlockDate(baseDate: Date, years: CapsuleDurationYears): Date {
  const result = new Date(baseDate.getTime());
  result.setFullYear(result.getFullYear() + years);
  return result;
}

function toIcsDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export function buildTimeCapsuleIcs(params: {
  capsuleCode: string;
  name: string;
  unlockDate: Date;
  years: CapsuleDurationYears;
}): string {
  const start = toIcsDate(params.unlockDate);
  const nextDay = new Date(params.unlockDate.getTime() + 86_400_000);
  const end = toIcsDate(nextDay);
  const safeName = (params.name || "Batchmate").replace(/[\r\n,;]/g, " ");
  const safeCode = params.capsuleCode.replace(/[\r\n,;]/g, "");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JU 52nd Batch Day//Time Capsule//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${safeCode}@ju52-time-capsule`,
    `DTSTAMP:${toIcsDate(new Date())}T000000Z`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:Open Your JU-52 Time Capsule (${safeCode})`,
    `DESCRIPTION:Time to open your ${params.years}-year letter written by ${safeName} on JU 52nd Batch Day! Capsule Code: ${safeCode}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
