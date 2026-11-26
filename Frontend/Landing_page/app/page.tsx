import { saira } from "./fonts";
import DemoHero4 from "@/components/ui/demo";
import Bento5 from "@/components/ui/block-bento-5";
import Feature from "@/components/ui/block-feature";
import HalftoneWordmarkFooter from "@/components/ui/halftone-wordmark-footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground selection:bg-zinc-800 selection:text-white">
      {/* Section 1: Hero with Devoxa Navbar */}
      <DemoHero4 />

      {/* Section 2: Bento Grid / High-Yield Financial Systems */}
      <Bento5 />

      {/* Section 3: Feature Architecture & Tech Belt */}
      <Feature />

      {/* Section 4: Interactive Halftone Wordmark Footer */}
      <HalftoneWordmarkFooter
        wordmark="devoxa"
        label="Devoxa Copilot"
        meta="©2026 Devoxa · Support & Compliance"
        preset="night"
        height="560px"
        /* Canvas needs the resolved face, not the CSS custom property. */
        fontFamily={saira.style.fontFamily}
        fontWeight={800}
      />
    </main>
  );
}
