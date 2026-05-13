/**
 * OpenAI Codex Execution Bias Extension
 *
 * Makes only openai-codex provider models more action-oriented:
 * - appends concise execution-bias guidance to the system prompt
 * - defaults compatible OpenAI Responses payloads to low verbosity and parallel tools
 * - retries one safe planning-only turn with an act-now follow-up steer
 */

import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";

type ProviderPayload = Record<string, unknown>;

type AssistantMessageLike = {
  role?: string;
  content?: unknown;
};

const EXECUTION_BIAS_SECTION = `## Execution Bias for OpenAI Codex
If the user asks you to do the work, start doing it in the same turn.
Use a real tool call or concrete action first when the task is actionable; do not stop at a plan or promise-to-act reply.
Commentary-only turns are incomplete when tools are available and the next action is clear.
If the work will take multiple steps or a while to finish, send one short progress update before or while acting.`;

const PLANNING_ONLY_RETRY_INSTRUCTION =
  "The previous assistant turn only described the plan. Do not restate the plan. Act now: take the first concrete tool action you can. If a real blocker prevents action, reply with the exact blocker in one sentence.";

const PLANNING_ONLY_PROMISE_RE =
  /\b(?:i(?:'ll| will)|let me|going to|first[, ]+i(?:'ll| will)|next[, ]+i(?:'ll| will)|i can do that)\b/i;
const PLANNING_ONLY_COMPLETION_RE =
  /\b(?:done|finished|implemented|implementation complete|updated|fixed|changed|ran|verified|verification passed|found|here(?:'s| is) what|blocked by|the blocker is)\b/i;
const QUESTION_OR_CHOICE_RE =
  /(?:\?\s*$|\b(?:which|what|how|should i|would you like|do you want|please choose|choose one|pick one|select one)\b|^\s*\d+[.)]\s+.+$)/im;

function isOpenAICodexProvider(model: unknown): boolean {
  return (
    typeof model === "object" &&
    model !== null &&
    "provider" in model &&
    (model as { provider?: unknown }).provider === "openai-codex"
  );
}

function applyOpenAICodexPayloadDefaults(payload: unknown): unknown {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return payload;
  }

  const next = payload as ProviderPayload;

  if (!("parallel_tool_calls" in next) && !("parallelToolCalls" in next)) {
    next.parallel_tool_calls = true;
  }

  const text =
    next.text && typeof next.text === "object" && !Array.isArray(next.text)
      ? (next.text as ProviderPayload)
      : {};
  if (!("verbosity" in text)) {
    text.verbosity = "low";
  }
  next.text = text;

  return next;
}

function extractAssistantText(message: AssistantMessageLike | undefined): string {
  if (!message || message.role !== "assistant") {
    return "";
  }

  const content = message.content;
  if (typeof content === "string") {
    return content;
  }
  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .map((part) => {
      if (typeof part === "string") {
        return part;
      }
      if (part && typeof part === "object" && "text" in part) {
        const text = (part as { text?: unknown }).text;
        return typeof text === "string" ? text : "";
      }
      return "";
    })
    .filter(Boolean)
    .join("\n\n");
}

function hasToolActivity(event: unknown): boolean {
  if (!event || typeof event !== "object") {
    return false;
  }
  const maybe = event as { toolResults?: unknown; message?: { toolCalls?: unknown } };
  return (
    (Array.isArray(maybe.toolResults) && maybe.toolResults.length > 0) ||
    (Array.isArray(maybe.message?.toolCalls) && maybe.message.toolCalls.length > 0)
  );
}

function isPlanningOnlyText(text: string): boolean {
  const normalized = text.trim();
  if (!normalized || normalized.length > 700 || normalized.includes("```")) {
    return false;
  }
  if (QUESTION_OR_CHOICE_RE.test(normalized)) {
    return false;
  }
  if (!PLANNING_ONLY_PROMISE_RE.test(normalized)) {
    return false;
  }
  if (PLANNING_ONLY_COMPLETION_RE.test(normalized)) {
    return false;
  }
  return true;
}

export default function (pi: ExtensionAPI) {
  let planningOnlyRetryUsed = false;

  pi.on("before_agent_start", (event, ctx) => {
    planningOnlyRetryUsed = false;

    if (!isOpenAICodexProvider(ctx.model)) {
      return;
    }

    return {
      systemPrompt: `${event.systemPrompt}\n\n${EXECUTION_BIAS_SECTION}`,
    };
  });

  pi.on("before_provider_request", (event, ctx) => {
    if (!isOpenAICodexProvider(ctx.model)) {
      return;
    }
    return applyOpenAICodexPayloadDefaults(event.payload);
  });

  pi.on("turn_end", (event, ctx) => {
    if (!isOpenAICodexProvider(ctx.model) || planningOnlyRetryUsed || hasToolActivity(event)) {
      return;
    }

    const text = extractAssistantText((event as { message?: AssistantMessageLike }).message);
    if (!isPlanningOnlyText(text)) {
      return;
    }

    planningOnlyRetryUsed = true;
    pi.sendUserMessage(PLANNING_ONLY_RETRY_INSTRUCTION, { deliverAs: "followUp" });
  });
}
