import {
  getAllProjects,
  createProjectRecord,
  updateProjectRecord,
  deleteProjectRecord,
} from "./_lib/projectsController.js";
import { captureWebsiteScreenshots } from "./_lib/screenshotController.js";
import { getFromNeonStorage } from "./_lib/storage.js";
import {
  SESSION_COOKIE_NAME,
  parseCookies,
  verifySessionToken,
} from "./_lib/authUtils.js";
import { getPathSegments, parseBody, sendJson, setCorsHeaders } from "./_lib/http.js";

function requireAuth(req: any, res: any, allowedRoles?: string[]) {
  const cookies = parseCookies(req.headers?.cookie);
  const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (!session) {
    sendJson(res, 401, { error: "Authentication required." });
    return null;
  }
  if (allowedRoles?.length) {
    const roles = Array.isArray(session.roles) ? session.roles : [];
    if (
      !roles.includes("super_admin") &&
      !allowedRoles.some((r) => roles.includes(r))
    ) {
      sendJson(res, 403, { error: "Forbidden: insufficient permissions." });
      return null;
    }
  }
  return session;
}

export default async function handler(req: any, res: any) {
  setCorsHeaders(res, "GET, POST, PATCH, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") return res.status(200).end();

  const segments = getPathSegments(req, "/api/projects");

  // GET /api/projects/asset?key=... (public proxy for private Neon S3 bucket)
  if (segments[0] === "asset" && req.method === "GET") {
    const key = typeof req.query?.key === "string" ? req.query.key : "";
    if (!key) {
      return sendJson(res, 400, { error: "Missing asset key." });
    }
    try {
      const obj = await getFromNeonStorage(key);
      if (!obj) {
        return sendJson(res, 404, { error: "Asset not found." });
      }
      res.setHeader("Content-Type", obj.contentType);
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.statusCode = 200;
      return res.end(obj.buffer);
    } catch {
      return sendJson(res, 404, { error: "Asset not found." });
    }
  }

  // POST /api/projects/capture-screenshot
  if (segments[0] === "capture-screenshot" && req.method === "POST") {
    if (!requireAuth(req, res, ["super_admin", "admin", "project_manager", "marketing_manager"]))
      return;
    try {
      const body = parseBody(req);
      if (!body?.url || typeof body.url !== "string") {
        return sendJson(res, 400, { error: "Missing or invalid url." });
      }
      const result = await captureWebsiteScreenshots(body.url);
      return sendJson(res, 200, result);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: err?.message || "Failed to capture screenshots.",
      });
    }
  }

  // GET /api/projects
  if (segments.length === 0 && req.method === "GET") {
    try {
      const projects = await getAllProjects();
      return sendJson(res, 200, projects);
    } catch (err: any) {
      return sendJson(res, 500, {
        error: "Database query failed",
        details: err.message,
      });
    }
  }

  // POST /api/projects
  if (segments.length === 0 && req.method === "POST") {
    if (!requireAuth(req, res, ["super_admin", "admin", "project_manager"]))
      return;
    try {
      const body = parseBody(req);
      const project = await createProjectRecord(body);
      return sendJson(res, 201, project);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: "Failed to create project",
        details: err.message,
      });
    }
  }

  // PATCH|PUT /api/projects/:id
  if (segments.length === 1 && (req.method === "PATCH" || req.method === "PUT")) {
    if (!requireAuth(req, res, ["super_admin", "admin", "project_manager"]))
      return;
    try {
      const updated = await updateProjectRecord(segments[0], parseBody(req));
      return sendJson(res, 200, updated);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: "Failed to update project",
        details: err.message,
      });
    }
  }

  // DELETE /api/projects/:id
  if (segments.length === 1 && req.method === "DELETE") {
    if (!requireAuth(req, res, ["super_admin", "admin", "project_manager"]))
      return;
    try {
      const result = await deleteProjectRecord(segments[0]);
      return sendJson(res, 200, result);
    } catch (err: any) {
      return sendJson(res, 500, {
        error: "Failed to delete project",
        details: err.message,
      });
    }
  }

  res.setHeader("Allow", ["GET", "POST", "DELETE"]);
  return sendJson(res, 405, { error: `Method ${req.method} Not Allowed` });
}

