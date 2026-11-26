"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import {
  motion,
  useInView,
  useScroll,
  useTransform,
  AnimatePresence,
} from "motion/react";
import {
  ArrowRight,
  ShieldCheck,
  Moon,
  Sun,
  Menu,
  X,
  Bot,
  Zap,
  CheckCircle2,
  FileCheck2,
} from "lucide-react";
import DevoxaLogo from "@/components/ui/devoxa-logo";

export default function Hero1() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const heroInView = useInView(heroRef, { once: true, margin: "-80px 0px" });

  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, 120]);
  const y2 = useTransform(scrollY, [0, 500], [0, -100]);

  const bars = [40, 65, 45, 80, 75, 90];
  const latencyLabels = ["50ms", "90ms", "65ms", "110ms", "95ms", "42ms"];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const navLinks = [
    { href: "/features", label: "Capabilities" },
    { href: "/pipeline", label: "Multi-Agent Pipeline" },
    { href: "/compliance", label: "Compliance & Harness" },
    { href: "/docs", label: "Architecture Docs" },
  ];

  return (
    <div
      className="min-h-screen bg-white dark:bg-zinc-950 overflow-hidden"
      style={{
        fontFamily: "var(--font-titillium), system-ui, sans-serif",
      }}
      ref={heroRef}
    >
      {/* ----------------- NAVBAR ----------------- */}
      <motion.header
        className={[
          "relative z-50 transition-all duration-300",
          scrolled
            ? "bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md shadow-[0_1px_0_0_rgba(0,0,0,0.06)] dark:shadow-[0_1px_0_0_rgba(255,255,255,0.06)]"
            : "bg-transparent",
        ].join(" ")}
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center justify-between h-18">
            <motion.div
              className="flex items-center gap-8"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.5 }}
            >
              <Link href="/" className="group py-1">
                <DevoxaLogo size={38} />
              </Link>

              <nav className="hidden md:flex items-center gap-1">
                {navLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="px-3.5 py-1.5 rounded-lg text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-all duration-150 font-semibold"
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            </motion.div>

            <motion.div
              className="hidden md:flex items-center gap-2.5"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15, duration: 0.5 }}
            >
              <button
                onClick={() => setDark(!dark)}
                className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                aria-label="Toggle theme"
              >
                {dark ? (
                  <Sun className="w-4.5 h-4.5 text-amber-400" />
                ) : (
                  <Moon className="w-4.5 h-4.5 text-zinc-600" />
                )}
              </button>
              <Link
                href="/login"
                className="px-3.5 py-1.5 text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors"
              >
                Agent Portal
              </Link>
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold shadow-sm hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-colors"
                >
                  <Bot className="w-4 h-4 text-red-500" />
                  Launch Workspace
                </Link>
              </motion.div>
            </motion.div>

            <div className="flex items-center gap-1 md:hidden">
              <button
                onClick={() => setDark(!dark)}
                className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                {dark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                {menuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              className="md:hidden bg-white dark:bg-zinc-950 border-t border-zinc-100 dark:border-zinc-800/60"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
            >
              <div className="px-4 py-3 space-y-1">
                {navLinks.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                    onClick={() => setMenuOpen(false)}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
              <div className="px-4 py-3 border-t border-zinc-100 dark:border-zinc-800/60 space-y-2">
                <Link
                  href="/workspace"
                  className="block px-3 py-2.5 rounded-lg text-sm font-semibold bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-center"
                  onClick={() => setMenuOpen(false)}
                >
                  Launch Operations Workspace
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      {/* ----------------- HERO SECTION ----------------- */}
      <section className="relative pt-12 pb-24 md:pt-16 md:pb-32 overflow-hidden">
        <motion.div
          className="pointer-events-none absolute -top-32 -right-32 w-[520px] h-[520px] rounded-full bg-red-500/5 dark:bg-red-500/10 blur-3xl"
          style={{ y: y1 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.6 }}
          transition={{ duration: 1 }}
        />
        <motion.div
          className="pointer-events-none absolute -bottom-48 -left-48 w-[600px] h-[600px] rounded-full bg-zinc-100 dark:bg-zinc-900 blur-2xl"
          style={{ y: y2 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ duration: 1, delay: 0.2 }}
        />

        <div
          className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:gap-16">
            {/* Left Column: Value Proposition */}
            <div className="lg:w-1/2 mb-14 lg:mb-0">
              {/* Clean Hero Brand Badge */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={heroInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.4, delay: 0.1 }}
                className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 backdrop-blur-md shadow-xs mb-8 transition-all hover:border-zinc-300 dark:hover:border-zinc-700"
              >
                <div className="size-5 rounded-md bg-zinc-950 dark:bg-zinc-800 flex items-center justify-center p-0.5 border border-white/10 shadow-xs">
                  <img
                    src="/devoxa-icon.png"
                    alt="Devoxa Logo"
                    className="size-full object-contain rounded-xs"
                  />
                </div>
                <span className="font-accent text-zinc-900 dark:text-zinc-100 text-xs font-semibold tracking-tight">
                  Devoxa Copilot
                </span>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="font-accent inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Hybrid RAG & LangGraph Engine v1.0
                </span>
              </motion.div>

              <motion.h1
                className="text-[2.6rem] sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-[-0.03em] text-zinc-950 dark:text-white mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={heroInView ? { opacity: 1, y: 0 } : {}}
                transition={{
                  duration: 0.6,
                  delay: 0.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                Enterprise Support
                <br />
                with{" "}
                <span className="relative">
                  <span className="relative z-10">Zero Hallucination</span>
                  <motion.span
                    className="absolute bottom-1 left-0 right-0 h-[6px] bg-red-500/25 dark:bg-red-500/35 rounded-full -z-0"
                    initial={{ scaleX: 0, originX: 0 }}
                    animate={heroInView ? { scaleX: 1 } : {}}
                    transition={{ duration: 0.6, delay: 0.75 }}
                  />
                </span>
              </motion.h1>

              <motion.p
                className="text-base md:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed mb-9 max-w-lg"
                initial={{ opacity: 0 }}
                animate={heroInView ? { opacity: 1 } : {}}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                Devoxa empowers internal support agents with multi-agent orchestration,
                dense & sparse hybrid retrieval, and automated compliance harnesses.
                Draft 100% cited, audit-verified replies in milliseconds.
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row gap-3.5"
                initial={{ opacity: 0, y: 12 }}
                animate={heroInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: 0.55 }}
              >
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Link
                    href="/workspace"
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold shadow-md hover:bg-zinc-800 dark:hover:bg-zinc-100 transition-all"
                  >
                    Launch Operations Workspace
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </motion.div>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Link
                    href="/compliance"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    Review Compliance Harness
                  </Link>
                </motion.div>
              </motion.div>

              {/* Verified Trust Metrics */}
              <motion.div
                className="flex items-center gap-4 mt-9 pt-6 border-t border-zinc-100 dark:border-zinc-800/80"
                initial={{ opacity: 0 }}
                animate={heroInView ? { opacity: 1 } : {}}
                transition={{ delay: 0.7, duration: 0.5 }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                  <span>100% Citation Backed</span>
                </div>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  <Zap className="size-4 text-amber-500 shrink-0" />
                  <span>&lt;1.2s Resolution Time</span>
                </div>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  <FileCheck2 className="size-4 text-indigo-500 shrink-0" />
                  <span>Deterministic Guardrails</span>
                </div>
              </motion.div>
            </div>

            {/* Right Column: AG-UI Operations Workspace Preview */}
            <motion.div
              className="lg:w-1/2 relative"
              initial={{ opacity: 0, y: 32, scale: 0.96 }}
              animate={heroInView ? { opacity: 1, y: 0, scale: 1 } : {}}
              transition={{
                duration: 0.75,
                delay: 0.35,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <motion.div
                className="absolute -right-4 -bottom-4 w-32 h-32 bg-red-500/10 dark:bg-red-500/15 rounded-2xl blur-xl"
                initial={{ rotate: 0 }}
                animate={{ rotate: 8 }}
                transition={{ type: "spring", stiffness: 60, delay: 1 }}
              />

              <div className="relative z-10 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-[0_12px_44px_-8px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_44px_-8px_rgba(0,0,0,0.7)] overflow-hidden">
                {/* Header Window Bar with Devoxa Mark */}
                <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-50/90 dark:bg-zinc-950 border-b border-zinc-100 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400/90" />
                    <div className="w-3 h-3 rounded-full bg-amber-400/90" />
                    <div className="w-3 h-3 rounded-full bg-emerald-400/90" />
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="size-4 rounded-sm bg-zinc-950 dark:bg-zinc-800 p-0.5 border border-white/10 flex items-center justify-center">
                      <img
                        src="/devoxa-icon.png"
                        alt="Devoxa"
                        className="size-full object-contain"
                      />
                    </div>
                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-200 tracking-tight">
                      Devoxa AG-UI — Live Operations Workspace
                    </span>
                  </div>
                  <div className="w-12" />
                </div>

                <div className="p-5 space-y-5">
                  {/* Real System Metric Cards */}
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: "Active Queue", value: "34", delta: "Processing", color: "text-amber-500" },
                      { label: "Confidence", value: "98.4%", delta: "Passed", color: "text-emerald-500" },
                      { label: "Anamnesis Hits", value: "91%", delta: "Instant Hit", color: "text-indigo-500" },
                    ].map((s, i) => (
                      <motion.div
                        key={i}
                        className="bg-zinc-50 dark:bg-zinc-950 rounded-xl p-3 border border-zinc-100 dark:border-zinc-800"
                        initial={{ opacity: 0, y: 8 }}
                        animate={heroInView ? { opacity: 1, y: 0 } : {}}
                        transition={{ delay: 0.6 + i * 0.08, duration: 0.4 }}
                      >
                        <p className="font-accent text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 mb-1 tracking-wider uppercase">
                          {s.label}
                        </p>
                        <p className="text-xl font-bold text-zinc-950 dark:text-white tracking-tight">
                          {s.value}
                        </p>
                        <p className={`text-[11px] ${s.color} font-semibold mt-0.5`}>
                          {s.delta}
                        </p>
                      </motion.div>
                    ))}
                  </div>

                  {/* Real-time Ingested Support Tickets */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-white tracking-tight">
                        Live Inbound Tickets
                      </p>
                      <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                        Supabase Sync: Active
                      </span>
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          code: "ERR_502_AUTH",
                          subject: "API Gateway Token Expired",
                          manual: "Technical Manual v1.0",
                          status: "Draft Ready",
                          badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                        },
                        {
                          code: "#SKU-9921",
                          subject: "Enterprise Invoicing Dispute",
                          manual: "Billing SLA Sec. 4.2",
                          status: "Approved",
                          badge: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
                        },
                      ].map((ticket, i) => (
                        <motion.div
                          key={i}
                          className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-100 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                          initial={{ opacity: 0, x: -8 }}
                          animate={heroInView ? { opacity: 1, x: 0 } : {}}
                          transition={{ delay: 0.7 + i * 0.1, duration: 0.4 }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-mono text-[10px] font-bold text-zinc-700 dark:text-zinc-300 border border-zinc-300/50 dark:border-zinc-700">
                              {i === 0 ? "RAG" : "FIN"}
                            </div>
                            <div>
                              <p className="text-[13px] font-semibold text-zinc-900 dark:text-white leading-tight">
                                <span className="text-red-500 mr-1.5 font-mono text-xs">[{ticket.code}]</span>
                                {ticket.subject}
                              </p>
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                Source: {ticket.manual}
                              </p>
                            </div>
                          </div>
                          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${ticket.badge}`}>
                            {ticket.status}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Multi-Agent Latency Graph */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-white tracking-tight">
                        LangGraph Agent Pipeline Latency
                      </p>
                      <span className="text-[10px] font-mono text-emerald-500 font-medium">
                        Avg: 67ms
                      </span>
                    </div>

                    <div className="flex items-end gap-2 h-20 px-1">
                      {bars.map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 flex flex-col items-center gap-1"
                        >
                          <motion.div
                            className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-t-md relative overflow-hidden"
                            style={{ height: `${h}%` }}
                            initial={{ scaleY: 0, originY: 1 }}
                            animate={heroInView ? { scaleY: 1 } : {}}
                            transition={{
                              delay: 0.8 + i * 0.06,
                              duration: 0.5,
                              ease: "easeOut",
                            }}
                          >
                            {h === 90 && (
                              <div className="w-full h-full bg-red-500 rounded-t-md" />
                            )}
                          </motion.div>
                          <span className="text-[9px] font-mono text-zinc-400 dark:text-zinc-600">
                            {latencyLabels[i]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Trusted Integrations Section */}
          <motion.div
            className="mt-20"
            initial={{ opacity: 0, y: 16 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 1.0, duration: 0.5 }}
          >
            <p className="font-accent text-center text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-6">
              Compatible With Enterprise Infrastructure
            </p>
            <div className="flex flex-wrap items-center justify-center gap-10">
              {[
                { name: "Supabase Vector", desc: "pgvector & tsvector" },
                { name: "FastAPI Engine", desc: "Async Webhooks" },
                { name: "Groq Llama 3.3", desc: "Fast Inference" },
                { name: "Google Gemini", desc: "Specialist Drafting" },
                { name: "Zapier Automations", desc: "Gmail Outbound" },
              ].map((tech, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center justify-center opacity-70 hover:opacity-100 transition-opacity cursor-default"
                >
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-200 tracking-tight">
                    {tech.name}
                  </span>
                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono">
                    {tech.desc}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
export { Hero1 as Hero4 };
