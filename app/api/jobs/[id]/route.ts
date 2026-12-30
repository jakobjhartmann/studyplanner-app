import { refuse } from "@/lib/server/guard";
import { cancelJob, jobStatus } from "@/lib/server/jobs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  const status = jobStatus((await params).id);
  return refuse(request) ?? (status ? Response.json(status) : Response.json({ error: "unknown" }, { status: 404 }));
}

export async function DELETE(request: Request, { params }: Context) {
  const refused = refuse(request);
  if (refused) return refused;
  cancelJob((await params).id);
  return new Response(null, { status: 204 });
}
