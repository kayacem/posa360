const MAP: Record<string, string> = {
  ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u',
  Ç: 'c', Ğ: 'g', İ: 'i', I: 'i', Ö: 'o', Ş: 's', Ü: 'u',
}

export function foldTr(value: string): string {
  return value
    .split('')
    .map((ch) => MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function searchHaystack(...parts: Array<string | null | undefined>): string {
  return foldTr(parts.filter(Boolean).join(' '))
}

export function levenshtein(a: string, b: string): number {
  const s = foldTr(a)
  const t = foldTr(b)
  const m = s.length
  const n = t.length
  if (!m) return n
  if (!n) return m
  const dp = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array(n + 1).fill(0)
    row[0] = i
    return row
  })
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[m][n]
}

export function fuzzyMatch(query: string, target: string): boolean {
  const q = foldTr(query)
  const t = foldTr(target)
  if (!q) return true
  if (t.includes(q)) return true
  const tokens = t.split(/\s+/)
  return tokens.some((token) => token.startsWith(q) || (q.length > 3 && levenshtein(q, token) <= 1))
}
