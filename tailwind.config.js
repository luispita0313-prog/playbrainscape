/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F3EC",
        surface: "#EAE4D7",
        ink: "#16161A",
        orbit: "#E05A47",
        alibi: "#2B6CB0",
        leap: "#4D7C0F",
        amber: "#C27803",
      },
    },
  },
  plugins: [],
};
