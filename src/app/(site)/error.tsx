'use client'

export default function SiteError({ reset }: { reset: () => void }) {
  return (
    <div className="wrap empty">
      <h1>기사를 불러오지 못했습니다</h1>
      <p>잠시 후 다시 시도해 주세요.</p>
      <button type="button" onClick={reset}>다시 시도</button>
    </div>
  )
}
