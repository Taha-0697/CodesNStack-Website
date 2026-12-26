export function postsAreDistinct(posts, recentPosts = []) {
  const words = (post) => new Set(
    String(post).toLowerCase().match(/[a-z0-9]{4,}/g) || []
  );
  const postWords = posts.map(words);
  const recentWordSets = recentPosts.map(words);
  for (let leftIndex = 0; leftIndex < posts.length; leftIndex += 1) {
    const left = postWords[leftIndex];
    const comparisonSets = [
      ...postWords.slice(leftIndex + 1),
      ...recentWordSets,
    ];
    for (const right of comparisonSets) {
      const intersection = [...left].filter((word) => right.has(word)).length;
      const union = new Set([...left, ...right]).size;
      if (!union || intersection / union > 0.65) return false;
    }
  }
  return true;
}
