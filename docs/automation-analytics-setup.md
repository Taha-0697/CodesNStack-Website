# Scheduled automation and analytics setup

Configure values in **GitHub → Settings → Secrets and variables → Actions**.
Never put credentials in the workflow, repository, frontend bundle, or report.
The workflows are not dispatched as part of this local code change.

## Scheduled content and reporting

- Social runs: UTC `04:08`, `12:08`, `20:08` (08:08, 16:08, 00:08 Muscat).
  The workflow stages generated images and a narrated 9:16 MP4 before
  publishing. Facebook photo/video publishing requires `FACEBOOK_PAGE_ID`,
  `FACEBOOK_PAGE_ACCESS_TOKEN`, and `META_APP_ID`; Instagram image/Reel
  publishing requires a professional account, `INSTAGRAM_BUSINESS_ACCOUNT_ID`,
  `INSTAGRAM_ACCESS_TOKEN`, and the Meta content-publishing permissions.
  LinkedIn publishing requires `LINKEDIN_PUBLISH_ACCESS_TOKEN`,
  `LINKEDIN_ORG_URN`, organization admin access, and `w_organization_social`.
  The workflow attempts each platform independently and records a distinct
  post and video status; missing credentials are reported rather than treated
  as success. Generated assets are pushed before publishing so Meta can read
  the public GitHub media URLs.
- Email reports: configure `SMTP_PASS` and the existing SMTP/report recipient
  secrets. A missing password or provider rejection now fails the send step;
  it does not claim delivery.
- WhatsApp: configure existing `WHATSAPP_ACCESS_TOKEN` (or
  `META_SYSTEM_USER_TOKEN`), `WHATSAPP_PHONE_NUMBER_ID`, and
  `WHATSAPP_ADMIN_NUMBER` secrets. Normalize the destination to international
  digits; the Cloud API request sends digits without a leading `+`.
  Separately configure the Actions variables
  `WHATSAPP_REPORT_TEMPLATE_NAME` and
  `WHATSAPP_REPORT_TEMPLATE_LANGUAGE` (for example `en`), and set
  `WHATSAPP_ADMIN_OPTED_IN=true` only after confirming the recipient explicitly
  opted in. The approved template must be available to the sending number and
  have one body text parameter for the short report summary. No free-form
  business-initiated message is used as a fallback. Meta rejection, missing
  template, or missing opt-in configuration is reported as not sent; API
  acceptance is not a delivery receipt.
- Review sync: add `GOOGLE_PLACE_ID` and `GOOGLE_PLACES_API_KEY` as GitHub
  secrets to enable Google Places import. The workflow logs each source,
  emails a per-run report, and exits unsuccessfully if no source synced.
  Missing Google values are not inferred or fabricated.

## Google Search Console

For the API-backed dashboard and scheduled report:

1. Enable the Google Search Console API in the Google Cloud project.
2. Create a service account with the read-only
   `https://www.googleapis.com/auth/webmasters.readonly` scope.
3. Add the service-account email as a user with read access to the Search
   Console property. Use a matching domain property such as
   `sc-domain:codesnstack.com`, or the exact URL-prefix property.
4. Set the Actions variable `GOOGLE_SEARCH_CONSOLE_SITE_URL` and secret
   `GOOGLE_SEARCH_CONSOLE_SERVICE_ACCOUNT_JSON` (the complete service-account
   JSON). Keep the JSON secret server-side; never print or attach it.

The dashboard covers the latest complete 28-day range available, with global
and Oman (`OMN`) clicks, impressions, CTR, average position, daily trend, and
query/page rows.
Search Console data can be delayed. No ranking or indexing guarantee is made.
The sitemap health check does not rewrite `<lastmod>`; update those dates only
when the represented page content actually changes. IndexNow is separate from
Google Search Console and does not submit URLs to Google.

The SEO workflow generates at most one public article per run, using an unused
Search Console query with at least 25 observed impressions. It skips publishing
when Search Console is not configured or no eligible query exists. The free AI
router receives only the selected query and the site's known service list; the
article validator rejects incomplete output and the publisher updates static
HTML, JSON-LD, the blog index, and the sitemap together. The workflow commits
those generated public files after a successful production build. Configure a
Vercel Deploy Hook as the `VERCEL_DEPLOY_HOOK_URL` Actions secret if the
repository push does not already trigger a production deployment.

## Organic social insights and optional sources

The admin analytics endpoint is authenticated and read-only; provider tokens
stay in server environment variables:

- Facebook: `FACEBOOK_PAGE_ID` and `FACEBOOK_PAGE_ACCESS_TOKEN` (or the
  existing `META_SYSTEM_USER_TOKEN`), with current Meta app review/access and
  `pages_read_engagement`, `read_insights` scopes.
- Instagram: `INSTAGRAM_BUSINESS_ACCOUNT_ID` and `INSTAGRAM_ACCESS_TOKEN`
  (or a suitable existing Meta token), with Instagram professional-account
  access and `instagram_basic`, `instagram_manage_insights` scopes.
- LinkedIn analytics remain read-only and use a separate token. Configure
  `LINKEDIN_ANALYTICS_ACCESS_TOKEN`, `LINKEDIN_ORG_URN`,
  `LINKEDIN_ANALYTICS_TOKEN_VALID=true`, and `LINKEDIN_API_VERSION`. Grant
  `r_organization_social` and organization access. The endpoint makes no
  LinkedIn analytics request until all are explicitly configured.
- GitHub Actions health: public repository run status is fetched without a
  credential. For private repositories or rate limits, configure a
  server-side `GITHUB_ACTIONS_TOKEN` with read-only Actions access. The
  dashboard returns run metadata only; the token is never sent to the browser.
- Published blog URLs appear in the Search Console page-performance table once
  Google has collected data for them; impressions and clicks are provider
  observations, not estimates.
- Google Business Profile performance is explicitly unavailable in this
  dashboard until the Business Profile Performance API is enabled and
  `GOOGLE_GBP_ACCESS_TOKEN` (a current OAuth token with `business.manage`
  access) plus `GOOGLE_GBP_LOCATION_ID` are configured server-side. The token
  must be rotated before it expires; an expired token yields an error state.

Provider permissions and endpoint availability can differ by account and API
version. An API error is shown as an error state rather than a fabricated
metric. No paid ad APIs are called by this analytics endpoint.

## Cadences

- Social posts and video: every 8 hours at UTC 04:08, 12:08, 20:08.
- Reviews: every 8 hours at UTC 04:15, 12:15, 20:15.
- SEO and sitemap health: every 8 hours at UTC 06:00, 14:00, 22:00.
- Playwright E2E: every 8 hours at UTC 04:00, 12:00, 20:00; separate from
  SEO to avoid duplicate test runs.
- Google Business Profile posts: every 8 hours at UTC 00:30, 08:30, 16:30.
- Story slides: every 8 hours at UTC 04:00, 12:00, 20:00.
- Brochures: every 8 hours at UTC 02:00, 10:00, 18:00.
- Standalone local story-video artifact: every 8 hours; see
  [story-video-generation.md](story-video-generation.md). The social workflow
  separately renders its public MP4 before attempting platform publishing.
