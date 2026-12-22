import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "SolaimanLipi", "Hind Siliguri", "Noto Sans Bengali", "sans-serif"],
        bengali: ["SolaimanLipi", "Hind Siliguri", "Noto Sans Bengali", "sans-serif"],
      },
      colors: {
        canvas: "#F0F4F9",
        surface: "#FFFFFF",
        ink: "#1F2937",
        accent: "#2563EB",
      },
      boxShadow: {
        paper: "0 1px 3px rgba(15, 23, 42, 0.08), 0 8px 24px rgba(15, 23, 42, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
