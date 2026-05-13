/**
 * Superpowers Extension
 *
 * Integrates the obra/superpowers skill library into pi, following the same
 * three-part pattern used by the OpenCode, Claude Code, and Codex integrations:
 *
 *   1. Skills are auto-discovered from the installed package's skills/ directory
 *      via the packages key in settings.json — no extra wiring needed here.
 *
 *   2. A `load_skill` tool is registered as the pi equivalent of Claude Code's
 *      native `Skill` tool, letting the LLM load full skill content on demand.
 *
 *   3. The `using-superpowers` bootstrap is injected as a hidden context message
 *      at the start of each session (once only, not repeated each turn) with a
 *      pi-specific tool mapping so the LLM knows how to translate skill
 *      instructions written for Claude Code into pi actions.
 *
 * Installation (one-time):
 *   PI_CODING_AGENT_DIR=pi pi install git:github.com/obra/superpowers
 */

import { readFile, readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { Type } from "typebox";

// ── Helpers ───────────────────────────────────────────────────────────────────

function superpowersRoot(): string {
  const agentDir =
    process.env["PI_CODING_AGENT_DIR"] ?? join(homedir(), ".pi", "agent");
  return join(agentDir, "git/github.com/obra/superpowers");
}

function stripFrontmatter(content: string): string {
  const match = content.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
  return match ? match[1]! : content;
}

// ── Extension ─────────────────────────────────────────────────────────────────

export default function (pi: ExtensionAPI) {

  // ── load_skill tool ─────────────────────────────────────────────────────────
  //
  // Direct equivalent of Claude Code's `Skill` tool. Skills reference it
  // extensively; without this the LLM has no way to pull skill content in-turn.

  pi.registerTool({
    name: "load_skill",
    label: "Load Skill",
    description:
      "Load a superpowers skill by name to get its full workflow instructions. " +
      "Available skills: brainstorming, test-driven-development, systematic-debugging, " +
      "writing-plans, executing-plans, subagent-driven-development, requesting-code-review, " +
      "receiving-code-review, using-git-worktrees, finishing-a-development-branch, " +
      "verification-before-completion, dispatching-parallel-agents, writing-skills, " +
      "using-superpowers.",
    promptSnippet: "Load a superpowers skill to get detailed workflow instructions",
    promptGuidelines: [
      "Use load_skill BEFORE starting any implementation, design, debugging, or planning task.",
      "If there is even a 1% chance a skill applies, load and follow it.",
    ],
    parameters: Type.Object({
      skill: Type.String({
        description: "Skill name, e.g. brainstorming, test-driven-development, systematic-debugging",
      }),
    }),

    async execute(_id, params) {
      const skillPath = join(superpowersRoot(), "skills", params.skill, "SKILL.md");
      try {
        const raw = await readFile(skillPath, "utf8");
        return {
          content: [{ type: "text", text: stripFrontmatter(raw) }],
          details: { skill: params.skill },
        };
      } catch {
        let hint = "";
        try {
          const entries = await readdir(join(superpowersRoot(), "skills"));
          hint = `\nAvailable skills: ${entries.join(", ")}`;
        } catch {}
        throw new Error(`Skill '${params.skill}' not found.${hint}`);
      }
    },
  });

  // ── Bootstrap injection ─────────────────────────────────────────────────────
  //
  // Mirrors the OpenCode plugin's approach: inject the using-superpowers skill
  // content (with tool mapping) as a hidden context message on the first turn
  // of each session. Injecting as a message (not the system prompt) avoids
  // per-turn token bloat — pi's buildSessionContext() includes it once in the
  // conversation history, not prepended to every API call payload.

  pi.on("before_agent_start", async (_event, ctx) => {
    // Only inject once per session branch.
    const alreadyBootstrapped = ctx.sessionManager.getBranch().some(
      (entry) =>
        entry.type === "custom_message" &&
        (entry as { customType?: string }).customType === "superpowers-bootstrap",
    );
    if (alreadyBootstrapped) return;

    const skillPath = join(superpowersRoot(), "skills/using-superpowers/SKILL.md");
    let skillContent: string;
    try {
      const raw = await readFile(skillPath, "utf8");
      skillContent = stripFrontmatter(raw);
    } catch {
      return; // Package not installed — degrade silently.
    }

    const toolMapping =
      `**Tool Mapping for pi:**\n` +
      `When skills reference Claude Code tools, use these pi equivalents:\n` +
      `- \`Skill\` tool → \`load_skill\` tool (load any skill by name)\n` +
      `- \`TodoWrite\` → \`write\` tool (maintain a TODO.md file)\n` +
      `- \`Task\` (parallel subagents) → not supported; work sequentially\n` +
      `- \`Read\`, \`Write\`, \`Edit\`, \`Bash\`, \`Grep\`, \`Glob\` → same names in pi`;

    const content =
      `<EXTREMELY_IMPORTANT>\n` +
      `You have superpowers.\n\n` +
      `**The using-superpowers skill is already loaded below — ` +
      `do NOT call load_skill("using-superpowers") again.**\n\n` +
      `${skillContent}\n\n` +
      `${toolMapping}\n` +
      `</EXTREMELY_IMPORTANT>`;

    return {
      message: {
        customType: "superpowers-bootstrap",
        content,
        display: false,
      },
    };
  });
}
