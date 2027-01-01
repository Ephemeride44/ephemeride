import AsyncStorage from "@react-native-async-storage/async-storage";

import { loadConfig, parseConfig } from "@/lib/config";
import { selectDepartments } from "@/lib/departments";
import { idFromSlug, slugify } from "@/lib/text";

const config = { supabaseUrl: "https://db.example.org", supabaseAnonKey: "clé", departments: ["44"] };
const respond = (body: unknown) => {
  globalThis.fetch = jest.fn(async () => ({ ok: true, json: async () => body })) as never;
};

beforeEach(() => AsyncStorage.clear());

it("refuse une configuration inutilisable", () => {
  expect(parseConfig(null)).toBeNull();
  expect(parseConfig({ ...config, supabaseUrl: "javascript:alert(1)" })).toBeNull();
  expect(parseConfig({ ...config, supabaseAnonKey: "" })).toBeNull();
  expect(parseConfig({ ...config, departments: null })?.departments).toEqual([]);
});

it("demande la configuration au site puis la garde pour le lancement suivant", async () => {
  respond(config);
  expect(await loadConfig()).toEqual(config);
  globalThis.fetch = jest.fn(async () => Promise.reject(new Error("hors ligne"))) as never;
  expect(await loadConfig()).toEqual(config);
});

it("signale un premier lancement hors ligne", async () => {
  globalThis.fetch = jest.fn(async () => Promise.reject(new Error("hors ligne"))) as never;
  expect(await loadConfig()).toBeNull();
});

it("propose tous les départements si la liste est vide", () => {
  expect(selectDepartments([]).length).toBeGreaterThan(90);
  expect(selectDepartments(["85", "44"]).map(({ code }) => code)).toEqual(["44", "85"]);
});

it("calcule les mêmes slugs que le site", () => {
  expect(slugify(" Théâtre & Cinéma ")).toBe("theatre-cinema");
});

it("retrouve l'événement depuis l'adresse de sa page", () => {
  const id = "0b1c2d3e-0000-4000-8000-123456789abc";
  expect(idFromSlug(`bal-folk-${id}`)).toBe(id);
  expect(idFromSlug(id)).toBe(id);
  expect(idFromSlug("bal-folk")).toBeNull();
});
