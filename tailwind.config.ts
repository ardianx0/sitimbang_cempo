import type { Config } from "tailwindcss";

/**
 * Token desain diambil apa adanya dari blok `tailwind.config` pada desain Stitch
 * (design/stitch_sitimbang_cempo_weighbridge_system/*). Nama token dipertahankan.
 */
const inter = ["var(--font-inter)", "Inter", "sans-serif"];

const config: Config = {
  darkMode: "class", // mode gelap belum diimplementasikan
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "deep-forest": "#14532D",
        "brand-green": "#238B57",
        "fresh-green": "#4CAF71",
        "light-green": "#DCFCE7",
        "pale-green": "#F0FDF4",
        "pure-white": "#FFFFFF",
        "main-background": "#F8FAFC",
        "border-subtle": "#E2E8F0",
        "text-primary": "#1E293B",
        "text-secondary": "#64748B",
        success: "#15803D",
        "on-success": "#FFFFFF",
        "success-container": "#DCFCE7",
        "on-success-container": "#14532D",
        warning: "#B45309",
        "on-warning": "#FFFFFF",
        "warning-container": "#FEF3C7",
        "on-warning-container": "#78350F",
        error: "#B91C1C",
        "on-error": "#FFFFFF",
        "error-container": "#FEE2E2",
        "on-error-container": "#7F1D1D",
        info: "#1D4ED8",
        "on-info": "#FFFFFF",
        "info-container": "#DBEAFE",
        "on-info-container": "#1E3A8A",
        "light-primary": "#14532D",
        "light-on-primary": "#FFFFFF",
        "light-primary-container": "#DCFCE7",
        "light-on-primary-container": "#14532D",
        "light-secondary": "#1B6E44",
        "light-on-secondary": "#FFFFFF",
        "light-secondary-container": "#F0FDF4",
        "light-on-secondary-container": "#14532D",
        "light-background": "#F8FAFC",
        "light-on-background": "#1E293B",
        "light-surface": "#FFFFFF",
        "light-on-surface": "#1E293B",
        "light-surface-container-low": "#F8FAFC",
        "light-surface-container": "#F1F5F9",
        "light-surface-container-high": "#E2E8F0",
        "light-on-surface-variant": "#64748B",
        "light-outline": "#CBD5E1",
        "light-outline-variant": "#E2E8F0",
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "8px",
        md: "10px",
        lg: "12px",
        xl: "16px",
        full: "9999px",
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        section: "24px",
        "page-margin": "24px",
      },
      fontFamily: {
        display: inter,
        headline: inter,
        title: inter,
        body: inter,
        label: inter,
        mono: ["var(--font-source-code-pro)", "Source Code Pro", "monospace"],
      },
      fontSize: {
        "display-lg": ["36px", { lineHeight: "44px", letterSpacing: "-0.5px", fontWeight: "700" }],
        "display-lg-mobile": ["28px", { lineHeight: "36px", letterSpacing: "-0.25px", fontWeight: "700" }],
        "headline-lg": ["24px", { lineHeight: "32px", letterSpacing: "-0.25px", fontWeight: "700" }],
        "headline-md": ["20px", { lineHeight: "28px", letterSpacing: "-0.15px", fontWeight: "600" }],
        "title-md": ["16px", { lineHeight: "24px", letterSpacing: "0px", fontWeight: "600" }],
        "body-lg": ["15px", { lineHeight: "22px", letterSpacing: "0px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "20px", letterSpacing: "0px", fontWeight: "400" }],
        "body-sm": ["13px", { lineHeight: "18px", letterSpacing: "0px", fontWeight: "400" }],
        "label-lg": ["14px", { lineHeight: "20px", letterSpacing: "0px", fontWeight: "600" }],
        "label-md": ["13px", { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" }],
        "label-sm": ["12px", { lineHeight: "16px", letterSpacing: "0.2px", fontWeight: "500" }],
        "mono-lg": ["16px", { lineHeight: "24px", letterSpacing: "0px", fontWeight: "600" }],
        "mono-md": ["13px", { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" }],
      },
      transitionDuration: {
        "state-change": "120ms",
        "surface-enter": "200ms",
        "surface-exit": "150ms",
      },
      transitionDelay: {
        "state-change": "0ms",
        "surface-enter": "0ms",
        "surface-exit": "0ms",
      },
      transitionTimingFunction: {
        "state-change": "ease-out",
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
        "surface-exit": "cubic-bezier(0.3, 0, 1, 1)",
      },
    },
  },
};

export default config;
