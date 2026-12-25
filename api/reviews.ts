import {
  getAllReviews,
  createReviewRecord,
  updateReviewRecord,
  deleteReviewRecord,
  syncGooglePlaceReviews,
  syncAllSocialReviews,
} from "./_lib/reviewsController.js";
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
  setCorsHeaders(res);
  if (req.method === "OPTIONS") return res.status(200).end();

  const segments = getPathSegments(req, "/api/reviews");

  // POST /api/reviews/sync-social (Google + Facebook + transparent IG/LinkedIn status)
  if (segments[0] === "sync-social" && req.method === "POST") {
    if (!requireAuth(req, res, ["super_admin", "admin", "review_manager"]))
      return;
    try {
      const body = parseBody(req);
      const result = await syncAllSocialReviews({
        placeId: body?.placeId,
        googleApiKey: body?.googleApiKey,
        facebookPageId: body?.facebookPageId,
        facebookToken: body?.facebookToken,
        instagramAccountId: body?.instagramAccountId,
        instagramToken: body?.instagramToken,
      });
      return sendJson(res, 200, result);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: err?.message || "Failed to sync social reviews",
      });
    }
  }

  // POST /api/reviews/sync-google
  if (segments[0] === "sync-google" && req.method === "POST") {
    if (!requireAuth(req, res, ["super_admin", "admin", "review_manager"]))
      return;
    try {
      const body = parseBody(req);
      const result = await syncGooglePlaceReviews({
        placeId: body?.placeId,
        apiKey: body?.apiKey,
      });
      return sendJson(res, 200, result);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: err?.message || "Failed to sync Google Business Profile reviews",
      });
    }
  }

  // GET /api/reviews
  if (segments.length === 0 && req.method === "GET") {
    try {
      const reviews = await getAllReviews();
      return sendJson(res, 200, reviews);
    } catch (err: any) {
      return sendJson(res, 500, {
        error: "Failed to fetch reviews",
        details: err.message,
      });
    }
  }

  // POST /api/reviews
  if (segments.length === 0 && req.method === "POST") {
    if (!requireAuth(req, res, ["super_admin", "admin", "review_manager"]))
      return;
    try {
      const body = parseBody(req);
      const review = await createReviewRecord(body);
      return sendJson(res, 201, review);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: "Failed to create review",
        details: err.message,
      });
    }
  }

  // PATCH|PUT /api/reviews/:id
  if (
    segments.length === 1 &&
    (req.method === "PUT" || req.method === "PATCH")
  ) {
    if (!requireAuth(req, res, ["super_admin", "admin", "review_manager"]))
      return;
    try {
      const body = parseBody(req);
      const updated = await updateReviewRecord(segments[0], body);
      return sendJson(res, 200, updated);
    } catch (err: any) {
      return sendJson(res, 400, {
        error: "Failed to update review",
        details: err.message,
      });
    }
  }

  // DELETE /api/reviews/:id
  if (segments.length === 1 && req.method === "DELETE") {
    if (!requireAuth(req, res, ["super_admin", "admin", "review_manager"]))
      return;
    try {
      const result = await deleteReviewRecord(segments[0]);
      return sendJson(res, 200, result);
    } catch (err: any) {
      return sendJson(res, 500, {
        error: "Failed to delete review",
        details: err.message,
      });
    }
  }

  return sendJson(res, 405, { error: `Method ${req.method} Not Allowed` });
}

