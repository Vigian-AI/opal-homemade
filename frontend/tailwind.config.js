/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        brand: {
          dark: "#431654",
          DEFAULT: "#732B88",
          royal: "#8B3CA3",
          muted: "#E5D4EC",
          light: "#F6EFF9",
        },
        gold: {
          DEFAULT: "#E5B80B",
          bright: "#FDD100",
          deep: "#B8860B",
          light: "#FFF6CC",
        },
        surface: "#FAF8F5",
        ink: "#1C1520",
      },
    },
  },
  plugins: [],
};
