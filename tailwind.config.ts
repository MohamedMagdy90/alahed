import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

export default {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", md: "2rem", xl: "2.5rem" },
      screens: { "2xl": "1440px" },
    },
    extend: {
      colors: {
        ink: { DEFAULT: "#0A1430", 900: "#060D22", 800: "#0D1A3D", 700: "#13245A" },
        navy: { DEFAULT: "#13285E", light: "#1C3A80" },
        brand: { DEFAULT: "#1F4FA8", 50: "#EEF3FB", 100: "#DCE6F6", 300: "#7C9CD6", 500: "#2D62C4", 600: "#1F4FA8", 700: "#173D84" },
        leaf: { DEFAULT: "#5DB543", 50: "#EFF8EC", 300: "#9ED38D", 600: "#3F9A2C", 700: "#2E7A20" },
        pearl: { DEFAULT: "#F4F2EC", 50: "#FBFAF7", 100: "#F4F2EC", 200: "#E8E4DA" },
        haze: { DEFAULT: "#6A7290", 300: "#A7ADC2", 200: "#C9CDDA" },
        line: "rgba(10, 20, 48, 0.12)",
        dopet: "#E0322F",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        muted: { DEFAULT: "hsl(var(--muted))", foreground: "hsl(var(--muted-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
      },
      fontFamily: {
        display: ["var(--font-display)", "var(--font-arabic)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "var(--font-arabic)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
        serif: ["var(--font-serif)", "var(--font-arabic)", "Georgia", "serif"],
        arabic: ["var(--font-arabic)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-2xl": ["clamp(3rem, 7.2vw, 7.5rem)", { lineHeight: "0.95", letterSpacing: "-0.035em" }],
        "display-xl": ["clamp(2.6rem, 5.4vw, 5.25rem)", { lineHeight: "1", letterSpacing: "-0.03em" }],
        "display-lg": ["clamp(2.1rem, 3.8vw, 3.75rem)", { lineHeight: "1.05", letterSpacing: "-0.025em" }],
        "display-md": ["clamp(1.6rem, 2.6vw, 2.5rem)", { lineHeight: "1.12", letterSpacing: "-0.02em" }],
        eyebrow: ["0.72rem", { lineHeight: "1", letterSpacing: "0.18em" }],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      transitionDuration: { 1200: "1200ms", 1400: "1400ms", 1600: "1600ms" },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out-quart": "cubic-bezier(0.76, 0, 0.24, 1)",
      },
      keyframes: {
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        "spin-rev": { to: { transform: "rotate(-360deg)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        "marquee-rev": { from: { transform: "translateX(-50%)" }, to: { transform: "translateX(0)" } },
        ping2: { "0%": { transform: "scale(1)", opacity: "0.6" }, "100%": { transform: "scale(3.2)", opacity: "0" } },
        progress: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
        kenburns: { from: { transform: "scale(1.04)" }, to: { transform: "scale(1.14)" } },
      },
      animation: {
        "spin-slow": "spin-slow 90s linear infinite",
        "spin-slower": "spin-slow 140s linear infinite",
        "spin-rev": "spin-rev 110s linear infinite",
        marquee: "marquee 48s linear infinite",
        "marquee-rev": "marquee-rev 52s linear infinite",
        ping2: "ping2 2.4s cubic-bezier(0, 0, 0.2, 1) infinite",
        kenburns: "kenburns 14s ease-out forwards",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    // `pin:` = screens big enough for pinned (sticky, scroll-driven) storytelling: the home "What we do" section.
    // A variant rather than a raw `screens` entry, which would disable the `max-*` variants used across the site.
    plugin(({ addVariant }) => {
      addVariant("pin", "@media (min-width: 1024px) and (min-height: 700px)");
      // Pinned but short (typical 13-15" laptops once the browser bar is taken off): tighter type and spacing.
      addVariant("pin-short", "@media (min-width: 1024px) and (min-height: 700px) and (max-height: 820px)");
    }),
  ],
} satisfies Config;
