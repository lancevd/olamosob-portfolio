export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow",
};

export function isAdmin(email?: string | null) {
  return process.env.ENABLE_AUTH === "true" && !!email &&
    email === process.env.ADMIN_EMAIL?.toLowerCase();
}

export function denied(status = 401) {
  return Response.json({ error: "Access denied" }, { status, headers: privateHeaders });
}
