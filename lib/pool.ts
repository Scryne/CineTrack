/** İşleri en fazla `size` tanesi aynı anda koşacak biçimde yürütür; düşen iş diğerlerini durdurmaz. */
export async function pool<T, R>(items: T[], size: number, run: (item: T) => Promise<R>) {
    const results: (R | null)[] = new Array(items.length).fill(null)
    let next = 0
    let failed = 0
    await Promise.all(
        Array.from({ length: Math.min(size, items.length) }, async () => {
            while (next < items.length) {
                const i = next++
                try {
                    results[i] = await run(items[i])
                } catch {
                    failed++
                }
            }
        })
    )
    return { results, failed }
}
