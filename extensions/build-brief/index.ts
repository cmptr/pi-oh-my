// build-brief Pi extension — rewrites routine Gradle Bash tool commands
// to build-brief before execution.
//
// All rewrite logic lives in "build-brief rewrite" so other CLIs can
// reuse the same behavior without duplicating parsing rules here.

import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { isToolCallEventType } from "@mariozechner/pi-coding-agent";

export default function (pi: BuildBriefPi) {
  pi.on("tool_call", async (event, ctx) => {
    if (!isToolCallEventType("bash", event)) return;

    const command = event.input?.command;
    if (typeof command !== "string" || command.trim() === "") return;

    const result = await pi.exec("build-brief", ["rewrite", command], {
      signal: ctx?.signal,
      timeout: 5000,
    });

    if (result.code !== 0) return;

    const rewritten = result.stdout.trim();
    if (rewritten === "" || rewritten === command) return;

    event.input.command = rewritten;

    if (ctx.hasUI && ctx.ui) {
      ctx.ui.notify("[build-brief] Rewrote Gradle command to: " + rewritten, "info");
    }
  });
}
