import { mutate } from "@/lib/projects/handlers";

export const PATCH = (request: Request) => mutate(request, "reorder");
