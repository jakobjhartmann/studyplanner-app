import { findClaude } from "@/lib/server/claude";
import { refuse } from "@/lib/server/guard";

export const dynamic = "force-dynamic";

/** Can this computer turn handbooks into study packs? */
export async function GET(request: Request) {
  return refuse(request) ?? Response.json({ claude: await findClaude() });
}
