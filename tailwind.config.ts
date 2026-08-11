import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0B0B0F",
        surface: "#15151B",
        surface2: "#1D1D24",
        border: "#2A2A33",
        gold: "#C9A66B",
        goldSoft: "#E4CDA0",
        text: "#F2F0EB",
        muted: "#9A98A3",
        danger: "#E0665C",
        success: "#7FB88F",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      boxShadow: {
        premium: "0 20px 60px -15px rgba(0,0,0,0.6)",
        gold: "0 0 0 1px rgba(201,166,107,0.4), 0 10px 30px -10px rgba(201,166,107,0.25)",
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #C9A66B 0%, #E4CDA0 50%, #C9A66B 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
