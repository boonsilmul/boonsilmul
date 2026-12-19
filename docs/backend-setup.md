# B 작업 1단계: Supabase 연결과 익명 로그인 준비

1. Supabase 프로젝트를 만들고 Authentication 설정에서 Anonymous sign-ins를 켠다.
2. 프로젝트 URL과 publishable key를 `.env.example` 형식에 맞춰 프로젝트 루트의 `.env.local`에 넣는다. `.env.local`은 Git에서 제외된다.
3. 앱 실행 시 `ensureAnonymousUser()`가 호출된다. 기존 세션이 있으면 같은 사용자 ID를 쓰고, 없으면 익명 사용자를 만든다. 이후 데이터 작업에서도 사용자 ID가 필요하면 이 함수를 호출한다.

`EXPO_PUBLIC_` 값은 앱에 포함된다. 이 파일에는 publishable key만 사용하고, `service_role` 키나 데이터베이스 비밀번호를 넣지 않는다.
APK를 Expo Build에서 만들 때도 같은 두 변수를 빌드 환경에 등록한다.

앱에서 익명 로그인 실패가 의심되면 개발자 콘솔의 `익명 로그인에 실패했습니다.` 메시지와 Supabase Authentication의 Users 목록을 확인한다.

이번 단계는 클라이언트와 로그인 함수를 준비한다. 신고·사진·연락 요청 테이블과 화면 연결은 다음 단계에서 진행한다.
