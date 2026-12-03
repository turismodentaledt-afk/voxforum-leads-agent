// Përpunon një listë me kufi paralelizmi (p.sh. 3 njëkohësisht) — jo krejt
// sekuencial (shumë i ngadaltë, shkaktoi FUNCTION_INVOCATION_TIMEOUT/504),
// jo krejt paralel pa kufi (agresiv, jo "i ëmbël" ndaj website-ve të huaja).
// Rezultati ruan RENDIN origjinal të input-it.
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let nextIndex = 0

  async function worker() {
    while (nextIndex < items.length) {
      const current = nextIndex++
      results[current] = await fn(items[current], current)
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker())
  await Promise.all(workers)
  return results
}
