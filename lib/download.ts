export function download(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    // Bazı tarayıcılar indirmeyi tıklamadan sonra başlatır; adres hemen silinirse dosya boş iner.
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
