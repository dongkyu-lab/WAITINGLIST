# -*- coding: utf-8 -*-
"""예향 모션 메인(index.html) 생성기.
먼저 build.py로 전체 페이지를 만든 뒤 실행합니다:
  python3 _tools/build.py . && python3 _tools/build_motion.py .
머리말·꼬리말은 build.py가 만든 index.html에서 그대로 가져옵니다."""
import re, sys, os

OUT = sys.argv[1]
TEL = '061-262-9595'
NAVER_BOOK = 'https://m.booking.naver.com/booking/6/bizes/640982'
src = open(os.path.join(OUT, 'index.html'), encoding='utf-8').read()

head = src[:src.index('</head>')]
head = head.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script>document.documentElement.classList.add(\'js\')</script>', 1)
head = head.replace('<link rel="stylesheet" href="styles.css">',
                    '<link rel="stylesheet" href="styles.css">\n<link rel="stylesheet" href="motion.css">')
head = head.replace('<link rel="preload" href="assets/fonts/yehyang-brush.woff2"',
                    '<link rel="preload" href="assets/video/poster.webp" as="image">\n<link rel="preload" href="assets/fonts/yehyang-brush.woff2"')
header = src[src.index('<body>') + len('<body>'):src.index('<main id="main">')]
footer = src[src.index('<footer class="site-footer">'):src.index('<script src="script.js"></script>')]

ARROW = '<span class="m-circle" aria-hidden="true">→</span>'

STORY = [
    ('01', 'hoe-flower', '꽃 모양으로 담아낸 활어회와 유부초밥', '숙성 보리굴비와<br>제철 회',
     '숙성 보리굴비 정식, 제철 회와 회정식. 목포의 바다를 담은 한 상을 품격 있게 구성했습니다.'),
    ('02', 'abalone-new', '구운 전복 요리', '낙지탕탕이와<br>남도의 향토 음식',
     '낙지탕탕이, 연포탕, 홍어삼합 등 남도의 향토 음식을 정성껏 차려냅니다.'),
    ('03', 'course-special', '여럿이 함께 나누는 예향의 한상차림', '집밥의 정성,<br>전통 한식의 품격',
     '풍부한 찬을 채운 정갈한 한식 상차림. 접대, 가족 모임, 상견례 등 품격 있는 자리를 정성을 다해 모시겠습니다.'),
]

SCENES = [
    ('course-nakgul', '정식', '목포식 굴비정식부터 낙굴 정식까지',
     '점심특선 목포식 굴비정식(20,000원, 굴비 小), 만족도 1위 명품굴비정식(30,000원, 굴비 大), 판매 1위 낙굴 정식(40,000원, 낙지탕탕이 / 낙지호롱 택1).',
     ['점심특선', '만족도 1위 명품굴비정식', '판매 1위 낙굴 정식'], 'menu.html#courses'),
    ('hongsam-samhap', '홍삼 정식', '홍어삼합과 낙지, 활어회·초밥·굴비',
     '홍어삼합과 낙지, 활어회·초밥·굴비(大)에 스끼와 간장게장까지 한 번에 즐기는 구성입니다. 50,000원.',
     ['50,000원', '홍어삼합', '굴비 (大)'], 'menu.html#hongsam'),
    ('course-special', '예향정식', '활어회 중심의 회 한정식',
     '활어회, 해산물 모둠, 초밥, 낙지, 홍어삼합, 수제 떡갈비, 모둠전, 굴비 1마리, 생선구이와 식사까지. 3인~4인 상 160,000원, 기본 구성에 전복구이가 추가되는 4인~5인 상 200,000원.',
     ['3인~4인 160,000원', '4인~5인 200,000원', '4인~5인 전복구이 추가'], 'menu.html#set-courses'),
    ('dosirak', '프리미엄 도시락', '목포의 별미를 한 번에',
     '고소한 보리굴비, 쫄깃한 낙지호롱, 육즙 가득 수제 떡갈비까지 담은 목포 프리미엄 한정식 도시락. 20,000원.',
     ['20,000원', '신규', '포장'], 'menu.html#dosirak'),
]

SPACES = [
    ('store-front', '예향 외관', '평화광장 1분 거리', '전남 목포시 평화로 40. 네이버 지도에서 ‘목포 예향’을 검색하세요.', 'visit.html'),
    ('store-setting', '단체석', '최대 90명까지', '단체 이용 가능, 최소 2명부터 최대 90명까지.', 'space.html'),
    ('store-room', '룸', '최소 2명 ~ 최대 90명', '상견례와 접대를 위한 룸을 갖추고 있습니다.', 'space.html'),
    ('hoe-flower-wide', '상견례', '두 가족의 첫 만남', '품격 있는 자리를 정성을 다해 모시겠습니다.', 'gathering.html#meeting'),
    ('scallop-samhap', '접대 · 회식', '품격 있는 자리', '홍어삼합과 활어회로 목포의 맛을 소개하세요.', 'gathering.html#business'),
]

