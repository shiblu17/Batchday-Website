import { describe, it, expect } from "vitest";
import { buildTimeCapsuleIcs, getCapsuleUnlockDate } from "@/utils/timeCapsuleHelper";

describe("TimeCapsule helpers", () => {
  it("computes unlock date accurately for 1, 5, and 10 years", () => {
    const base = new Date("2026-12-20T12:00:00.000Z");
    expect(getCapsuleUnlockDate(base, 1).getUTCFullYear()).toBe(2027);
    expect(getCapsuleUnlockDate(base, 5).getUTCFullYear()).toBe(2031);
    expect(getCapsuleUnlockDate(base, 10).getUTCFullYear()).toBe(2036);
  });

  it("builds a valid ICS calendar event with capsule code and date", () => {
    const unlock = new Date("2036-12-20T00:00:00.000Z");
    const ics = buildTimeCapsuleIcs({
      capsuleCode: "CAPSULE-AB12CD",
      name: "Atiq",
      unlockDate: unlock,
      years: 10,
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20361220");
    expect(ics).toContain("UID:CAPSULE-AB12CD@ju52-time-capsule");
    expect(ics).toContain("10-year letter written by Atiq");
    expect(ics).toContain("END:VCALENDAR");
  });
});
