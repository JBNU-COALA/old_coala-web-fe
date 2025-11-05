# 백준 랭킹 서버

COALA 동아리 회원들의 백준 랭킹을 자동으로 수집하고 관리하는 백엔드 서버입니다.

## 주요 기능

- **Solved.ac API 연동**: 사용자의 백준 정보를 Solved.ac API를 통해 조회
- **자동 랭킹 갱신**: 매일 자정(00:00)에 모든 사용자의 랭킹 자동 갱신
- **순위 계산**: 동아리 회원 간 백준 레이팅 기준 순위 계산
- **REST API 제공**: 프론트엔드에서 랭킹 정보 조회 가능

## 설치 및 실행

### 1. 의존성 설치
프로젝트 루트에서 이미 설치되어 있습니다:
```bash
npm install
```

### 2. 환경 설정
`server/.env` 파일 생성 (선택사항):
```bash
PORT=3001
NODE_ENV=development
```

### 3. 서버 실행

**백엔드만 실행:**
```bash
npm run server
```

**프론트엔드 + 백엔드 동시 실행:**
```bash
npm run dev
```

## API 엔드포인트

### 1. 사용자 랭킹 조회
```http
GET /api/users/baekjoon-ranking
Headers:
  Authorization: Bearer {token}
  X-User-Email: {user_email}
```

**응답 예시:**
```json
{
  "baekjoon_id": "user123",
  "tier": "Gold III",
  "rating": 1850,
  "solved": 342,
  "rank": 5,
  "total_users": 20,
  "last_updated": "2025-11-05T00:00:00.000Z"
}
```

### 2. 전체 랭킹 조회
```http
GET /api/baekjoon/rankings
```

**응답 예시:**
```json
{
  "last_updated": "2025-11-05T00:00:00.000Z",
  "users": [
    {
      "email": "user1@jbnu.ac.kr",
      "baekjoon_id": "user1",
      "tier": "Platinum I",
      "rating": 2100,
      "solved": 500,
      "rank": 1
    },
    ...
  ]
}
```

### 3. 랭킹 수동 갱신 (관리자용)
```http
POST /api/baekjoon/update-rankings
```

**응답 예시:**
```json
{
  "success": true,
  "message": "20명의 랭킹이 갱신되었습니다.",
  "last_updated": "2025-11-05T12:34:56.000Z"
}
```

## 데이터 파일 구조

### users.json
사용자 정보를 저장하는 파일입니다:
```json
[
  {
    "email": "user@jbnu.ac.kr",
    "baekjoon_id": "baekjoon_username",
    "name": "홍길동"
  }
]
```

### rankings.json
랭킹 데이터를 저장하는 파일 (자동 생성):
```json
{
  "last_updated": "2025-11-05T00:00:00.000Z",
  "users": [...]
}
```

## 자동 갱신 스케줄

- **실행 시간**: 매일 00:00 (자정)
- **갱신 조건**: 오늘 날짜에 갱신되지 않은 경우에만 실행
- **Rate Limiting**: Solved.ac API 제한을 고려하여 요청 간 150ms 딜레이

## 사용자 데이터 추가

회원가입 시 백준 아이디를 입력받으면, 실제 백엔드에서는 데이터베이스에 저장됩니다.
현재는 테스트를 위해 `server/data/users.json` 파일에 수동으로 추가할 수 있습니다:

```json
[
  {
    "email": "newuser@jbnu.ac.kr",
    "baekjoon_id": "new_baekjoon_id",
    "name": "새 사용자"
  }
]
```

## 트러블슈팅

### 1. 랭킹이 갱신되지 않는 경우
- `server/data/rankings.json` 파일 확인
- 서버 로그에서 에러 메시지 확인
- Solved.ac API 응답 확인

### 2. 사용자 정보를 찾을 수 없는 경우
- 백준 아이디가 올바른지 확인
- Solved.ac에 해당 사용자가 등록되어 있는지 확인

### 3. CORS 오류
- 백엔드 서버가 3001 포트에서 실행 중인지 확인
- CORS 설정이 올바른지 확인

## 개발 참고사항

- Solved.ac API는 1초에 최대 10개 요청 제한이 있습니다
- 대량의 사용자 갱신 시 시간이 걸릴 수 있습니다
- 프로덕션 환경에서는 데이터베이스 사용을 권장합니다
