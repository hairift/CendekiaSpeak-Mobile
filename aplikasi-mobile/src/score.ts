// Word-level edit distance with an alignment for actionable feedback.
function words(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/\bcan't\b/g, "cannot")
      .replace(/\bwon't\b/g, "will not")
      .replace(/n't\b/g, " not")
      .replace(/\bi'm\b/g, "i am")
      .replace(/'re\b/g, " are")
      .replace(/'ll\b/g, " will")
      .replace(/'ve\b/g, " have")
      .replace(/'/g, "")
      .match(/[a-z0-9]+/g) || []
  );
}
export function compare(expected: string, actual: string) {
  const a = words(expected),
    b = words(actual).slice(0, 150);
  const cost = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => i + j),
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      cost[i][j] =
        a[i - 1] === b[j - 1]
          ? cost[i - 1][j - 1]
          : 1 + Math.min(cost[i - 1][j - 1], cost[i - 1][j], cost[i][j - 1]);
  let i = a.length,
    j = b.length;
  const missed: string[] = [],
    extra: string[] = [];
  const percent = i ? Math.max(0, Math.round(100 * (1 - cost[i][j] / i))) : 0;
  while (i || j) {
    if (i && j && a[i - 1] === b[j - 1]) {
      i--;
      j--;
    } else if (i && j && cost[i][j] === cost[i - 1][j - 1] + 1) {
      missed.unshift(a[--i]);
      j--;
    } else if (j && cost[i][j] === cost[i][j - 1] + 1) extra.unshift(b[--j]);
    else missed.unshift(a[--i]);
  }
  return { percent, missed, extra };
}
