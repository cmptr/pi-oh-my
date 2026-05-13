/**
 * Default Tools Extension
 *
 * Pi's built-in tool set defaults to: read, bash, edit, write.
 * grep, find, and ls exist but are off by default, which causes the LLM to
 * reach for `bash` + `grep -n` / `find` / `ls` instead of the dedicated tools.
 *
 * This extension activates all seven built-in tools on every session start so
 * the LLM can use the right tool for the job.
 */

import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

const TOOLS = [
  // pi built-ins
  "read", "bash", "edit", "write", "grep", "find", "ls",
  // pi extensions
  "mcp", "todo_write", "subagent", "web_fetch",
  // tau-coding-agent extensions
  "signal_loop_success",
  "memory_update_block", "memory_append_log", "memory_dream",
  "websearch",
];

export default function (pi: ExtensionAPI) {
  pi.on("session_start", () => {
    pi.setActiveTools(TOOLS);
  });
}
