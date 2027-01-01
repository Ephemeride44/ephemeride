import { EMPTY_PROPOSAL, proposalProblem, proposalRows, type Proposal } from "@/lib/proposal";

const proposal: Proposal = {
  ...EMPTY_PROPOSAL,
  name: " Bal folk ",
  date: "2099-06-01",
  startTime: "20:30",
  city: "clisson",
  department: "44",
  price: "prix libre",
  url: "example.org",
};

it("liste ce qui manque", () => {
  expect(proposalProblem(EMPTY_PROPOSAL)).toBe("Il manque le nom, la date, l'heure de début, le département.");
  expect(proposalProblem(proposal)).toBeNull();
  expect(proposalProblem({ ...proposal, date: "2020-01-01" })).toBe("La date est déjà passée.");
});

it("prépare une ligne en attente de validation", () => {
  expect(proposalRows(proposal, null, null)).toEqual([
    expect.objectContaining({
      name: "Bal folk",
      status: "pending",
      start_at: "2099-06-01T20:30:00",
      end_at: null,
      location_city: "CLISSON",
      price: "Prix libre",
      url: "https://example.org",
      created_by: null,
    }),
  ]);
});

it("crée une ligne par date d'une récurrence", () => {
  // Le 1er juin 2099 est un lundi.
  const recurring = { ...proposal, recurring: true, endDate: "2099-06-15", weekdays: [1] };
  expect(proposalRows(recurring, null, "u1").map((row) => row.start_at)).toEqual([
    "2099-06-01T20:30:00",
    "2099-06-08T20:30:00",
    "2099-06-15T20:30:00",
  ]);
  expect(proposalProblem({ ...recurring, endDate: "2099-05-01" })).toBe("La date de fin précède la date de début.");
});
