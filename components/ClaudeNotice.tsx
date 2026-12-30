"use client";

import { useI18n } from "@/lib/i18n";
import type { Claude } from "@/lib/server/claude";
import { CLAUDE_CODE_URL } from "@/lib/site";

/** Why documents cannot be read on this computer yet, and what to do about it. */
export function ClaudeNotice({ claude }: { claude: Exclude<Claude, "ready"> }) {
  const { t } = useI18n();
  return (
    <p className="rounded-[3px] bg-shade p-4 text-[0.9375rem]" data-testid="claude-notice">
      {claude === "old" ? (
        t.programs.oldClaude
      ) : (
        <>
          {t.programs.needsClaude}{" "}
          <a className="link" href={CLAUDE_CODE_URL}>
            {t.programs.getClaude}
          </a>
        </>
      )}
    </p>
  );
}
