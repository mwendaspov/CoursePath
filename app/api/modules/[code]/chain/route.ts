import { getSessionUser } from "@/lib/auth";
import { getPrerequisiteChain } from "@/lib/data";

/** A module's whole prerequisite chain, for the "Needs" list in the map's side panel. */
export async function GET(_req: Request, ctx: RouteContext<"/api/modules/[code]/chain">) {
  if (!(await getSessionUser())) return new Response(null, { status: 401 });
  const { code } = await ctx.params;
  if (!/^[A-Z]{3}\d{4}$/.test(code)) return Response.json([]);
  return Response.json(await getPrerequisiteChain(code));
}
