import { agendaRows, eventsByDay } from "@/lib/agenda";
import { applyFilters, filterOptions, NO_FILTERS } from "@/lib/filters";
import type { AgendaEvent } from "@/lib/types";

const event = (id: string, start_at: string | null, rest: Partial<AgendaEvent> = {}) =>
  ({ id, name: id, start_at, category_ids: [], location_department: null, ...rest }) as AgendaEvent;

describe("agendaRows", () => {
  it("sépare les mois et repère le premier événement de chaque jour", () => {
    const rows = agendaRows([
      event("a", "2027-01-30T10:00:00"),
      event("b", "2027-01-30T20:00:00"),
      event("c", "2027-02-01T10:00:00"),
      event("sans-date", null),
    ]);
    expect(rows.map((row) => (row.kind === "event" ? [row.event.id, row.firstOfDay] : row.key))).toEqual([
      "janvier 2027",
      ["a", true],
      ["b", false],
      "février 2027",
      ["c", true],
    ]);
  });

  it("donne des clés distinctes aux événements passés du même mois", () => {
    const events = [event("a", "2027-01-30T10:00:00")];
    const keys = [...agendaRows(events), ...agendaRows(events, true)].map(({ key }) => key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

it("range les événements par jour puis par heure", () => {
  const days = eventsByDay([event("soir", "2027-01-30T20:00:00"), event("matin", "2027-01-30T10:00:00")]);
  expect(days.get("2027-01-30")?.map(({ id }) => id)).toEqual(["matin", "soir"]);
});

describe("filtres", () => {
  const events = [
    event("a", "2027-01-30T10:00:00", { location_department: "49", category_ids: ["musique"] }),
    event("b", "2027-01-30T10:00:00", { location_department: "44", category_ids: ["sport", "musique"] }),
  ];

  it("cumule département et catégories", () => {
    expect(applyFilters(events, NO_FILTERS)).toHaveLength(2);
    expect(applyFilters(events, { department: "44", categories: ["musique"] }).map(({ id }) => id)).toEqual(["b"]);
    expect(applyFilters(events, { department: "49", categories: ["sport"] })).toEqual([]);
  });

  it("garde un événement qui a au moins une des catégories cochées", () => {
    expect(applyFilters(events, { department: null, categories: ["sport", "danse"] }).map(({ id }) => id)).toEqual(["b"]);
    expect(applyFilters(events, { department: null, categories: ["sport", "musique"] })).toHaveLength(2);
  });

  it("ne propose que les choix présents dans l'agenda", () => {
    const categories = ["sport", "musique", "danse"].map((id) => ({ id, name: id }));
    const options = filterOptions(events, categories);
    expect(options.department.map(({ value }) => value)).toEqual(["44", "49"]);
    expect(options.categories.map(({ value }) => value)).toEqual(["sport", "musique"]);
    // Une catégorie cochée reste proposée, pour pouvoir la décocher.
    expect(filterOptions([], categories, ["danse"]).categories.map(({ value }) => value)).toEqual(["danse"]);
  });
});
