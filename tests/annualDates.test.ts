import {
  createTaskActionToken,
  verifyTaskActionToken,
} from "../supabase/functions/_shared/taskActionToken";
import { describe, test, expect } from "bun:test";
import {
  reminderGroups,
  nextOccurrence,
  upcoming,
  occurrence,
  shiftDate,
  reminderCopy,
  normaliseLayout,
  londonDate,
  type AnnualDate,
} from "../supabase/functions/_shared/annualDates";
import { androidChannelFor } from "../supabase/functions/_shared/schoolDigest";
const event: AnnualDate = {
  id: "a",
  family_id: "f",
  kind: "birthday",
  name: "Alex",
  month: 1,
  day: 13,
  year: 2010,
  details: "",
  send_card: true,
};
describe("annual dates", () => {
  test("next birthday crosses New Year and shows age they will turn", () => {
    const [e] = upcoming([event], "2026-12-30", 14);
    expect(e.nextDate).toBe("2027-01-13");
    expect(e.age).toBe(17);
  });
  test("birth year is optional", () =>
    expect(
      upcoming([{ ...event, year: null }], "2026-12-30")[0].age,
    ).toBeNull());
  test("today is still upcoming", () =>
    expect(nextOccurrence(event, "2027-01-13")).toBe("2027-01-13"));
  test("past dates roll to next year", () =>
    expect(nextOccurrence(event, "2027-01-14")).toBe("2028-01-13"));
  test("two-week window is inclusive, excludes later dates", () => {
    expect(
      upcoming([event, { ...event, id: "b", day: 14 }], "2026-12-30", 14).map(
        (e) => e.id,
      ),
    ).toEqual(["a"]);
  });
  test("leap day uses 28 February in non-leap years", () => {
    expect(occurrence({ month: 2, day: 29 }, 2027)).toBe("2027-02-28");
    expect(occurrence({ month: 2, day: 29 }, 2028)).toBe("2028-02-29");
  });
  test("two weeks is fourteen calendar days even across clock changes", () =>
    expect(shiftDate("2027-03-21", 14)).toBe("2027-04-04"));
  test("UK date uses London rather than device timezone", () =>
    expect(londonDate(new Date("2027-06-01T23:30:00Z"))).toBe("2027-06-02"));
  test("card reminders group and name every event", () => {
    const copy = reminderCopy(
      [event, { ...event, id: "b", name: "Sam", kind: "anniversary" }],
      true,
    );
    expect(copy.title).toBe("2 cards needed");
    expect(copy.body).toContain("Alex's birthday; Sam's anniversary");
  });
  test("on-day wording is identical regardless of card toggle", () =>
    expect(reminderCopy([event], false)).toEqual(
      reminderCopy([{ ...event, send_card: false }], false),
    ));
  test("Other reminders use neutral wording and details", () => {
    expect(
      reminderCopy(
        [
          {
            ...event,
            kind: "other",
            name: "Remember Grandad",
            details: "Visit the garden",
          },
        ],
        false,
      ).body,
    ).toBe("Today: Remember Grandad — Visit the garden.");
  });
  test("layout drops removed IDs, deduplicates and adds new tiles", () =>
    expect(
      normaliseLayout(["b", "b", "old"], ["a", "old"], ["a", "b", "c"]),
    ).toEqual({ order: ["b", "a", "c"], hidden: ["a"] }));
  test("annual category safely falls back on older phones", () => {
    expect(androidChannelFor("annual_dates", null)).toBe("task_reminders");
    expect(androidChannelFor("annual_dates", ["annual_dates"])).toBe(
      "annual_dates",
    );
  });
});

describe("scheduled annual reminder selection", () => {
  test("only card-enabled events exactly fourteen days away get early tasks", () => {
    const groups = reminderGroups(
      [
        event,
        { ...event, id: "b", name: "Sam", send_card: false },
        { ...event, id: "c", day: 12 },
      ],
      "2026-12-30",
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].date).toBe("2027-01-13");
    expect(groups[0].events.map((e) => e.id)).toEqual(["a"]);
    expect(groups[0].early).toBe(true);
  });
  test("on-day alerts include card and non-card events but keep families separate", () => {
    const groups = reminderGroups(
      [
        event,
        { ...event, id: "b", send_card: false },
        { ...event, id: "c", family_id: "other-family" },
      ],
      "2027-01-13",
    );
    expect(groups).toHaveLength(2);
    expect(groups[0].early).toBe(false);
    expect(groups[0].events.map((e) => e.id)).toEqual(["a", "b"]);
    expect(groups[1].events.map((e) => e.id)).toEqual(["c"]);
  });
  test("anniversaries and Other repeat each year without birthday age labels", () => {
    const dates = upcoming(
      [
        { ...event, kind: "anniversary" },
        { ...event, id: "b", kind: "other" },
      ],
      "2026-12-30",
    );
    expect(dates.map((e) => e.age)).toEqual([null, null]);
    expect(dates.map((e) => e.nextDate)).toEqual(["2027-01-13", "2027-01-13"]);
  });
});

test("Mark done token can complete only the grouped card task for its recipient", async () => {
  const taskId = "11111111-1111-4111-8111-111111111111";
  const userId = "22222222-2222-4222-8222-222222222222";
  const token = await createTaskActionToken(
    taskId,
    userId,
    "local-test-secret",
  );
  expect(
    await verifyTaskActionToken(taskId, token, "local-test-secret"),
  ).toEqual({ userId });
  expect(
    await verifyTaskActionToken(
      "33333333-3333-4333-8333-333333333333",
      token,
      "local-test-secret",
    ),
  ).toBeNull();
  expect(await verifyTaskActionToken(taskId, token, "wrong-secret")).toBeNull();
});
