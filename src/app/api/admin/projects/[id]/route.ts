import { mutate, readProjects } from "@/lib/projects/handlers";

type Context = RouteContext<"/api/admin/projects/[id]">;
export const GET = async (_: Request, { params }: Context) => readProjects((await params).id);
export const PATCH = async (request: Request, { params }: Context) => mutate(request, (await params).id);
export const DELETE = PATCH;
