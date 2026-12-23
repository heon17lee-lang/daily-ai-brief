# DAILY AI BRIEF

평일 아침마다 AI 뉴스 5건을 카드 6장으로 정리해 올리는 아카이브 사이트입니다. 사이트 하나에 날짜별 게시글이 쌓입니다.

- PC: 카드를 누르면 뒤집혀 해설이 나옵니다. 표지 뒷면은 그날의 뉴스 목록입니다.
- 모바일: 카드가 화면 폭을 채우고, 옆으로 밀어 넘깁니다. 해설은 카드 아래에 이어서 나옵니다.

## 주소
| 주소 끝 | 화면 |
|---|---|
| (없음) | 최신 브리프와 지난 브리프 목록 |
| `#2026-12-23` | 그날 게시글 |
| `#2026-12-23/3` | 그날 게시글의 3번 카드 |

## 파일
| 파일 | 내용 |
|---|---|
| `index.html` | 화면 틀. `app.js`나 `css`를 고치면 주소 끝의 `?v=` 숫자를 함께 올립니다 |
| `app.js` | 글을 읽어 화면을 그리는 코드 |
| `css/common.css` | PC와 모바일이 함께 쓰는 모양 |
| `css/desktop.css`, `css/mobile.css` | 폭 701px 이상, 700px 이하에서만 쓰는 모양 |
| `config.js` | Supabase 연결 설정. 비워 두면 `data/cards.json`의 글을 보여줍니다 |
| `supabase/schema.sql` | 데이터베이스와 이미지 보관함을 만드는 SQL |
| `data/` | Supabase를 연결하기 전에 올린 글과 이미지 |

## Supabase 연결
1. Supabase의 SQL Editor에 `supabase/schema.sql` 전체를 붙여 넣고 실행합니다.
2. `config.js`에 프로젝트 주소와 `sb_publishable_`로 시작하는 키를 넣습니다. 이 키로는 공개된 글을 읽기만 할 수 있습니다.
3. `index.html`의 `Content-Security-Policy`에서 `img-src 'self'`와 `connect-src 'self'` 뒤에 프로젝트 주소를 더합니다.

`sb_secret_`으로 시작하는 비밀 키는 이 저장소에 넣지 않습니다. 글을 올리는 n8n의 자격증명에만 넣습니다.

메일을 받을 사람은 `supabase/subscribers.sql`을 실행하면 생기는 `subscribers` 표에서 관리합니다. 이 표는 사이트에서 읽을 수 없고, 주소는 이 저장소에 적지 않습니다.

글을 숨기려면 Supabase의 `cards` 표에서 그 날짜 줄들의 `published`를 `false`로 바꿉니다.

## 내 컴퓨터에서 보기
파일을 바로 열면 글을 읽지 못합니다. 이 폴더에서 `python3 -m http.server`를 실행하고 `http://localhost:8000`을 엽니다.

카드 문구와 이미지, 해설은 AI로 만들었습니다. 자세한 내용과 수치는 원문을 확인해 주세요.
