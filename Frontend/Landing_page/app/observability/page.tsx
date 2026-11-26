import type { Metadata } from "next";
import Link from "next/link";
import ObservabilityBento from "@/components/ui/observability-bento";

export const metadata: Metadata = {
  title: "System Health & Observability — Devoxa Copilot",
  description:
    "Backend performance, LLM token expenditure and the live audit log feed.",
};

export default function ObservabilityPage() {
  return (
    <div className="dark min-h-screen bg-[#0a0a0a] text-foreground">
      <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 p-1 transition-colors hover:border-white/25"
              aria-label="Back to Devoxa home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/devoxa-icon.png"
                alt=""
                className="size-full rounded-md object-contain"
              />
            </Link>
            <div>
              <h1 className="font-heading text-[18px] font-bold leading-tight tracking-tight">
                System Health &amp; AI Observability
              </h1>
              <p className="font-accent text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Analytics · Page 3
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-2">
            <Link
              href="/workspace"
              className="font-accent rounded-full border border-border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
            >
              Operations Workspace
            </Link>
            <span className="font-mono rounded-full bg-foreground px-3 py-1.5 text-[12px] font-semibold text-background">
              agent@devoxa.ai
            </span>
          </nav>
        </header>

        <ObservabilityBento
          title="System Health"
          subtitle="Live · aggregated from tickets, draft_replies and audit_logs"
        />

        <p className="mt-6 text-center text-[11px] text-muted-foreground">
          Aggregated live from the Supabase{" "}
          <span className="font-mono text-foreground">tickets</span>,{" "}
          <span className="font-mono text-foreground">draft_replies</span> and{" "}
          <span className="font-mono text-foreground">audit_logs</span> tables via
          the analytics endpoint. Token and latency metering is not implemented
          in the pipeline yet, so those two tiles read as unavailable.
        </p>
      </div>
    </div>
  );
}
