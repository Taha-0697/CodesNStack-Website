export async function attemptSocialPublish({ platform, postNumber, publish, log = console.warn }) {
  try {
    const result = await publish();
    if (!result || typeof result.status !== 'string') {
      throw new Error('Publisher returned no status');
    }
    if (result.status === 'failed') {
      log(`[social-daily] ${platform} post ${postNumber} publish failed; draft is retained for manual posting: ${result.reason || 'Unknown publishing error'}`);
    }
    return result;
  } catch (error) {
    const reason = error?.message || 'Unknown publishing error';
    log(`[social-daily] ${platform} post ${postNumber} publish failed; draft is retained for manual posting: ${reason}`);
    return { status: 'failed', reason };
  }
}
