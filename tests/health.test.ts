import { expect, test } from "vitest";
import { GET } from "@/app/api/health/route";

test("health returns only the public status", async () => {
  const response = GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
