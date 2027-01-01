import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { syncAllSocialReviews } from '../api/_lib/reviewsController.js';

async function main() {
  console.log('[reviews-sync] Starting 8-hour Google & social media review sync.');
  console.log(
    `[reviews-sync] Google credentials: ${process.env.GOOGLE_PLACE_ID && process.env.GOOGLE_PLACES_API_KEY ? 'configured' : 'missing; Google import will be skipped'}`
  );
  const result = await syncAllSocialReviews({});
  for (const [source, status] of Object.entries(result.results)) {
    console.log(`[reviews-sync] ${source}: ${status.synced ? 'synced' : 'not synced'}; imported=${status.importedCount}; ${status.message}`);
  }
  console.log(`[reviews-sync] Total imported: ${result.totalImported}`);
  fs.mkdirSync(path.join(process.cwd(), 'docs'), { recursive: true });
  fs.writeFileSync(
    path.join(process.cwd(), 'docs', 'reviews-sync-report.json'),
    JSON.stringify({ checkedAt: new Date().toISOString(), ...result }, null, 2),
    'utf8'
  );
  if (!Object.values(result.results).some((source) => source.synced)) {
    throw new Error('No review source completed successfully; see the per-source status above.');
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    const message = err instanceof Error ? err.message : 'Unknown sync failure';
    console.error(`[reviews-sync] Failed: ${message}`);
    process.exit(1);
  });
