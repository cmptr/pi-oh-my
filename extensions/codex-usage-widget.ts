import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

import type { ExtensionAPI, ExtensionContext } from "@mariozechner/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@mariozechner/pi-tui";

type UsageResponse = {
	rate_limit?: {
		primary_window?: { used_percent?: number };
		secondary_window?: { used_percent?: number };
	};
};

type UsageState =
	| { kind: "loading" }
	| { kind: "ready"; fiveHour: number; weekly: number }
	| { kind: "unavailable" };

const WIDGET_ID = "codex-usage-widget";
const REFRESH_MS = 5 * 60 * 1000;
const AUTH_PATH = join(homedir(), ".pi", "agent", "auth.json");
const ENDPOINT = "https://chatgpt.com/backend-api/wham/usage";

async function loadToken(): Promise<string> {
	const raw = await readFile(AUTH_PATH, "utf8");
	const parsed = JSON.parse(raw) as { "openai-codex"?: { access?: unknown } };
	const token = parsed["openai-codex"]?.access;
	if (typeof token !== "string" || token.length === 0) {
		throw new Error("missing openai-codex access token");
	}
	return token;
}

function parseUsage(data: UsageResponse): { fiveHour: number; weekly: number } {
	const fiveHour = data.rate_limit?.primary_window?.used_percent;
	const weekly = data.rate_limit?.secondary_window?.used_percent;
	if (typeof fiveHour !== "number" || typeof weekly !== "number") {
		throw new Error("missing usage percentages");
	}
	return { fiveHour, weekly };
}

async function fetchUsage(): Promise<{ fiveHour: number; weekly: number }> {
	const token = await loadToken();
	const response = await fetch(ENDPOINT, {
		headers: {
			Authorization: `Bearer ${token}`,
		},
	});
	if (!response.ok) {
		throw new Error(`usage request failed: ${response.status}`);
	}
	const data = (await response.json()) as UsageResponse;
	return parseUsage(data);
}

function renderWidget(ctx: ExtensionContext, state: UsageState) {
	if (!ctx.hasUI) return;

	const text =
		state.kind === "loading"
			? "Codex usage loading..."
			: state.kind === "ready"
				? `Codex usage  5 hour: ${state.fiveHour}%  weekly: ${state.weekly}%`
				: "Codex usage unavailable";

	ctx.ui.setWidget(
		WIDGET_ID,
		(_tui, theme) => ({
			invalidate() {},
			render(width: number) {
				const line = theme.fg("dim", text);
				const rendered = truncateToWidth(line, width);
				const pad = Math.max(0, width - visibleWidth(rendered));
				return [`${" ".repeat(pad)}${rendered}`];
			},
		}),
		{ placement: "belowEditor" },
	);
}

export default function codexUsageWidget(pi: ExtensionAPI) {
	let state: UsageState = { kind: "loading" };
	let refreshTimer: NodeJS.Timeout | undefined;
	let activeRun = 0;

	const clearRefreshTimer = () => {
		if (refreshTimer) {
			clearInterval(refreshTimer);
			refreshTimer = undefined;
		}
	};

	const refresh = async (ctx: ExtensionContext) => {
		const runId = ++activeRun;
		try {
			const usage = await fetchUsage();
			if (runId !== activeRun) return;
			state = { kind: "ready", ...usage };
		} catch {
			if (runId !== activeRun) return;
			if (state.kind !== "ready") {
				state = { kind: "unavailable" };
			}
		}
		renderWidget(ctx, state);
	};

	pi.on("session_start", (_event, ctx) => {
		state = { kind: "loading" };
		renderWidget(ctx, state);
		clearRefreshTimer();
		void refresh(ctx);
		refreshTimer = setInterval(() => {
			void refresh(ctx);
		}, REFRESH_MS);
	});

	pi.on("session_shutdown", (_event, ctx) => {
		activeRun++;
		clearRefreshTimer();
		if (ctx.hasUI) {
			ctx.ui.setWidget(WIDGET_ID, undefined);
		}
	});
}
