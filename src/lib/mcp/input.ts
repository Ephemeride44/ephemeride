import { z } from "zod";

/**
 * Objet d'entrée qui refuse les champs inconnus en listant les champs acceptés.
 * Un agent peut garder une ancienne description des outils : sans cela, son
 * champ serait ignoré en silence.
 */
export function strictInput<Shape extends z.ZodRawShape>(shape: Shape) {
  const accepted = Object.keys(shape).join(", ");
  return z.strictObject(shape, {
    error: (issue) =>
      issue.code === "unrecognized_keys"
        ? `Champ inconnu : ${issue.keys.join(", ")}. Champs acceptés : ${accepted}`
        : undefined,
  });
}
