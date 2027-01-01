/** Une teinte par jour de la semaine (index = `getDay()`), comme sur le site (src/lib/colors.ts). */
const WEEKDAY_COLORS = ["#D4A5A5", "#8B9DC3", "#D4A574", "#9CAF88", "#A8B5C8", "#C89B7B", "#B8A9D9"];

export const weekdayColor = (date: Date): string => WEEKDAY_COLORS[date.getDay()];

/** Ajoute une opacité à une couleur `#rrggbb`. */
export const withAlpha = (hex: string, alpha: number): string =>
  `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
