// Instagram posters, 1080×1080, in newsac.mn's post style.  node brand/ig/make.cjs
// photo: a file next to this script that Newsac has the right to use; without one the number is the picture.
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url')
const { chromium } = require('module').createRequire('C:/Users/User/Desktop/newsac-release/package.json')('playwright')
const POSTS = [
  { file: '1-kpop', big: '30', unit: '주년', lines: ['SBS 가요대전', '처음으로 이틀 동안 열린다'], tag: 'K-POP' },
  { file: '2-ent', big: '26–31', unit: '12월', lines: ['연말 시상식 언제 볼까', '방송 3사 일정 한눈에'], tag: '연예' },
  { file: '3-ent', big: '17.1', unit: '%', lines: ['‘사랑이 온다’ 반등', '주말극 1위 지켰다'], tag: '연예' },
  { file: '4-ent', big: '3000', unit: '만 명', lines: ['쇼박스, 한국영화 5편으로', '관객 3000만 넘겼다'], tag: '연예' },
  { file: '5-sports', big: '2', unit: '년 연속', lines: ['이강인', 'KFA 올해의 선수'], tag: '스포츠' },
  { file: '6-mongolia', big: '12.30', unit: '전석 무료', lines: ['마두금과 아리랑이 만난다', '서울에서 한·몽 콘서트'], tag: '몽골' },
]
const font = pathToFileURL(path.join(__dirname, '../../node_modules/pretendard/dist/public/variable/PretendardVariable.ttf'))
const html = (p) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@900&display=block"><style>
@font-face{font-family:P;src:url(${font});font-weight:45 920}
*{box-sizing:border-box;margin:0}body{position:relative;width:1080px;height:1080px;overflow:hidden;background:#0b0506;color:#fff;font:900 40px P}
.bg{position:absolute;inset:0;background:${p.photo ? `url(${pathToFileURL(path.join(__dirname, p.photo))}) center/cover` : 'radial-gradient(ellipse 75% 62% at 62% 38%,#d20f1b,#7d0610 46%,#1d0406 78%,#0b0506)'}}
.shade{position:absolute;inset:0;background:linear-gradient(0deg,#050203 12%,rgb(5 2 3/.86) 30%,transparent 58%)}
.corner{position:absolute;left:0;top:0;width:256px;height:222px;background:linear-gradient(100deg,#ff0718,#d90000);clip-path:polygon(0 0,100% 0,0 100%)}
.corner img{position:absolute;left:22px;top:18px;height:106px}
.tag{position:absolute;right:52px;top:50px;padding:12px 30px;border-radius:99px;background:#fff;color:#17161a;font-size:32px;font-weight:800}
.num{position:absolute;z-index:1;left:0;right:0;top:148px;height:510px;display:grid;justify-items:center;align-content:center;gap:4px;white-space:nowrap}
.num b{display:block;font:900 400px/1 Unbounded;letter-spacing:-.045em;margin-right:-.045em}
.num span{display:block;font-size:104px;line-height:1.1;font-weight:900;letter-spacing:-.03em}
.text{position:absolute;left:0;right:0;bottom:76px;text-align:center}
.text p{font-size:74px;line-height:1.2;letter-spacing:-.035em;white-space:nowrap;transform-origin:center}
.badge{position:relative;display:inline-block;margin-top:34px;padding:9px 34px;background:#e3101c;transform:skewX(-14deg);font:900 31px/1.25 Unbounded;letter-spacing:-.02em}
.badge i{display:block;transform:skewX(14deg);font-style:normal}
.badge::before{content:"";position:absolute;right:calc(100% + 5px);top:0;bottom:0;width:42px;background:repeating-linear-gradient(90deg,transparent 0 7px,#e3101c 7px 14px)}
</style><div class="bg"></div>${p.photo ? '' : `<div class="num"><b>${p.big}</b><span>${p.unit}</span></div>`}<div class="shade" ${p.photo ? '' : 'style="background:linear-gradient(0deg,#050203 14%,rgb(5 2 3/.8) 28%,transparent 44%)"'}></div>
<div class="corner"><img src="${pathToFileURL(path.join(__dirname, '../../assets/mark.png'))}"></div>
<div class="tag">${p.tag}</div><div class="text">${p.lines.map((l) => `<p>${l}</p>`).join('')}<div class="badge"><i>NEWSAC KOREA</i></div></div>`
;(async () => {
  const b = await chromium.launch(), out = path.join(__dirname, 'posters'); fs.mkdirSync(out, { recursive: true })
  await Promise.all(POSTS.map(async (p) => {
    const g = await b.newPage({ viewport: { width: 1080, height: 1080 } }), tmp = path.join(out, `.${p.file}.html`)
    fs.writeFileSync(tmp, html(p)); await g.goto(pathToFileURL(tmp).href, { waitUntil: 'networkidle' })
    const fonts = await g.evaluate(async () => {
      await document.fonts.ready
      const fit = (e, max) => { e.style.fontSize = `${Math.min(400, (400 * max) / e.offsetWidth)}px` }
      const n = document.querySelector('.num b'); if (n) fit(n, 940)
      // One shared scale, so both lines stay the same size
      const ps = [...document.querySelectorAll('.text p')], w = Math.max(...ps.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width }))
      ps.forEach((e) => { e.style.transform = `scaleX(${Math.min(1.12, 960 / w)})` })
      return document.fonts.check('900 40px Unbounded') && document.fonts.check('900 40px P')
    })
    await g.screenshot({ path: path.join(out, `${p.file}.jpg`), type: 'jpeg', quality: 95 }); fs.unlinkSync(tmp); console.log(p.file, 'fonts', fonts)
  })); await b.close()
})()
