import { describe, it, expect } from "vitest";
import { isExpired, effectiveSubStatus, daysLeft } from "./subscription";

const past = "2020-01-01T00:00:00Z";
const future = new Date(Date.now() + 7 * 86_400_000).toISOString();

describe("subscription expiry", () => {
  it("is expired when explicitly marked expired", () => {
    expect(isExpired("expired", future)).toBe(true);
  });

  it("is expired when the valid-through date has passed", () => {
    expect(isExpired("active", past)).toBe(true);
    expect(isExpired("trial", past)).toBe(true);
  });

  it("is not expired with a future date or no date", () => {
    expect(isExpired("active", future)).toBe(false);
    expect(isExpired("trial", null)).toBe(false);
  });

  it("auto-flips active/trial to expired past the date", () => {
    expect(effectiveSubStatus("active", past)).toBe("expired");
    expect(effectiveSubStatus("active", future)).toBe("active");
    expect(effectiveSubStatus("trial", future)).toBe("trial");
  });

  it("counts whole days left (negative once past)", () => {
    expect(daysLeft(null)).toBeNull();
    expect(daysLeft(past)).toBeLessThan(0);
    expect(daysLeft(future)).toBeGreaterThan(0);
  });
});
