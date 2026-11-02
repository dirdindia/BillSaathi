/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        heading: ['"Jost"', '"Plus Jakarta Sans"', "sans-serif"],
        body: ['"Jost"', '"Plus Jakarta Sans"', "sans-serif"],
      },
      colors: {
        brand: {
          50: "#ecfdf5",
          100: "#d1fae5",
          200: "#a7f3d0",
          300: "#6ee7b7",
          400: "#34d399",
          500: "#10b981", // Vibrant Emerald Fintech Green
          600: "#059669", // Deep Emerald
          700: "#047857",
          800: "#065f46",
          900: "#064e3b",
          950: "#022c22",
        },
        electric: {
          200: "#e9d5ff",
          300: "#d8b4fe",
          400: "#c084fc",
          500: "#a855f7", // Hyper Violet
          600: "#9333ea",
          700: "#7e22ce",
          800: "#6b21a8",
        },
        gold: {
          400: "#fbbf24",
          500: "#f59e0b", // Warm Gold
          600: "#d97706",
        },
        obsidian: {
          900: "#060b14",
          950: "#030712",
        },
      },
      boxShadow: {
        glow: "0 0 50px -10px rgba(16, 185, 129, 0.45)",
        purpleGlow: "0 0 50px -10px rgba(168, 85, 247, 0.45)",
        goldGlow: "0 0 45px -10px rgba(245, 158, 11, 0.45)",
        "3d": "0 25px 60px -15px rgba(0, 0, 0, 0.25), 0 10px 25px -10px rgba(16, 185, 129, 0.2)",
        "3d-dark": "0 30px 70px -15px rgba(0, 0, 0, 0.7), 0 12px 30px -10px rgba(168, 85, 247, 0.3)",
        card: "0 20px 40px -15px rgba(0, 0, 0, 0.07)",
        cardDark: "0 20px 40px -15px rgba(0, 0, 0, 0.4)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } },
        floatReverse: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(12px)" } },
        floatSlow: { "0%,100%": { transform: "translateY(0) scale(1)" }, "50%": { transform: "translateY(-16px) scale(1.02)" } },
        pulseGlow: {
          "0%, 100%": { opacity: "0.5", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.05)" },
        },
        zoomSlow: {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.15)" },
          "100%": { transform: "scale(1)" },
        },
        heroZoom: {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.16)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        floatReverse: "floatReverse 7s ease-in-out infinite",
        floatSlow: "floatSlow 9s ease-in-out infinite",
        pulseGlow: "pulseGlow 6s ease-in-out infinite",
        zoomSlow: "zoomSlow 10s ease-in-out infinite alternate",
        heroZoom: "heroZoom 8s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
};
