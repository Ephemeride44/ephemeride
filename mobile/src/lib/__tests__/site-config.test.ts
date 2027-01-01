import { execFileSync } from "node:child_process";
import path from "node:path";

/** Le script est un module ES : on l'exécute avec Node plutôt que dans Jest. */
const find = (script: string) =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `import { findCredentials } from ${JSON.stringify(path.resolve("scripts/site-config.mjs"))};
         process.stdout.write(JSON.stringify(findCredentials(process.env.SCRIPT)));`,
      ],
      { env: { ...process.env, SCRIPT: script }, encoding: "utf8" },
    ),
  );

it("retrouve l'adresse et la clé publique dans le JavaScript du site", () => {
  expect(find(`let r=(0,n.createClient)("https://db.example.org","eyJhbGci.eyJyb2xl.c2ln");`)).toEqual({
    supabaseUrl: "https://db.example.org",
    supabaseAnonKey: "eyJhbGci.eyJyb2xl.c2ln",
  });
  expect(find(`let a="https://db.example.org",b="sb_publishable_abc";`)?.supabaseAnonKey).toBe("sb_publishable_abc");
  expect(find(`fetch("https://db.example.org","GET")`)).toBeNull();
});
