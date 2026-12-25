/** The phone's own share sheet, or the address on the clipboard. Returns what to tell the reader, if anything. */
export async function share(title: string) {
  const url = location.href
  if (navigator.share) {
    await navigator.share({ title, url }).catch(() => {})
    return ''
  }
  try {
    await navigator.clipboard.writeText(url)
    return '주소를 복사했습니다'
  } catch {
    return '주소창의 링크를 복사해 주세요'
  }
}
