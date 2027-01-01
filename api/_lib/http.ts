const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/(www\.)?codesnstack\.com$/i,
  /^https:\/\/[a-z0-9-]+-taha0697s-projects\.vercel\.app$/i,
  /^http:\/\/(localhost|127\.0\.0\.1):(5173|4173|3000)$/i,
];

export function setCorsHeaders(res: any, methods = "GET, POST, PATCH, PUT, DELETE, OPTIONS", req?: any) {
  const origin = String(req?.headers?.origin || "").trim();
  const allowedOrigin =
    origin && ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))
      ? origin
      : "https://codesnstack.com";
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Cookie");
}

export function sendJson(res: any, status: number, data: any) {
  res.setHeader("Content-Type", "application/json");
  res.statusCode = status;
  res.end(JSON.stringify(data));
}

export function parseBody(req: any): any {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export function getPathSegments(req: any, basePrefix: string): string[] {
  const qPath = req.query?.path;
  if (Array.isArray(qPath)) {
    return qPath.flatMap((p) => String(p).split("/")).filter(Boolean);
  }
  if (typeof qPath === "string" && qPath.trim()) {
    return qPath.split("/").filter(Boolean);
  }
  const pathname = String(req.url || "").split("?")[0];
  if (pathname.startsWith(basePrefix)) {
    return pathname.slice(basePrefix.length).split("/").filter(Boolean);
  }
  return [];
}

