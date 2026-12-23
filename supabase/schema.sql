-- DAILY AI BRIEF 데이터베이스. Supabase 의 SQL Editor 에 이 파일 전체를 붙여 넣고 Run 을 한 번 누른다.
-- 여러 번 실행해도 안전하다(이미 있는 글은 건드리지 않는다).

-- 1. 카드 1장이 1줄. 하루에 6줄(표지 1 + 뉴스 5)이 쌓인다
create table if not exists public.cards (
  date date not null,
  page smallint not null check (page between 1 and 20),
  published boolean not null default true,        -- false 로 바꾸면 사이트에서 사라진다
  title text not null,
  highlight text not null default '',             -- 제목에서 색을 입힐 말
  accent text not null default '',                -- 그 색 (#22BEDC)
  category text not null default '',
  body text not null default '',                  -- 카드 앞면 본문
  note text not null default '',                  -- 한계나 이용 조건
  source text not null default '',                -- 발표한 곳
  link text not null default '',                  -- 원문 주소
  detail_what text not null default '',           -- 뒷면: 무슨 일인가요
  detail_why text not null default '',            -- 뒷면: 왜 눈여겨볼까요
  detail_tip text not null default '',            -- 뒷면: 업무에 참고할 점
  detail_terms jsonb not null default '[]',       -- 뒷면: 용어 풀이 [{"term":"","meaning":""}]
  image text not null,                            -- 카드 이미지 주소 (1440px)
  thumb text not null,                            -- 작은 이미지 주소 (400px)
  created_at timestamptz not null default now(),
  primary key (date, page)
);

-- 2. 사이트 방문자는 공개된 글을 읽기만 할 수 있고, 쓰기는 비밀 키를 가진 n8n 만 할 수 있다
alter table public.cards enable row level security;
revoke all on public.cards from anon, authenticated;
grant select on public.cards to anon, authenticated;
grant select, insert, update, delete on public.cards to service_role;
drop policy if exists "공개된 글 읽기" on public.cards;
create policy "공개된 글 읽기" on public.cards for select to anon, authenticated using (published);

-- 3. 카드 이미지 보관함. 주소를 알면 볼 수 있고, 올리기는 비밀 키로만 된다
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cards', 'cards', true, 5242880, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 4. 이미 올라가 있던 글 2건 (이미지는 이 사이트의 data 폴더에 있는 것을 쓴다)
insert into public.cards (date, page, title, highlight, accent, category, body, note, source, link, detail_what, detail_why, detail_tip, detail_terms, image, thumb) values
  ('2026-12-23', 1, '오늘의 주요 AI 뉴스 TOP 5', '', '', '', '', '', '', '', '', '', '', '[]', 'data/2026-12-23/01.jpg', 'data/2026-12-23/01-s.jpg'),
  ('2026-12-23', 2, '구글, AI 행동 직전 감시해 해킹 막는 보안 체계 도입', 'AI 행동 직전 감시', '#22BEDC', 'AI SECURITY', '구글 딥마인드가 AI 에이전트가 외부로 데이터를 전달하거나 파일에 접근하기 전에 행동을 미리 검사하는 보안 방어막을 공개했다. 웹 페이지에 숨겨진 악성 명령어를 사전에 가려내어 사용자의 개인 정보 유출 위험을 줄여준다.', '모든 보안 공격을 완벽히 방어하지는 못할 수 있음', 'Google DeepMind', 'https://deepmind.google/blog/bringing-real-time-security-oversight-to-ai-agents/', 'AI 에이전트가 명령을 내리거나 정보를 밖으로 보내려는 순간, 별도의 감독 장치가 먼저 살펴보고 통과 여부를 정한다. 판단은 대부분 정해진 규칙이 맡고, 애매할 때만 AI가 나선다. 구글 내부 개발 업무에서 먼저 써 왔다.', '감독을 AI에만 맡겼을 때보다 성공한 공격이 4분의 1로 줄었고, 내부 작업의 약 99%는 멈춤 없이 지나갔다. 안전장치를 더해도 일하는 속도를 크게 해치지 않을 수 있다는 뜻이다.', '사내에 AI 에이전트를 들일 때는 성능과 함께 ''실행 직전에 무엇이 막아 주는지''도 확인해 볼 만하다.', '[{"term": "AI 에이전트", "meaning": "여러 단계의 일을 사람 대신 처리하는 AI"}, {"term": "프롬프트 인젝션", "meaning": "웹이나 문서에 지시문을 숨겨 AI를 속이는 공격"}]', 'data/2026-12-23/02.jpg', 'data/2026-12-23/02-s.jpg'),
  ('2026-12-23', 3, '오픈AI, 금융 전용 챗GPT에 비상장 기업 검색 기능 추가', '비상장 기업 검색', '#FB9A4B', 'AI PRODUCT', '오픈AI가 금융 서비스용 챗GPT에 조건에 맞는 기업을 추려내는 선별 도구와 향상된 금융 검색을 도입했다. 공시 분석 능력과 더불어 시장 예측치나 비상장사 데이터까지 폭넓게 탐색하여 투자 검토 업무를 도울 수 있다.', '기존 기업 고객은 전담팀에 접근을 따로 요청해야 함', 'OpenAI', 'https://openai.com/index/chatgpt-financial-services-updates/', '금융회사용 챗GPT에서 원하는 조건을 넣으면 그에 맞는 기업을 추려 준다. 공시 분석에는 GPT-6.3 아스트라를 쓰고, 시장 예상치와 비상장 기업 자료도 함께 찾아볼 수 있게 됐다.', '기업을 고르고, 자료를 모으고, 분석하는 일을 한 대화 안에서 이어서 할 수 있다. 특히 공개 정보가 적은 비상장 기업까지 찾아볼 대상이 넓어졌다.', '자료마다 갱신 시차와 이용 제한이 있다. 숫자를 보고서에 옮기기 전에 언제 기준인지 확인하는 것이 좋다.', '[{"term": "비상장 기업", "meaning": "주식시장에 올라 있지 않은 회사"}, {"term": "시장 예상치", "meaning": "분석가들이 내다본 기업 실적 전망"}]', 'data/2026-12-23/03.jpg', 'data/2026-12-23/03-s.jpg'),
  ('2026-12-23', 4, '오픈AI, 소프트웨어 결함 찾아 자동 수리하는 AI 공개', '자동 수리', '#A78BFA', 'AI RESEARCH', '오픈AI가 시스템 보안 허점을 스스로 파악하고 코드를 직접 고친 뒤 확인까지 마치는 GPT-6.2 사이버를 출시했다. 장비나 프로그램의 취약점을 빠르게 발견하고 해결책까지 제시해 전문 보안 연구를 지원한다.', '보안 프로그램에 참여 중인 일부 기업 고객에게 우선 제공', 'OpenAI', 'https://openai.com/index/introducing-gpt-6-2-cyber/', '보안 연구용으로 만든 AI로, 허점을 찾는 데서 끝나지 않고 고친 뒤 제대로 고쳐졌는지까지 확인한다. 소스 코드가 없는 프로그램도 살펴볼 수 있고, 공유기 내부 프로그램의 허점을 사람 도움 없이 거의 스스로 찾아냈다.', '찾기, 고치기, 확인을 한 흐름으로 묶은 것이 핵심이다. 허점을 알고도 아직 고치지 못한 사이에 생기는 위험을 줄이는 데 도움이 될 수 있다.', '지금은 오픈AI의 보안 협력 프로그램에 참여한 일부 기업만 쓸 수 있다. 보안 점검을 맡은 부서라면 참여 조건을 살펴볼 만하다.', '[{"term": "소스 코드", "meaning": "프로그램을 만들 때 쓴 원래의 글자 코드"}, {"term": "데이브레이크", "meaning": "오픈AI가 운영하는 기업 보안 협력 프로그램"}]', 'data/2026-12-23/04.jpg', 'data/2026-12-23/04-s.jpg'),
  ('2026-12-23', 5, '문샷 AI, 문서 처리와 코딩 빠른 가벼운 AI 모델 출시', '가벼운 AI 모델', '#F472B6', 'AI PRODUCT', '문샷 AI가 반응 속도를 높이고 운영 비용을 줄인 신형 모델 키미 K3.2 플래시를 선보였다. 이미지와 영상을 함께 다룰 수 있으며 앱이나 코딩 전용 도구에 탑재되어 일상적인 업무와 단순 데이터 처리를 돕는다.', 'API는 몇 주 안에 공개 예정이며, 어려운 작업은 상위 모델이 더 우수', 'Moonshot AI', 'https://www.kimi.com/en/blog/kimi-k3-2-flash', '빠르기와 비용에 초점을 맞춘 작은 AI 모델이다. 문서 정리와 코딩은 물론 이미지와 영상도 이해한다. 키미 웹사이트와 앱에서 먼저 쓸 수 있고, 개발자용 연결 기능과 모델 파일은 몇 주 안에 공개할 예정이다.', '모든 일에 가장 큰 모델이 필요한 것은 아니다. 반복되는 일은 가벼운 모델에, 까다로운 일은 상위 모델에 나눠 맡기는 쓰임새를 내세웠다.', 'AI 사용료가 부담이라면 업무를 난이도별로 나눠 모델을 다르게 쓰는 방법을 검토해 볼 만하다. 어려운 작업은 상위 모델이 더 낫다고 회사도 밝혔다.', '[{"term": "경량 모델", "meaning": "크기를 줄여 빠르고 저렴하게 쓰도록 만든 AI"}, {"term": "API", "meaning": "다른 프로그램에서 AI를 불러 쓰는 연결 통로"}]', 'data/2026-12-23/05.jpg', 'data/2026-12-23/05-s.jpg'),
  ('2026-12-23', 6, '메타, 사용자 대신 약속 잡아주는 AI 비서 연동망 공개', '약속 잡아주는 AI 비서', '#5BA3FF', 'AI PRODUCT', '메타가 개인 AI 비서끼리 알아서 대화하여 일정을 조정하는 뮤즈 네트워크를 선보였다. 모바일 대화 플랫폼에서 친구나 동료의 AI와 연결해 식사 약속이나 여행 스케줄을 번거로운 대화 없이 빠르게 맞출 수 있다.', '공유할 정보의 범위와 대화 내용은 사용자가 조절 가능', 'Meta', 'https://www.theverge.com/tech/1060822/meta-muse-agent-network-shared-spaces', '내 AI 비서가 가족이나 동료의 비서와 직접 연락해 일정을 맞춘다. 하교 시간을 조율하거나 항공편에 맞춰 여행 계획을 바꾸는 식이다. 누구와 연결하고 무엇을 알려 줄지는 사용자가 정한다.', '한 사람의 일을 돕던 AI 비서가 여러 사람의 비서끼리 협의하는 단계로 넘어갔다. 비서끼리 나눈 대화를 사용자가 실시간으로 볼 수 있게 한 점도 눈에 띈다.', '편리한 만큼 내 일정 정보가 상대의 비서에게 전달된다. 업무 일정에 쓰기 전에 어디까지 공유할지 먼저 정하는 것이 좋다.', '[{"term": "뮤즈", "meaning": "메타가 만든 개인용 AI 비서"}]', 'data/2026-12-23/06.jpg', 'data/2026-12-23/06-s.jpg'),
  ('2026-12-11', 1, '오늘의 주요 AI 뉴스 TOP 5', '', '', '', '', '', '', '', '', '', '', '[]', 'data/2026-12-11/01.jpg', 'data/2026-12-11/01-s.jpg'),
  ('2026-12-11', 2, '구글, 최대 8시간 음성 전사 AI 출시', '최대 8시간', '#5BA3FF', 'AI PRODUCT', '구글이 녹음 파일용 Gemini Transcribe 1과 실시간 음성 인식용 Gemini Transcribe Live 1을 출시했다. 한국어를 지원하며, 회의록 작성과 인터뷰 기록, 고객 상담 자동화 등에 활용할 수 있다.', '화자 구분 기능은 최대 15분 분량의 녹음에 한해 지원', 'Google', 'https://blog.nextworks.dev/daily/2026-12-11', '말소리를 글로 바꾸는 모델을 두 가지로 나눠 내놓았다. 하나는 저장된 녹음을 최대 8시간까지 한 번에 처리하고, 다른 하나는 통화하는 동안 바로 글로 바꾼다. 전문용어를 미리 알려 주면 인식에 반영한다.', '긴 회의 녹음을 잘라 넣지 않아도 되고, 단어마다 말한 시각이 붙어 필요한 대목을 찾아가기 쉽다.', '8시간 녹음과 화자 구분은 함께 기대하기 어렵다. 누가 말했는지 나누는 기능은 15분 안팎의 녹음에만 맞춰져 있다.', '[{"term": "전사", "meaning": "말소리를 글로 옮기는 일"}, {"term": "화자 구분", "meaning": "누가 한 말인지 나눠 표시하는 기능"}]', 'data/2026-12-11/02.jpg', 'data/2026-12-11/02-s.jpg'),
  ('2026-12-11', 3, '클로드, 동료가 만든 AI 업무 도구를 검색하고 재사용한다', '', '#5BA3FF', 'AI PRODUCT', '앤트로픽이 AI 업무 도구를 검색하고 재사용할 수 있는 Explore 기능을 베타 공개했다. 조직 내 동료가 만든 대시보드와 계산기 등을 찾아 자신의 업무에 맞게 수정할 수 있다.', '기존 접근 권한 유지 및 사본 생성 시 저장 데이터 포함 가능', 'Anthropic', 'https://blog.nextworks.dev/daily/2026-12-11', '클로드로 만든 대시보드나 계산기 같은 결과물을 동료가 검색해 찾아 쓸 수 있게 했다. 찾은 도구는 그대로 열거나 사본을 만들어 내 업무에 맞게 고친다. 원본의 주인은 바뀌지 않는다.', '링크를 받은 사람만 알던 도구를 조직 전체가 찾을 수 있다. 다른 팀이 이미 만든 것을 다시 만드는 일을 줄이려는 기능이다.', '사본에는 원본에 저장된 데이터가 함께 담길 수 있다. 민감한 자료가 든 도구는 공유하기 전에 내용을 비웠는지 확인하는 것이 좋다.', '[{"term": "아티팩트", "meaning": "클로드와 대화하며 만든 앱이나 문서 같은 결과물"}]', 'data/2026-12-11/03.jpg', 'data/2026-12-11/03-s.jpg'),
  ('2026-12-11', 4, '그라파나, 시스템 운영과 AI 업무 평가 특화 모델 공개', '', '#5BA3FF', 'AI PRODUCT', '그라파나 랩스가 시스템 장애 분석과 AI 에이전트의 업무 평가에 특화된 모델을 공개했다. 일부 모델은 자체 인프라에서 실행할 수 있어 외부 API로 업무 데이터를 전송하지 않는 환경을 구축할 수 있다.', '일부 모델만 자체 운영 가능하며 실제 업무 성능은 별도 검증 필요', 'Grafana Labs', 'https://blog.nextworks.dev/daily/2026-12-11', '시스템 장애를 조사하는 모델과, AI가 일을 제대로 끝냈는지 채점하는 모델을 함께 내놓았다. 일부는 파일로 내려받아 회사 서버에서 직접 돌릴 수 있다. 가장 큰 채점용 모델은 아직 시험 제공 단계다.', '회사 서버에서 돌리면 운영 기록을 바깥 AI 서비스로 보내지 않아도 된다. 만드는 AI와 채점하는 AI를 따로 두는 흐름도 보여 준다.', '회사 자체 시험 결과이므로 실제 업무에 맞는지는 따로 확인해야 한다. 시스템을 바꾸는 작업은 사람이 승인하는 절차를 두는 것이 안전하다.', '[{"term": "벤치마크", "meaning": "정해진 문제로 AI 성능을 비교하는 시험"}]', 'data/2026-12-11/04.jpg', 'data/2026-12-11/04-s.jpg'),
  ('2026-12-11', 5, '그림부터 영상·음성까지, 코드로 생성하는 Qwen-SVG', '', '#5BA3FF', 'AI RESEARCH', '큐웬 이미지 연구팀이 그림과 움직임, 소리를 코드 형태로 생성하는 Qwen-SVG의 기술 보고서를 공개했다. 완성된 파일을 직접 출력하는 기존 방식과 달리, 콘텐츠를 구현하는 코드를 생성해 새로운 제작 가능성을 제시했다.', '초기 연구 단계로 모델 가중치 및 상용 API는 공개되지 않음', 'Qwen Image Team', 'https://blog.nextworks.dev/daily/2026-12-11', 'AI가 완성된 그림 파일이 아니라 그림을 그리는 코드를 써 낸다. 움직임과 소리까지 코드로 적으면 웹 브라우저가 화면을 그리고 소리를 되살린다. 꽃과 찻잔, 나비가 나는 장면 등이 예시로 공개됐다.', '결과가 코드로 남으므로 색이나 위치 같은 일부만 골라 고칠 수 있다. 통째로 다시 만들어야 하는 이미지 파일과 다른 점이다.', '아직 연구 단계라 업무에 바로 쓸 수는 없다. 도표나 안내 그림처럼 자주 고치는 자료를 만들 때 어떤 도움이 될지 지켜볼 만하다.', '[{"term": "SVG", "meaning": "크기를 바꿔도 깨지지 않는, 코드로 된 그림 형식"}]', 'data/2026-12-11/05.jpg', 'data/2026-12-11/05-s.jpg'),
  ('2026-12-11', 6, '구글 딥마인드, AI로 세포 신호 전달의 비밀을 푼다', '', '#5BA3FF', 'AI SCIENCE', '구글 딥마인드가 세포 내 단백질의 신호 전달 관계를 예측하는 AlphaFold Kinome을 발표했다. 인간을 포함한 6종 생물의 1억 5,000만 건 이상 예측 데이터를 공개해 질병 분석과 신약 개발 연구에 새로운 가능성을 제시했다.', '실험 검증이 필요한 AI 예측 데이터이며 비상업적 연구 목적으로 제공', 'Google DeepMind', 'https://blog.nextworks.dev/daily/2026-12-11', '세포 안에서 어떤 효소가 어떤 단백질에 신호를 보내는지 AI로 예측한 자료를 공개했다. 사람과 생쥐를 포함한 6종 생물이 대상이고, 예측마다 얼마나 믿을 만한지 등급이 붙어 있다.', '신호가 닿는 자리는 알아도 누가 보냈는지는 모르는 경우가 많았다. 후보를 미리 좁혀 주면 실험에 드는 시간을 아낄 수 있다.', '실험으로 확인된 사실이 아니라 예측이며, 비상업적 연구에만 쓸 수 있다. 예측 순위가 높다고 정답으로 받아들이면 안 된다.', '[{"term": "효소", "meaning": "몸속 화학 반응을 일으키거나 빠르게 하는 단백질"}]', 'data/2026-12-11/06.jpg', 'data/2026-12-11/06-s.jpg')
on conflict (date, page) do nothing;

-- 끝나면 아래에 날짜별 카드 수가 나온다
select date, count(*) as cards from public.cards group by date order by date desc;
