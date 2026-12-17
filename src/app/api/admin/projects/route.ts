import { mutate, readProjects } from "@/lib/projects/handlers";

export const GET = () => readProjects();
export const POST = (request: Request) => mutate(request);
