import 'dotenv/config';
import { syncAllSocialReviews } from '../api/_lib/reviewsController.js';

async function main() {
  console.log('[reviews-sync] Starting 6-hour Google & social media review sync...');
  const result = await syncAllSocialReviews({});
  console.log('[reviews-sync] Result:', JSON.stringify(result, null, 2));
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.warn('[reviews-sync] Completed with warning:', err?.message || err);
    process.exit(0);
  });
