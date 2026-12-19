# B 작업 1단계: Supabase 연결과 구글 로그인

앱의 첫 화면은 **Google로 계속하기** 버튼 하나로 구성한다. 처음 이용하는 구글 계정은 Supabase에서 계정을 만들고, 기존 사용자는 같은 계정으로 로그인한다. 이메일·비밀번호 입력, 별도 이메일 회원가입·인증 메일 재전송, 비회원 로그인은 제공하지 않는다.

프로젝트 URL과 publishable key는 `.env.example` 형식에 맞춰 프로젝트 루트의 `.env.local`에 둔다. `.env.local`은 Git에서 제외된다. Google 제공자와 OAuth 클라이언트 설정은 Supabase에서 관리한다. 앱에는 Google Client Secret을 넣지 않는다.

`EXPO_PUBLIC_` 값은 앱에 포함된다. publishable key만 사용하며 `service_role` 키나 데이터베이스 비밀번호를 넣지 않는다. APK를 Expo Build에서 만들 때도 같은 두 변수를 빌드 환경에 등록한다.

## 인증 흐름

`services/googleSignIn.ts`가 Supabase의 Google OAuth 주소를 받아 시스템 인증 브라우저를 연다. 구글 인증 후 `joongbufind://auth/callback`으로 돌아오면 Supabase SDK의 PKCE 코드 교환으로 로그인 세션을 저장한다. 브라우저 완료 처리와 콜백 화면이 동시에 실행돼도 같은 코드를 중복 교환하지 않는다. 취소·뒤로 가기·오류 후에는 다시 시도할 수 있다.

앱을 다시 열면 구글 세션을 복원한다. **내 신고 → 로그아웃**은 해당 기기의 세션만 종료한다. 계정 전환 시 신고와 연락 요청의 메모리 상태를 초기화한다. 기존 익명·이메일 전용 세션은 해당 기기에서 로그아웃하며 기존 계정·신고·사진은 삭제하지 않는다. 계정 간 데이터 이전은 별도로 수행하지 않는다.

데이터 함수는 `requireAuthenticatedUser()`로 구글 계정 세션을 확인한다. 기존 SQL의 `authenticated` 권한과 소유자별 RLS는 유지하며, 이번 변경에 추가 SQL migration은 필요 없다.

## Android 확인

OAuth 인증 복귀는 앱의 `joongbufind` 스킴을 사용하는 **설치형 APK 또는 개발 빌드**로 확인한다. Expo Go에서는 로그인 화면 배치를 볼 수 있으며, 로그인 버튼을 누르면 설치형 앱이 필요하다는 안내를 표시한다.

1. 첫 화면에 구글 버튼만 있고 이메일·비밀번호 입력이 없는지 확인한다.
2. 구글 인증을 마친 뒤 홈으로 이동하고, 앱 재실행 후 같은 계정이 유지되는지 확인한다.
3. 브라우저 취소·뒤로 가기·인증 오류 후 로그인 화면에서 재시도할 수 있는지 확인한다.
4. 내 신고에서 로그아웃하고 다른 구글 계정으로 로그인했을 때 이전 계정의 내 신고가 남지 않는지 확인한다.
5. 신고 등록·조회·반환 완료·연락 요청이 기존 소유자 권한대로 동작하는지 확인한다.

자동 검증: `npm run lint`, `npm run typecheck`, `npm run test:auth`.

공식 참고: [Supabase Google 인증](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), [Expo OAuth와 설치형 앱](https://docs.expo.dev/guides/authentication/), [Google 로그인 버튼](https://developers.google.com/identity/branding-guidelines).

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
