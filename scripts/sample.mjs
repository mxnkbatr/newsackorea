// Fills .data with invented, clearly marked sample stories so the design can be judged locally.
// Never touches a database and refuses to replace stories you wrote yourself.
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const FILE = '.data/articles.json'
if (existsSync(FILE) && JSON.parse(readFileSync(FILE, 'utf8')).some((a) => !a.title.startsWith('[샘플]'))) {
  console.error('.data already has your own stories; not replacing them.')
  process.exit(1)
}
mkdirSync('.data/uploads', { recursive: true })

const T = [
  ['kpop', '신인 밴드 푸른골목, 첫 단독 공연 1분 만에 전석 매진', '소극장에서 시작한 4인조가 데뷔 8개월 만에 2천 석 공연장에 선다.'],
  ['entertainment', '드라마 ‘새벽 세 시의 편의점’ 시즌2 제작 확정', '주연 배우 전원이 다시 합류해 내년 봄 촬영을 시작한다.'],
  ['hiphop', '래퍼 밤골목, 두 번째 정규 앨범 전곡 직접 프로듀싱', '열두 곡 모두 작업실에서 혼자 완성했다.'],
  ['entertainment', '예능 ‘무인도 식당’ 새 멤버 공개, 첫 방송은 1월', '여섯 명의 출연자가 섬에서 구한 재료로만 식당을 연다.'],
  ['mongolia', '울란바토르 래퍼 하늘매, 서울에서 첫 무대', '한국어 가사로 쓴 신곡을 처음 공개한다.'],
  ['sports', '한강농구단, 연장 두 번 끝에 역전승… 시즌 9연승', '종료 2초 전 던진 3점 슛이 승부를 갈랐다.'],
  ['kpop', '걸그룹 별자리표, 새 앨범 콘셉트 사진 공개', ''],
  ['style', '성수동 빈티지 가게 다섯 곳, 겨울 코트 고르는 법', ''],
  ['entertainment', '배우 한여름, 10년 만에 라디오 진행 맡는다', ''],
  ['hiphop', '지하 공연장 ‘아래층’, 신인 래퍼 무대 매주 연다', '참가비 없이 누구나 신청할 수 있다.'],
  ['mongolia', '초원에서 찍은 뮤직비디오, 촬영 뒷이야기', ''],
  ['sports', '여자배구 신인 세터, 데뷔전에서 세트 42개 성공', ''],
  ['kpop', '푸른골목 “관객이 불러 준 노래가 다음 앨범이 됐다”', ''],
  ['style', '운동화 수선공이 말하는 오래 신는 법', ''],
  ['style', '무대 의상 디자이너의 작업실', ''],
  ['hiphop', '비트메이커 셋이 하룻밤에 만든 노래', ''],
  ['mongolia', '서울의 몽골 식당, 셰프가 말하는 양고기 이야기', ''],
  ['sports', '빙상 유망주 셋, 국제 대회 결선에 나란히 진출', ''],
]
const INK = ['#6f6a6b', '#d8d2d2', '#4a4546', '#b3abac', '#8d8687', '#2f2b2c']
const photo = async (i) => {
  const a = INK[i % 6], b = INK[(i * 2 + 1) % 6], x = 250 + ((i * 317) % 1000)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="#05070c"/></linearGradient><filter id="n"><feTurbulence baseFrequency=".8" numOctaves="2"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .14 0"/></filter></defs><rect width="1500" height="1000" fill="url(#g)"/><path d="M${x} -50 L${x - 420} 1050 L${x + 420} 1050Z" fill="#fff" opacity=".16"/><circle cx="${x}" cy="640" r="${190 + (i % 4) * 45}" fill="${b}"/><rect y="830" width="1500" height="170" fill="#05070c" opacity=".7"/><rect width="1500" height="1000" filter="url(#n)"/></svg>`
  await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toFile(`.data/uploads/sample-${i}.jpeg`)
}
await Promise.all(T.map((_, i) => photo(i)))

const body = `이 글은 화면을 확인하기 위한 샘플입니다. 등장하는 이름과 사건은 모두 지어낸 것입니다.

기사 본문은 한 문단에 두세 문장 정도가 읽기 좋습니다. 휴대전화에서도 줄이 너무 길거나 짧지 않은지, 문단 사이 간격이 답답하지 않은지 이 문단으로 살펴볼 수 있습니다.

## 소제목은 이렇게 보입니다

긴 기사는 소제목으로 나누면 독자가 원하는 부분을 빨리 찾습니다. 소제목 아래에는 보통 두 문단에서 네 문단이 들어갑니다.

> 인용문은 본문과 구분되는 상자 안에 들어갑니다.

![본문 사진에는 설명과 출처를 적습니다](/local-media/sample-5.jpeg)

마지막 문단입니다. 관리자 화면에서 이 글을 고치거나 지울 수 있습니다.`

const now = Date.now()
const rows = T.map(([category, title, summary], i) => {
  const at = new Date(now - (i * 97 + 6) * 60_000).toISOString()
  return { id: 1001 + i, title: `[샘플] ${title}`, summary, body, category, cover_url: `/local-media/sample-${i}.jpeg`, cover_caption: '샘플 이미지', author: '홍길동 기자', status: 'published', published_at: at, front_rank: i < 3 ? i + 1 : null, created_at: at, updated_at: at }
})
writeFileSync(FILE, JSON.stringify(rows, null, 2))
console.log(`${rows.length} sample stories written`)
