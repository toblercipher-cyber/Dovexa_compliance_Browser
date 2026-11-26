import type { Metadata } from "next";
import WorkspaceShell from "@/components/ui/workspace-shell";

export const metadata: Metadata = {
  title: "Operations Workspace — Devoxa Copilot",
  description:
    "AG-UI control center: live ticket queue, agent execution stream and draft review.",
};

export default function WorkspacePage() {
  return <WorkspaceShell />;
}
