/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4F7F2",
        ink: "#14231B",
        muted: "#576A5E",
        line: "#D3DCD1",
        brand: { DEFAULT: "#11804B", dark: "#0B5A35", tint: "#E3F4EA" },
        pixel: "#7BE04F",
        warn: { DEFAULT: "#8A5300", tint: "#FFF1D6" },
        bad: { DEFAULT: "#A3241A", tint: "#FDE8E6" },
        info: { DEFAULT: "#2F4B7C", tint: "#E6ECF7" },
      },
      fontFamily: {
        sans: ['"Schibsted Grotesk"', "ui-sans-serif", "system-ui", "sans-serif"],
        pixel: ["Silkscreen", "ui-monospace", "monospace"],
      },
      keyframes: {
        sweep: {
          "0%": { transform: "translateY(0)", opacity: "1" },
          "100%": { transform: "translateY(100%)", opacity: "0" },
        },
        chipIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        sweep: "sweep 1.8s ease-in-out 0.5s 1 both",
        chipIn: "chipIn 0.3s ease-out 2.2s 1 both",
      },
    },
  },
  plugins: [],
};
