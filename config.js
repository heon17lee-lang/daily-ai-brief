// Supabase 연결 설정. 두 값은 공개해도 되는 값이다(읽기만 가능). 비밀 키(sb_secret_...)는 절대 여기에 넣지 않는다.
// 비워 두면 data/cards.json 에 저장해 둔 글을 보여준다.
window.BRIEF = {
  url: '', // 예: https://abcdefgh.supabase.co
  key: '', // sb_publishable_ 로 시작하는 키
};
