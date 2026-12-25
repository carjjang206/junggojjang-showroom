# 중고짱 가상전시장 — 외부 웹사이트 (web-showroom)

피클 미니앱(`mini-apps/junggojjang-showroom/`)과 **별개로 유지되는 완전 독립형 정적 웹사이트**입니다.
피클 미니앱·`tmp/showroom/` 원본은 건드리지 않으며, 이 폴더만 GitHub Pages 등 정적 호스팅에 올리면 됩니다.

## 폴더 구성
- `index.html` — 빌드 산출물(매물 176대 베이·상세 시트·전량 갤러리·성능기록부 버튼 포함)
- `theme.css` — 쇼룸 테마(원본 `tmp/showroom/theme.css` 복사)
- `web.css` — 웹 전용 추가 스타일(와이드 데스크톱·썸네일 갤러리·라이트박스·성능기록부 뷰어·자체 폰트)
- `theme.js` — 프론트 동작(원본 `tmp/showroom/theme.js` + COUNTS 주입)
- `web.js` — 웹 전용 동작(문자 본문 링크·썸네일 동기화·라이트박스·성능기록부 뷰어·보기 전환 ⊞카드/☰리스트·자동 스크롤·↑ 맨 위로)
- `img/` — 배너·홀 배경, 4컷 스프라이트 44장(176대), `og-cover.jpg`, `favicon.png`, `apple-touch-icon.png`
- `photos/{demo}/R{n}.jpg` — 메가엠 원본 사진 전량(3,324장, 900px·q74 최적화 JPEG)
- `insp/{demo}/p1.jpg, p2.jpg` — 성능기록부 원본 2쪽(175대). 2쪽의 딜러·점검기관 상호/성명/직인, 점검 현장사진, 보증 URL은 가림 처리
- `fonts/` — Do Hyeon, Barlow Condensed (OFL, 자체 호스팅)
- `robots.txt`, `sitemap.xml`, `.nojekyll`

## 빌드 (원본 데이터가 갱신되면 다시 실행)
```
python3 web-showroom/build_web.py            # HTML + 사진/성능기록부 변환(바뀐 것만)
python3 web-showroom/build_web.py --no-media # HTML만 다시
python3 web-showroom/build_web.py --force-media
```
- 입력: `tmp/showroom/listings.json`, `theme.css`, `theme.js`, `sync/photos_raw/`, `insp_work/pdfs/`
- 검수: `python3 web-showroom/verify_web.py` (금지어 검사) · `python3 web-showroom/shoot_web.py` (스모크 테스트 + 스크린샷)
- 빌드 도구(`build_web.py`, `shoot_web.py`, `verify_web.py`, `template_web.html`)는 배포 폴더에 올리지 않아도 사이트 동작에 영향 없음.

## 배포 (낙낙님 승인 후 별도 진행)
- GitHub Pages 예정 주소: `https://carjjang206.github.io/junggojjang-showroom/`
- `index.html`의 canonical/og:url/og:image, `robots.txt`, `sitemap.xml`이 위 주소 기준이므로 다른 도메인이면 함께 수정.

## 2026-12-25 웹 업데이트 메모
- 푸터 개편(v4): 중복 버튼(전화문의·문자문의·오시는 길·내 차 팔기·대차)과 중복 매입 문구 제거 → 3층 구조(공식 채널 4종 YouTube·Instagram·TikTok·Facebook / 신뢰 배지·전시장 링크 공유·주소 복사·접이식 FAQ 3선 / 브랜드 명함)로 교체. 바로 위 중단 4버튼·플로팅 원형 2버튼·↑ 맨 위로는 유지
- `전화문의` / `문자문의` 2버튼(게이트·상세 시트) + 우측 하단 플로팅 원형 2버튼(전화/문자, 모달 열림 시 숨김)
- 모바일(≤640px) 기본 = 가로 컴팩트 리스트 / ⊞ 카드·☰ 리스트 토글(localStorage `jj_showroom_view`) · 모바일 카드 = 2열 그리드 · PC 기본 = 카드
- 탭·가격대·정렬·입구 진입 시 맨 위 자동 스크롤, 스크롤 시 `↑ 맨 위로` 플로팅(원형 2버튼 위)
- `img/showroom_*.jpg` 스프라이트는 `python3 web-showroom/make_sprites_web.py`로 생성(원본 `mini-apps/junggojjang-showroom/img`는 건드리지 않음)
