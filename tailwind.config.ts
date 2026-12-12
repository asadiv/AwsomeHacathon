import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8f6",
          100: "#d5efe9",
          200: "#aadfd3",
          300: "#78c7b7",
          400: "#47a896",
          500: "#2d8b7a",
          600: "#216f62",
          700: "#1c5950",
          800: "#194842",
          900: "#173c38",
          950: "#0b2220",
        },
        ink: {
          50: "#f4f6f8",
          100: "#e4e9ee",
          200: "#cbd5de",
          300: "#a7b6c6",
          400: "#7c91a7",
          500: "#61758c",
          600: "#4d5e73",
          700: "#3f4c5e",
          800: "#37414f",
          900: "#313844",
          950: "#20252d",
        },
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        urdu: ["var(--font-noto-nastaliq)", "Noto Nastaliq Urdu", "serif"],
      },
      boxShadow: {
        soft: "0 10px 40px -18px rgba(15, 40, 36, 0.35)",
        card: "0 1px 2px rgba(15, 40, 36, 0.06), 0 8px 24px -12px rgba(15, 40, 36, 0.18)",
      },
      backgroundImage: {
        "mesh-light":
          "radial-gradient(ellipse 80% 60% at 10% -10%, rgba(45, 139, 122, 0.18), transparent 55%), radial-gradient(ellipse 60% 50% at 100% 0%, rgba(31, 56, 68, 0.12), transparent 50%), linear-gradient(180deg, #f7faf9 0%, #eef3f2 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
