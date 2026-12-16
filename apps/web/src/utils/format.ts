export function padTwo(n: number): string {
  return String(Math.max(0, Math.floor(n || 0))).padStart(2, '0')
}

export function formatDate(raw?: string | null): string {
  return raw ? raw.slice(0, 10) : ''
}
