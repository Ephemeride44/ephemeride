import { formatTimes, formatUpdatedAt, parseLocalDateTime, relativeTime } from "@/lib/dates";
import { describeRecurrence, occurrenceDates } from "@/lib/recurrence";

it("lit les horodatages comme des heures locales", () => {
  expect(parseLocalDateTime("2027-05-21T16:30:00")?.getHours()).toBe(16);
  expect(parseLocalDateTime("2027-05-21 16:30:00")?.getDate()).toBe(21);
  expect(parseLocalDateTime(null)).toBeNull();
});

it("affiche les horaires, sauf minuit sans heure de fin", () => {
  expect(formatTimes({ start_at: "2027-05-21T19:30:00", end_at: "2027-05-21T22:00:00" })).toBe("19h30 — 22h00");
  expect(formatTimes({ start_at: "2027-05-21T00:00:00", end_at: null })).toBe("");
});

it("situe une date par rapport à maintenant", () => {
  const now = new Date(2027, 4, 21, 15, 0);
  expect(formatUpdatedAt(new Date(2027, 4, 20, 23, 5).toISOString(), now)).toBe("hier à 23h05");
  expect(relativeTime(new Date(2027, 4, 21, 12, 0).toISOString(), now.getTime())).toBe("il y a 3 h");
});

describe("récurrence", () => {
  it("saute une semaine sur deux, comptée depuis la date de début", () => {
    const rule = { interval: 2, weekdays: [3, 4], startDate: "2027-01-06", endDate: "2027-01-31" };
    expect(occurrenceDates(rule)).toEqual(["2027-01-06", "2027-01-07", "2027-01-20", "2027-01-21"]);
  });

  it("traverse le changement d'heure sans perdre de jour", () => {
    const rule = { interval: 1, weekdays: [0], startDate: "2027-03-21", endDate: "2027-04-04" };
    expect(occurrenceDates(rule)).toEqual(["2027-03-21", "2027-03-28", "2027-04-04"]);
  });

  it("se décrit en français", () => {
    expect(describeRecurrence({ interval: 2, weekdays: [4, 3] })).toBe("Toutes les 2 semaines, le mercredi et jeudi");
  });
});
