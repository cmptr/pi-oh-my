/**
 * Sessions Extension
 *
 * Adds a /sessions command that opens a searchable list of all sessions for the
 * current working directory. Use arrow keys to navigate, type to filter, and
 * press Enter to switch. The current session is marked and listed first.
 *
 * Keybindings inside the dialog:
 *   ↑ / ↓       navigate
 *   type        filter
 *   Enter       switch to session
 *   Ctrl+D      arm deletion of hovered session (current session is protected)
 *   Ctrl+D      (again, same item) confirm deletion
 *   any key     cancel pending deletion
 *   Esc         cancel
 *
 * Sessions are sorted most-recent-first by last-modified time. Each entry shows
 * the session's display name (set via /name) when one exists, falling back to
 * the first message text.
 */

import { unlink } from "node:fs/promises";
import type { ExtensionAPI } from "@mariozechner/pi-coding-agent";
import { DynamicBorder, SessionManager } from "@mariozechner/pi-coding-agent";
import {
  Container,
  Key,
  matchesKey,
  type SelectItem,
  SelectList,
  Text,
} from "@mariozechner/pi-tui";

function formatDate(date: Date): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("sessions", {
    description: "List and switch between sessions for this project",
    handler: async (_args, ctx) => {
      const sessions = await SessionManager.list(ctx.cwd);

      if (sessions.length === 0) {
        ctx.ui.notify("No sessions found for this directory", "info");
        return;
      }

      const currentFile = ctx.sessionManager.getSessionFile();

      // Sort: current session first, then most-recent-first
      const sorted = [...sessions].sort((a, b) => {
        const aCurrent = a.path === currentFile;
        const bCurrent = b.path === currentFile;
        if (aCurrent && !bCurrent) return -1;
        if (!aCurrent && bCurrent) return 1;
        return b.modified.getTime() - a.modified.getTime();
      });

      // Build the initial SelectItem list. `value` carries the file path so we
      // can act on it without a secondary lookup.
      let items: SelectItem[] = sorted.map((s) => ({
        value: s.path,
        label: s.path === currentFile
          ? `${s.name ?? s.firstMessage ?? s.id}  ← current`
          : (s.name ?? s.firstMessage ?? s.id),
        description: formatDate(s.modified),
      }));

      const choice = await ctx.ui.custom<string | null>((tui, theme, _kb, done) => {
        const listTheme = {
          selectedPrefix: (t: string) => theme.fg("accent", t),
          selectedText:   (t: string) => theme.fg("accent", t),
          description:    (t: string) => theme.fg("muted", t),
          scrollInfo:     (t: string) => theme.fg("dim", t),
          noMatch:        (t: string) => theme.fg("warning", t),
        };

        const HINT_IDLE    = " ↑↓ navigate  •  type to filter  •  enter select  •  ctrl+d delete  •  esc cancel";
        const HINT_CONFIRM = " ctrl+d again to confirm delete  •  any other key to cancel";

        // Persists across build() calls so pending state survives item rebuilds.
        let pendingDeletePath: string | null = null;

        // Reused across build() calls so setText() works without a rebuild.
        const hintText = new Text(theme.fg("dim", HINT_IDLE), 1, 0);

        function setHint(armed: boolean) {
          hintText.setText(
            armed
              ? theme.fg("warning", HINT_CONFIRM)
              : theme.fg("dim", HINT_IDLE),
          );
        }

        function disarm() {
          pendingDeletePath = null;
          setHint(false);
        }

        // container and selectList are mutable so build() can replace them
        // while the outer render/handleInput/invalidate closures always read
        // the latest values via the closed-over variables.
        let container!: Container;
        let selectList!: SelectList;

        function build() {
          container = new Container();
          container.addChild(
            new DynamicBorder((s: string) => theme.fg("borderAccent", s))
          );
          container.addChild(
            new Text(theme.fg("accent", theme.bold(" Sessions")), 1, 0)
          );

          selectList = new SelectList(
            items,
            Math.min(items.length, 12),
            listTheme,
          );
          selectList.onSelect = (item) => done(item.value);
          selectList.onCancel = () => done(null);
          // Navigating away from the armed item cancels the pending deletion.
          selectList.onSelectionChange = (item) => {
            if (pendingDeletePath !== null && item.value !== pendingDeletePath) {
              disarm();
              tui.requestRender();
            }
          };
          container.addChild(selectList);

          // hintText is declared outside build() and reused, so setText()
          // updates it in place without needing another rebuild.
          container.addChild(hintText);
          container.addChild(
            new DynamicBorder((s: string) => theme.fg("borderAccent", s))
          );
        }

        build();

        return {
          render:      (w) => container.render(w),
          invalidate:  ()  => container.invalidate(),
          handleInput: (data) => {
            if (matchesKey(data, Key.ctrl("d"))) {
              const selected = selectList.getSelectedItem();

              // Silently ignore when nothing is selected or the current
              // session is hovered – it can't be deleted while active.
              if (!selected || selected.value === currentFile) return;

              if (pendingDeletePath === selected.value) {
                // Second Ctrl+D on the same item → confirmed, delete it.
                disarm();
                items = items.filter((i) => i.value !== selected.value);
                unlink(selected.value).catch(() => {/* silent – file may already be gone */});

                if (items.length === 0) {
                  done(null);
                  return;
                }

                build();
              } else {
                // First Ctrl+D → arm deletion and update the hint.
                pendingDeletePath = selected.value;
                setHint(true);
              }

              tui.requestRender();
              return;
            }

            // Any other key disarms a pending deletion before forwarding.
            if (pendingDeletePath !== null) {
              disarm();
            }

            selectList.handleInput(data);
            tui.requestRender();
          },
        };
      });

      if (!choice) return;

      if (choice === currentFile) {
        ctx.ui.notify("Already on that session", "info");
        return;
      }

      await ctx.switchSession(choice);
    },
  });
}
