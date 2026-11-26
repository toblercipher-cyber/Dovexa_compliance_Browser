import { Maven_Pro, Saira, Titillium_Web } from "next/font/google";

/**
 * Devoxa landing page type system.
 *
 * Mirrors the requested Google Fonts request:
 *   family=Maven+Pro:wght@400..900
 *   family=Saira:ital,wght@0,100..900;1,100..900
 *   family=Titillium+Web:ital,wght@0,200;0,300;0,400;0,600;0,700;0,900;1,200;1,300;1,400;1,600;1,700
 *
 * Loaded through next/font so the faces are self-hosted at build time:
 * no render-blocking request to fonts.googleapis.com, no FOUT, and a
 * `size-adjust` fallback that removes layout shift.
 *
 * Roles:
 *   Saira         -> headings + hero display        (--font-saira / font-heading)
 *   Titillium Web -> body copy, UI, default sans    (--font-titillium / font-sans)
 *   Maven Pro     -> badges, eyebrows, small labels (--font-maven / font-accent)
 */

// Variable axis 100..900, upright + italic — matches `ital,wght@0,100..900;1,100..900`.
export const saira = Saira({
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-saira",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});

// Static cuts. Google ships italics only up to 700, so 900 is upright-only —
// exactly the set named in the request.
export const titilliumWeb = Titillium_Web({
  subsets: ["latin"],
  weight: ["200", "300", "400", "600", "700", "900"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-titillium",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});

// Variable axis 400..900, upright only (the request asks for no Maven italics).
export const mavenPro = Maven_Pro({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-maven",
  fallback: ["system-ui", "Segoe UI", "Arial", "sans-serif"],
});

export const fontVariables = [
  saira.variable,
  titilliumWeb.variable,
  mavenPro.variable,
].join(" ");
