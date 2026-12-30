/**
 * The app runs on the student's own computer and its server may start Claude Code. Only the app itself may
 * ask for that, not another website that is open in the same browser.
 */
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export function refuse(request: Request): Response | null {
  const host = request.headers.get("host") ?? "";
  const origin = request.headers.get("origin");
  const sameOrigin = !origin || origin === `http://${host}`;
  // The extra header cannot be sent across origins without permission.
  if (LOCAL.test(host) && sameOrigin && request.headers.get("x-studyplanner") === "1") return null;
  return Response.json({ error: "local" }, { status: 403 });
}