FAQ = [
    ('단체 모임도 예약할 수 있나요?', f'네. 단체 이용이 가능하며, 룸과 단체석 모두 최소 2명부터 최대 90명까지 이용하실 수 있습니다. 예상 인원과 날짜를 전화({TEL})로 알려주시면 상담해 드립니다.'),
    ('주차는 어디에 하나요?', '매장 1분 거리의 목포 평화광장 무료 공영 주차장을 이용하시면 됩니다.'),
    ('영업시간과 브레이크타임은 어떻게 되나요?', '매일 11:00에 영업을 시작하며 21:00까지 운영합니다. 브레이크타임은 14:30 – 17:00, 라스트오더는 20:00입니다. 명절 당일 휴무는 예향 소식에서 안내합니다.'),
    ('아이와 함께 방문해도 되나요?', '유아의자가 있고, 출입구와 좌석 모두 휠체어 이용이 가능합니다. 반려동물은 동반하실 수 없습니다.'),
]

story_imgs = ''.join(
    f'<div class="m-story-image"><img src="assets/{img}.webp" alt="{alt}"{" loading=\"lazy\"" if i else ""}></div>'
    for i, (_, img, alt, _, _) in enumerate(STORY))
story_copy = ''.join(
    f'<article class="m-story-copy{" active" if i == 0 else ""}"><span class="m-story-index">{n}</span><h3>{h}</h3><p>{p}</p></article>'
    for i, (n, _, _, h, p) in enumerate(STORY))
story_dots = ''.join(
    f'<button type="button" aria-label="{i + 1}번째 이야기" aria-pressed="{"true" if i == 0 else "false"}"><span></span></button>'
    for i in range(len(STORY)))

scene_imgs = ''.join(
    f'<div class="m-scene-image"><img src="assets/{img}.webp" alt=""{" loading=\"lazy\"" if i else ""}></div>'
    for i, (img, *_r) in enumerate(SCENES))
scene_cards = ''.join(f'''<article class="m-card{" active" if i == 0 else ""}">
<button type="button" class="m-card-toggle" aria-expanded="{"true" if i == 0 else "false"}"><span class="m-card-num">0{i + 1}</span>{t}<span class="m-card-plus" aria-hidden="true">+</span></button>
<div class="m-card-detail"><div><p><b>{h}</b><br>{d}</p><span class="m-card-tags">{" · ".join(tags)}</span><a href="{href}">메뉴 자세히 보기 →</a></div></div>
</article>''' for i, (img, t, h, d, tags, href) in enumerate(SCENES))

space_cards = ''.join(f'''<a class="m-space-card" href="{href}">
<figure><img src="assets/{img}.webp" alt="{t}" loading="lazy"><figcaption><small>{t}</small><strong>{h}</strong></figcaption></figure>
<div class="m-space-caption"><h3>{t}</h3><span aria-hidden="true">→</span></div><p>{p}</p>
</a>''' for img, t, h, p, href in SPACES)

faq = ''.join(f'<details><summary>{q}<span class="m-expand" aria-hidden="true"></span></summary><p>{a}</p></details>' for q, a in FAQ)

