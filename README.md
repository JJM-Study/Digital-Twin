# 생산 셀 디지털 트윈

Java 21 · Spring Boot 4.0 · Gradle Kotlin DSL · MyBatis · Three.js · Vite

CNC 가공기와 검사 스테이션을 Three.js로 표현한 제조 셀 프로토타입입니다. 화면에서 설비를 선택하고 작업을 시작하면 가동 상태와 생산실적을 확인할 수 있습니다. 첫 버전에서는 사용자가 입력한 작업 완료 신호를 사용합니다.

## 첫 실행

JDK 21과 Node.js 22.12 이상(22.x 권장)을 사용합니다. Windows에서는 `JAVA_HOME`을 JDK 21 설치 폴더로 지정합니다. 기본 프로필은 H2 메모리 DB로 실행하며 재시작하면 샘플 설비와 작업지시로 초기화됩니다.

첫 번째 PowerShell에서 백엔드를 실행합니다.

```powershell
cd backend
.\gradlew.bat bootRun
```

두 번째 PowerShell에서 프런트엔드를 실행한 뒤 터미널에 표시된 로컬 주소를 엽니다.

```powershell
cd frontend
npm ci
npm run dev
```

Vite가 `/api` 요청을 `127.0.0.1:8080`으로 전달합니다. 화면에서는 2초마다 상태를 갱신합니다. 드래그로 카메라를 회전하고 설비를 클릭하거나 설비 선택 목록을 사용합니다.

## 데모

1. CNC 가공기를 선택하고 **작업 시작**을 누릅니다.
2. **실적 1건 기록**을 누르면 생산 수량이 1개 증가하고 작업 이력이 남습니다. 표준 12초인 CNC에서 18초를 초과해 기록하면 마지막 사이클에 지연 경고가 표시됩니다.
3. **일시정지** 후 **작업 재개**를 누르면 새 사이클을 시작합니다. 정지 전에 진행 중이던 미완료 사이클은 집계하지 않습니다.
4. 목표 수량에 도달하면 작업지시가 완료됩니다. 검사 스테이션에는 별도 작업지시가 있습니다.

## MySQL에 저장하기

빈 전용 데이터베이스 `digital_twin`과 이 DB에 접근할 사용자를 준비합니다. 해당 DB를 선택한 MySQL 클라이언트에서 `backend/src/main/resources/schema.sql`, `data.sql` 순으로 최초 한 번 실행합니다. 스키마와 샘플 데이터는 MySQL 프로필에서 자동 실행되지 않습니다.

```powershell
cd backend
$env:SPRING_PROFILES_ACTIVE = 'mysql'
$env:TWIN_DB_USER = 'digital_twin_app'
$env:TWIN_DB_PASSWORD = Read-Host 'DB password' -MaskInput
.\gradlew.bat bootRun
```

예시는 PowerShell 7 기준입니다. 기본 JDBC URL은 `jdbc:mysql://localhost:3306/digital_twin`이며 `TWIN_DB_URL`로 바꿀 수 있습니다. 운영 계정 정보는 환경 변수로 전달합니다.

## API

- `GET /api/cell`은 설비 좌표·상태·작업지시·실적과 최근 이벤트 20건을 반환합니다. 좌표는 셀 내부의 로컬 좌표입니다.
- `POST /api/orders/{orderId}/commands`는 `{"action":"START","revision":0}` 형태로 명령을 받습니다. 가능한 명령은 `START`, `PAUSE`, `CYCLE`입니다.
- 명령에는 직전에 조회한 작업지시의 revision을 사용합니다. 성공 시 HTTP 204, 오래된 revision 또는 허용되지 않는 상태 전이는 409입니다. 충돌하면 최신 상태를 조회합니다. 실적과 이벤트는 한 트랜잭션에 기록합니다.

AI와 IoT 연동 시 이 경계를 활용할 수 있습니다. 독립 AI 서비스는 사이클 이력을 분석하고, 아두이노 입력을 읽는 PC 프로그램은 작업 완료 명령을 전송할 수 있습니다. 현재 경고는 백엔드의 표준 시간 규칙으로 계산합니다.

## 검증 및 빌드

```powershell
cd backend
.\gradlew.bat test bootJar
cd ../frontend
npm ci
npm run build
```

백엔드 JAR는 `backend/build/libs/`, 프런트엔드 정적 파일은 `frontend/dist/`에 생성됩니다. 배포 시 프런트엔드와 같은 출처의 `/api`를 백엔드로 연결합니다.
