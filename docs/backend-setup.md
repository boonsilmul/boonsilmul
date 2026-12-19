# B 작업 1단계: Supabase 연결과 익명 로그인 준비

1. Supabase 프로젝트를 만들고 Authentication 설정에서 Anonymous sign-ins를 켠다.
2. 프로젝트 URL과 publishable key를 `.env.example` 형식에 맞춰 프로젝트 루트의 `.env.local`에 넣는다. `.env.local`은 Git에서 제외된다.
3. 앱 실행 시 `ensureAnonymousUser()`가 호출된다. 기존 세션이 있으면 같은 사용자 ID를 쓰고, 없으면 익명 사용자를 만든다. 이후 데이터 작업에서도 사용자 ID가 필요하면 이 함수를 호출한다.

`EXPO_PUBLIC_` 값은 앱에 포함된다. 이 파일에는 publishable key만 사용하고, `service_role` 키나 데이터베이스 비밀번호를 넣지 않는다.
APK를 Expo Build에서 만들 때도 같은 두 변수를 빌드 환경에 등록한다.

앱에서 익명 로그인 실패가 의심되면 개발자 콘솔의 `익명 로그인에 실패했습니다.` 메시지와 Supabase Authentication의 Users 목록을 확인한다.

이번 단계는 클라이언트와 로그인 함수를 준비한다. 신고·사진·연락 요청 테이블과 화면 연결은 다음 단계에서 진행한다.

## B 작업 2단계: 신고 데이터베이스 설정

1. Supabase Dashboard에서 현재 앱의 프로젝트를 선택하고 **SQL Editor → New query**를 연다.
2. `supabase/migrations/0001_reports.sql` 전체를 붙여넣고 **Run**을 누른다. 이 SQL은 최초 한 번만 실행한다.
3. **Table Editor**에서 `public.reports`, **Storage**에서 비공개 `report-photos` 버킷이 생성됐는지 확인한다.

신고 조회는 로그인한 사용자에게 허용된다. 신고 수정과 반환 완료는 작성자만 할 수 있다. 사진은 로그인한 사용자만 보고, 각 사용자는 자신의 사용자 ID 폴더에만 업로드할 수 있다.

## 데이터 구조 업데이트: 여러 사진과 날짜 모름

기존 `0001_reports.sql`, `0002_contact_requests.sql`을 이미 적용한 프로젝트에서는 `0003_multi_photos_unknown_date.sql`을 이어서 실행한다. 이 migration은 기존 사진 경로를 보존하면서 사진 경로 배열을 추가하고, 날짜를 모르는 신고를 저장할 수 있게 한다. 사진은 최대 5장까지 저장된다.

새 프로젝트는 `0001_reports.sql`부터 번호 순서대로 세 migration을 실행한다.

## B 작업 4단계: 비공개 연락 요청 설정

1. 같은 Supabase 프로젝트의 **SQL Editor → New query**에 `supabase/migrations/0002_contact_requests.sql` 전체를 붙여넣고 **Run**을 누른다. 최초 한 번만 실행한다.
2. **Table Editor**에서 `public.contact_requests`가 생성됐는지 확인한다.

연락 요청 내용과 전달 장소는 요청자와 습득 신고 작성자만 조회할 수 있다. 진행 중인 분실 신고의 작성자만 요청을 만들 수 있으며, 진행 중인 습득 신고의 작성자만 수락하거나 거절할 수 있다. 수락할 때만 전달 장소를 저장한다.
