/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: "#3b1466",
          DEFAULT: "#5b21b6",
          royal: "#6d28d9",
          light: "#ede9fe",
        },
        gold: "#d4af37",
      },
    },
  },
  plugins: [],
};