main = f'''<main id="main">
<section class="m-hero" id="top-hero" aria-labelledby="m-hero-title">
<div class="m-hero-media">
<video class="m-hero-video" autoplay muted loop playsinline preload="metadata" poster="assets/video/poster.webp" aria-hidden="true">
<source src="assets/video/hero-mobile.mp4" type="video/mp4" media="(max-width: 800px)">
<source src="assets/video/hero.mp4" type="video/mp4">
</video>
<div class="m-hero-shade"></div>
</div>
<div class="wrap m-hero-content">
<p class="eyebrow light"><span class="line"></span>MOKPO · NAMDO DINING<span class="m-hide-sm"> · SINCE 1969</span></p>
<h1 id="m-hero-title"><span class="m-line"><span>한 상에 담아낸</span></span><span class="m-line"><span><em>목포의 깊은 맛</em></span></span></h1>
<p class="m-hero-lead">남도의 맛과 멋, 목포의 바다를 담은 한 상. 평화광장에서 특별한 식사 한 끼를 만나보세요.</p>
<div class="m-hero-actions">
<a class="button primary" href="tel:{TEL}">전화로 예약하기</a>
<a class="text-link light-link" href="#m-essence">예향 알아보기 <span aria-hidden="true">↓</span></a>
</div>
</div>
<div class="wrap m-hero-bottom">
<span class="m-scroll-cue">SCROLL TO EXPLORE <span aria-hidden="true">↓</span></span>
<button type="button" class="m-motion-toggle" aria-label="영상 일시정지" aria-pressed="false"><span class="m-icon-pause" aria-hidden="true"></span></button>
<span class="m-hero-address">전남 목포시 평화로 40</span>
</div>
</section>

<section class="m-essence section-pad" id="m-essence">
<div class="wrap">
<p class="eyebrow reveal"><span class="line"></span>OUR ESSENCE</p>
<h2 class="reveal">남도 한정식의 변하지 않는 공식</h2>
<p class="m-formula reveal"><span>집밥의 정성</span><i aria-hidden="true">+</i><span>전통 한식의 품격</span></p>
<p class="m-essence-lead reveal">전라남도와 목포시가 인증한 남도음식명가와 으뜸맛집,<br>국내 1호 보리굴비 명장이 지킨 조리 철학을 한 상에 담았습니다.</p>
</div>
</section>

<section class="m-story-stage" aria-label="예향의 한 상 이야기">
<div class="m-story-sticky">
<div class="m-story-visual">{story_imgs}</div>
<div class="m-story-narrative">
{story_copy}
<div class="m-story-dots">{story_dots}</div>
</div>
</div>
</section>

<section class="m-signature-intro">
<div class="wrap">
<p class="eyebrow reveal"><span class="line"></span>SIGNATURE MENU</p>
<h2 class="reveal"><span>점심특선부터 코스 정식까지,</span><span>예향의 <em>대표 한 상</em></span></h2>
</div>
</section>

<section class="m-scene-stage" aria-label="대표 메뉴">
<div class="m-scene-sticky">
<div class="m-scene-visual">{scene_imgs}</div>
<div class="m-scene-dim"></div>
<p class="m-scene-statement">점심특선부터 회 한정식까지,<br>접대 · 가족 모임 · 상견례에<br>맞는 한 상을 준비합니다.</p>
<div class="m-cards">{scene_cards}</div>
<div class="m-progress" aria-hidden="true"><i></i></div>
</div>
</section>

<section class="m-record section-pad">
<div class="wrap">
<div class="section-heading">
<div><p class="eyebrow reveal"><span class="line"></span>AWARDS &amp; HONORS</p><h2 class="reveal">대한민국이 인정한 한&nbsp;상</h2></div>
<p class="reveal">남도음식명가 · 전남·목포 으뜸맛집 · 식약처 위생등급 3개(최고등급)</p>
</div>
<div class="m-stats">
<article class="reveal"><strong><span data-count="12">12</span><small>년 연속</small></strong><p>남도음식명가 선정</p></article>
<article class="reveal"><strong><span data-count="1">1</span><small>호</small></strong><p>국내 보리굴비 명장</p></article>
<article class="reveal"><strong><span data-count="3">3</span><small>개</small></strong><p>식약처 위생등급 (최고등급)</p></article>
<article class="reveal"><strong><span data-count="90">90</span><small>명</small></strong><p>룸 · 단체석 최대 이용 인원</p></article>
</div>
<a class="text-link m-record-link reveal" href="about.html#awards">수상 · 인증 경력 전체 보기 <span aria-hidden="true">→</span></a>
</div>
</section>

<section class="m-space section-pad">
<div class="wrap">
<div class="m-space-heading">
<div><p class="eyebrow reveal"><span class="line"></span>SPACE &amp; GATHERINGS</p><h2 class="reveal">함께하는 자리,<br>예향의 공간</h2></div>
<div class="m-carousel-controls"><button type="button" class="m-prev" aria-label="이전">←</button><button type="button" class="m-next" aria-label="다음">→</button></div>
</div>
<div class="m-space-track" tabindex="0" aria-label="공간과 모임 사진">{space_cards}</div>
</div>
</section>

<section class="m-contact">
<div class="m-contact-backdrop"><img src="assets/course-nakgul.webp" alt="" loading="lazy"></div>
<div class="wrap m-contact-content">
<p class="eyebrow light reveal"><span class="line"></span>RESERVATION</p>
<h2 class="reveal">오늘의 한&nbsp;상,<br>예향에서 준비하겠습니다.</h2>
<p class="reveal">매일 11:00 – 21:00 · 브레이크타임 14:30 – 17:00 · 라스트오더 20:00</p>
<div class="m-contact-actions reveal">
<a class="button primary" href="{NAVER_BOOK}" target="_blank" rel="noopener">네이버 예약하기</a>
<a class="button outline" href="tel:{TEL}">전화 {TEL}</a>
</div>
</div>
</section>

<section class="m-faq section-pad">
<div class="wrap m-faq-grid">
<div><p class="eyebrow reveal"><span class="line"></span>QUESTIONS</p><h2 class="reveal">방문 전<br>확인하세요.</h2><a class="text-link reveal" href="visit.html">오시는 길 보기 <span aria-hidden="true">→</span></a></div>
<div class="m-faq-list">{faq}</div>
</div>
</section>
</main>
<button type="button" class="m-back-top" aria-label="맨 위로">↑</button>
'''

html = head + '</head>\n<body class="motion-page">\n' + header + main + footer + \
    '<script src="script.js"></script>\n<script src="motion.js"></script>\n</body>\n</html>\n'
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
print('motion index built')
