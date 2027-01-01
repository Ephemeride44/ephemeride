import { type Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        ephemeride: "#1B263B", // Bleu nuit plus doux
        "ephemeride-light": "#243447", // Version légèrement plus claire
        "ephemeride-dark": "#162029", // Version plus sombre
        "ephemeride-foreground": "#ffffff",
        // Accent pêche/corail des CTA (identique en clair et sombre).
        "accent-peach": {
          DEFAULT: "hsl(var(--accent-peach))",
          hover: "hsl(var(--accent-peach-hover))",
          foreground: "hsl(var(--accent-peach-foreground))",
        },
        // Accent violet : état actif de la bascule de vue (Liste / Agenda).
        "accent-violet": {
          DEFAULT: "hsl(var(--accent-violet))",
          hover: "hsl(var(--accent-violet-hover))",
          foreground: "hsl(var(--accent-violet-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        // Un seul arrondi pour toute l'app, réglé par `--radius` (globals.css).
        // `sm` sert aux étiquettes et aux éléments imbriqués. `full` reste
        // réservé aux vrais ronds : avatars, pastilles, interrupteurs.
        DEFAULT: "var(--radius)",
        md: "var(--radius)",
        lg: "var(--radius)",
        xl: "var(--radius)",
        "2xl": "var(--radius)",
        "3xl": "var(--radius)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out",
      },
    },
  },
  plugins: [
    tailwindcssAnimate,
    // Tailwind ne fournit que `dark:`. Sans cette variante, les classes `light:`
    // sont ignorées (next-themes pose la classe `light` sur <html>).
    plugin(({ addVariant }) => addVariant("light", ":is(.light &)")),
  ],
} satisfies Config;
