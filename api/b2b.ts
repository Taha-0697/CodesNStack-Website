import {
  getAllB2bLogos,
  createB2bLogo,
  updateB2bLogo,
  deleteB2bLogo,
  getAllB2bCaseStudies,
  createB2bCaseStudy,
  updateB2bCaseStudy,
  deleteB2bCaseStudy,
  getB2bMarqueeSettings,
  updateB2bMarqueeSettings,
} from "./_lib/b2bCmsController.js";
import {
  SESSION_COOKIE_NAME,
  parseCookies,
  verifySessionToken,
} from "./_lib/authUtils.js";
import { prisma } from "./_lib/prisma.js";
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

const WRITE_ROLES = [
  "super_admin",
  "admin",
  "marketing_manager",
  "project_manager",
];

export default async function handler(req: any, res: any) {
  setCorsHeaders(res);
  if (req.method === "OPTIONS") return res.status(200).end();

  const segments = getPathSegments(req, "/api/b2b");
  const resource = segments[0] || "";
  const resourceId = segments[1] || "";

  // --- STORY SLIDES (DB-driven explainer reel) ---
  if (resource === "story-slides") {
    if (req.method === "GET") {
      try {
        const rows = await (prisma as any).storySlide.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
        });
        const formatted = rows.map((r: any) => {
          let steps = [];
          try {
            steps = JSON.parse(r.stepsJson || "[]");
          } catch {
            steps = [];
          }
          return {
            id: r.id,
            iconKey: r.iconKey || "globe",
            accent: r.accent,
            badge: { en: r.badgeEn, ar: r.badgeAr },
            title: { en: r.titleEn, ar: r.titleAr },
            summary: { en: r.summaryEn, ar: r.summaryAr },
            steps: Array.isArray(steps) ? steps : [],
            impact: { en: r.impactEn, ar: r.impactAr },
            displayOrder: r.displayOrder,
          };
        });
        return sendJson(res, 200, formatted);
      } catch (err: any) {
        return sendJson(res, 500, {
          error: "Failed to fetch story slides",
          details: err?.message || String(err),
        });
      }
    }
    if (req.method === "POST" || req.method === "PUT") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        const body = parseBody(req);
        const id = String(resourceId || body.id || "").trim();
        if (!id) return sendJson(res, 400, { error: "Slide id is required" });
        const data = {
          iconKey: String(body.iconKey || "globe"),
          accent: String(body.accent || "from-cyan-500/25 via-blue-500/15 to-indigo-500/25 border-cyan-400/35"),
          badgeEn: String(body.badge?.en ?? body.badgeEn ?? ""),
          badgeAr: String(body.badge?.ar ?? body.badgeAr ?? ""),
          titleEn: String(body.title?.en ?? body.titleEn ?? ""),
          titleAr: String(body.title?.ar ?? body.titleAr ?? ""),
          summaryEn: String(body.summary?.en ?? body.summaryEn ?? ""),
          summaryAr: String(body.summary?.ar ?? body.summaryAr ?? ""),
          stepsJson: typeof body.stepsJson === "string" ? body.stepsJson : JSON.stringify(body.steps || []),
          impactEn: String(body.impact?.en ?? body.impactEn ?? ""),
          impactAr: String(body.impact?.ar ?? body.impactAr ?? ""),
          displayOrder: Number(body.displayOrder) || 0,
          isActive: body.isActive !== false,
        };
        const saved = await (prisma as any).storySlide.upsert({
          where: { id },
          update: data,
          create: { id, ...data },
        });
        return sendJson(res, 200, saved);
      } catch (err: any) {
        return sendJson(res, 400, { error: err?.message || "Failed to save story slide" });
      }
    }
    if (resourceId && req.method === "DELETE") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        await (prisma as any).storySlide.delete({ where: { id: resourceId } });
        return sendJson(res, 200, { ok: true });
      } catch (err: any) {
        return sendJson(res, 400, { error: err?.message || "Failed to delete story slide" });
      }
    }
  }

  // --- BROCHURE FLYERS ---
  if (resource === "brochures") {
    if (req.method === "GET") {
      try {
        const brochureModel = (prisma as any).brochureFlyer;
        const rows = brochureModel?.findMany
          ? await brochureModel.findMany({
              where: { isActive: true },
              orderBy: { displayOrder: "asc" },
              take: 12,
            })
          : await prisma.$queryRaw<any[]>`
              SELECT "id", "iconKey", "accent", "badgeEn", "badgeAr",
                     "titleEn", "titleAr", "subtitleEn", "subtitleAr",
                     "pointsEnJson", "pointsArJson", "category", "displayOrder"
              FROM "BrochureFlyer"
              WHERE "isActive" = true
              ORDER BY "displayOrder" ASC
              LIMIT 12
            `;
        const formatted = rows.map((r: any) => {
          let pointsEn: string[] = [];
          let pointsAr: string[] = [];
          try {
            pointsEn = JSON.parse(r.pointsEnJson || "[]");
          } catch {
            pointsEn = [];
          }
          try {
            pointsAr = JSON.parse(r.pointsArJson || "[]");
          } catch {
            pointsAr = [];
          }
          return {
            id: r.id,
            iconKey: r.iconKey || "layers",
            accent: r.accent,
            badge: { en: r.badgeEn, ar: r.badgeAr },
            title: { en: r.titleEn, ar: r.titleAr },
            subtitle: { en: r.subtitleEn, ar: r.subtitleAr },
            points: {
              en: Array.isArray(pointsEn) ? pointsEn : [],
              ar: Array.isArray(pointsAr) ? pointsAr : [],
            },
            category: r.category || "consultation",
            displayOrder: r.displayOrder,
          };
        });
        return sendJson(res, 200, formatted);
      } catch (err: any) {
        return sendJson(res, 500, {
          error: "Failed to fetch brochure flyers",
          details: err?.message || String(err),
        });
      }
    }
    if (req.method === "POST" || req.method === "PUT") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        const body = parseBody(req);
        const id = String(resourceId || body.id || "").trim();
        if (!id) return sendJson(res, 400, { error: "Brochure id is required" });
        const data = {
          iconKey: String(body.iconKey || "layers"),
          accent: String(
            body.accent ||
              "from-blue-600/15 via-indigo-500/10 to-cyan-500/15 border-blue-400/30"
          ),
          badgeEn: String(body.badge?.en ?? body.badgeEn ?? ""),
          badgeAr: String(body.badge?.ar ?? body.badgeAr ?? ""),
          titleEn: String(body.title?.en ?? body.titleEn ?? ""),
          titleAr: String(body.title?.ar ?? body.titleAr ?? ""),
          subtitleEn: String(body.subtitle?.en ?? body.subtitleEn ?? ""),
          subtitleAr: String(body.subtitle?.ar ?? body.subtitleAr ?? ""),
          pointsEnJson:
            typeof body.pointsEnJson === "string"
              ? body.pointsEnJson
              : JSON.stringify(body.points?.en || []),
          pointsArJson:
            typeof body.pointsArJson === "string"
              ? body.pointsArJson
              : JSON.stringify(body.points?.ar || []),
          category: String(body.category || "consultation"),
          displayOrder: Number(body.displayOrder) || 0,
          isActive: body.isActive !== false,
        };
        const saved = await (prisma as any).brochureFlyer.upsert({
          where: { id },
          update: data,
          create: { id, ...data },
        });
        return sendJson(res, 200, saved);
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err?.message || "Failed to save brochure flyer",
        });
      }
    }
    if (resourceId && req.method === "DELETE") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        await (prisma as any).brochureFlyer.delete({ where: { id: resourceId } });
        return sendJson(res, 200, { ok: true });
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err?.message || "Failed to delete brochure flyer",
        });
      }
    }
  }

  // --- LOGOS ---
  if (resource === "logos") {
    if (!resourceId && req.method === "GET") {
      try {
        return sendJson(res, 200, await getAllB2bLogos());
      } catch (err: any) {
        return sendJson(res, 500, {
          error: "Failed to fetch B2B logos",
          details: err.message,
        });
      }
    }
    if (!resourceId && req.method === "POST") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(res, 201, await createB2bLogo(parseBody(req)));
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err.message || "Failed to create logo",
        });
      }
    }
    if (resourceId && (req.method === "PATCH" || req.method === "PUT")) {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(
          res,
          200,
          await updateB2bLogo(resourceId, parseBody(req)),
        );
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err.message || "Failed to update logo",
        });
      }
    }
    if (resourceId && req.method === "DELETE") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(res, 200, await deleteB2bLogo(resourceId));
      } catch (err: any) {
        return sendJson(res, 500, {
          error: err.message || "Failed to delete logo",
        });
      }
    }
  }

  // --- CASE STUDIES ---
  if (resource === "casestudies") {
    if (!resourceId && req.method === "GET") {
      try {
        return sendJson(res, 200, await getAllB2bCaseStudies());
      } catch (err: any) {
        return sendJson(res, 500, {
          error: "Failed to fetch case studies",
          details: err.message,
        });
      }
    }
    if (!resourceId && req.method === "POST") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(res, 201, await createB2bCaseStudy(parseBody(req)));
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err.message || "Failed to create case study",
        });
      }
    }
    if (resourceId && (req.method === "PATCH" || req.method === "PUT")) {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(
          res,
          200,
          await updateB2bCaseStudy(resourceId, parseBody(req)),
        );
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err.message || "Failed to update case study",
        });
      }
    }
    if (resourceId && req.method === "DELETE") {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(res, 200, await deleteB2bCaseStudy(resourceId));
      } catch (err: any) {
        return sendJson(res, 500, {
          error: err.message || "Failed to delete case study",
        });
      }
    }
  }

  // --- MARQUEE ---
  if (resource === "marquee") {
    if (req.method === "GET") {
      try {
        return sendJson(res, 200, await getB2bMarqueeSettings());
      } catch (err: any) {
        return sendJson(res, 500, {
          error: "Failed to fetch marquee settings",
          details: err.message,
        });
      }
    }
    if (
      req.method === "POST" ||
      req.method === "PATCH" ||
      req.method === "PUT"
    ) {
      if (!requireAuth(req, res, WRITE_ROLES)) return;
      try {
        return sendJson(res, 200, await updateB2bMarqueeSettings(parseBody(req)));
      } catch (err: any) {
        return sendJson(res, 400, {
          error: err.message || "Failed to update marquee settings",
        });
      }
    }
  }

  return sendJson(res, 404, { error: "B2B route not found" });
}

