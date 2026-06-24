/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Manrope", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 10px 30px -18px rgba(15, 23, 42, 0.25)",
        "card-hover": "0 24px 45px -22px rgba(15, 23, 42, 0.32)",
      },
    },
  },
  plugins: [],
};
