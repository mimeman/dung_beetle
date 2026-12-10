# 쇠똥구리 — Claude 작업 규칙

게임: "가장 낮은 곳에서 가장 빛나는 별로". 3D 로우폴리 어드벤처, 약 2시간, 4개 챕터 + 오프닝·엔딩 컷신.
환경 세팅은 `DEVELOPMENT.md`, 반복된 문제와 규칙은 `docs/lessons.md`.

## 핵심 기둥 (기획서 v2 2장)
모든 작업은 이 다섯 개와 맞아야 한다. 어긋나면 구현 전에 사용자에게 묻는다.
1. **올라간다** — 챕터가 진행될수록 높은 곳으로. 마지막은 별이 가장 가까운 꼭대기.
2. **경단이 곧 감정선** — 주제는 대사가 아니라 경단의 크기·외형 변화로 보여준다.
3. **경단으로 푸는 퍼즐과 이동** — 전투 없음. 굴리기, 퍼즐, 점프, 외줄.
4. **별이 길을 알려준다** — 화살표 UI 대신 별자리·빛·지형으로 안내.
5. **숫자 없는 화면** — HP·스태미나 UI 없음. 잡히면 즉사, 가까운 체크포인트에서 재시작.

### 삭제된 시스템 — 다시 넣지 않는다
HP, 스태미나, 망원경(Zoom), 공격, 뒤집힘 연타. 이 기능을 되살리는 코드·UI·입력은 추가하지 않는다.
기존 코드에 남은 흔적(`IDamageable`, `TakeDamage`, `AttackState`, `IEquippable`, `ITargetable`, `Flipped` 등)은 `docs/pipeline.md`의 정리 대상이다. 새 코드에서 이 이름을 쓰면 검사 스크립트가 경고한다.

## 기준 문서
| 파일 | 내용 |
|---|---|
| `docs/design.md` | 기획서 v2 (스토리, 챕터, 시스템) |
| `docs/level-design.md` | 레벨 디자인 규칙 |
| `docs/pipeline.md` | 모델링 · 애니메이션 · 업그레이드 정리 대상 |

- 예전 기획(HP, 스태미나, 망원경, 공격, 뒤집힘)과 코드가 다르면 `docs/design.md`가 우선한다.
- 노션에도 같은 문서가 있다. 기획이 바뀌면 이 저장소의 문서도 같이 고친다.
- 기획서에 `제안`으로 표시된 항목은 확정이 아니다. 구현 전에 사용자에게 확인한다.

## 작업 시작 전
1. `docs/lessons.md`를 읽는다. 같은 문제가 기록돼 있으면 그 규칙을 따른다.
2. Unity 작업(씬, 프리팹, 인스펙터 값, 콘솔 확인)은 **에디터가 켜진 PC에서 UnityMCP로** 한다. 실제 상태(씬 하이라키, 콘솔)를 먼저 확인한 뒤 수정한다. 대상 인스턴스는 `dung_beetle`.
   - 클라우드 세션처럼 UnityMCP가 없는 곳에서는 문서·C# 코드·검사 스크립트만 고친다. 씬·프리팹 YAML을 손으로 고치지 않는다.
3. `JellyMolly_Beta`는 참조용 별도 프로젝트다. 읽기만 하고 수정하지 않는다.

## 코드 규칙
- 네이밍은 **이 저장소의 기존 관례가 먼저**, 그다음 팀 `unity-naming-conventions` 스킬(JellyMolly 저장소)을 따른다: private 필드는 `_camelCase` + `[SerializeField]`, `#region`으로 구역 나누기, 파일 맨 위 한국어 설명 주석, 네임스페이스는 `Dung.*`.
- 최소 해결책을 쓴다. 새 매니저·팩토리는 만들지 않는다. **인터페이스는 구현체가 2개 이상 생길 때만** 만든다.
- 직렬화 필드 이름을 바꿀 때는 `[FormerlySerializedAs]`를 붙인다. 안 붙이면 인스펙터 값이 사라진다.
- Unity 6 API를 쓴다: `Rigidbody.linearVelocity`/`linearDamping`, `FindFirstObjectByType`, Cinemachine 3(`Unity.Cinemachine`, `CinemachineCamera`).
- Input System 액션맵은 `OnEnable`에서 Enable, `OnDisable`에서 Disable을 짝으로 호출한다.

## 버전 업그레이드와 리팩터링은 따로
- Unity·패키지 버전 업그레이드(API 교체, meta 재생성)와 기획 v2에 맞춘 구조 정리(시스템 삭제, 인터페이스 정리)는 **다른 브랜치·다른 커밋**으로 한다.
- 섞으면 문제가 생겼을 때 원인이 업그레이드인지 정리인지 구분할 수 없다.
- 업그레이드 커밋에는 동작 변경을 넣지 않는다. 컴파일·콘솔 경고만 해결한다.

## 수정하지 않는 폴더
서드파티 에셋은 직접 고치지 않는다. 바꿔야 하면 래퍼나 별도 스크립트로 처리한다.
- `Assets/Plugins/` (DOTween, DemiLib 등)
- `Assets/PolygonParticles/`, `Assets/04. Map/06. Map Assets/`
- `Packages/` 안의 외부 패키지

## 씬·에셋
- 한 씬은 한 번에 한 곳(한 PC, 한 사람)에서만 수정한다. 큰 작업은 프리팹이나 애디티브 씬으로 나눈다.
- 에셋을 옮기거나 이름을 바꿀 때는 `.meta`와 함께 옮긴다(Unity 에디터 안에서 하거나 `git mv`).
- 개인 테스트 씬은 `Assets/00. Scenes/<이니셜>/`에 둔다. `Main_Scene`은 합의 후에만 수정한다.

## AI 에셋
- AI로 만든 에셋은 `Assets/AI/` 아래에 두고 `docs/ai-assets.md`에 한 줄 기록한다(도구, 날짜, 플레이어 노출 여부, 손본 내용).
- 2D는 회상 일러스트, UI, 파티클 텍스처에만 쓴다. 비·꽃가루·반딧불이·금가루 같은 움직임은 AI 영상이 아니라 Unity 파티클/VFX Graph로 만든다.
- 기준과 분류 방식은 `docs/ai-assets.md`.

## 자동 검사
`tools/checks/check_repo.sh`가 커밋 전(Claude 훅)과 PR(GitHub Actions)에서 돈다. 에러는 커밋을 막고, 경고는 알리기만 한다.
- 직접 실행: `bash tools/checks/check_repo.sh --staged` (Windows는 Git Bash)
- 검사 항목과 기준은 스크립트 맨 위 주석과 `docs/ai-assets.md`.

## GitHub · 회고
<!-- MATE Hub의 GitHub·회고 규칙 원문을 로컬 세션에서 확인한 뒤 이 자리에 합친다. 아래는 그 전까지의 기본값. -->
- 브랜치: `main`에 직접 푸시하지 않는다. 작업 브랜치 → PR → 확인 후 병합.
- 커밋 하나에 한 가지 변경. 메시지는 한국어로 무엇을 왜 바꿨는지.
- 문제를 해결하면 `docs/lessons.md` 기록 여부를 판단하고, 막을 수 있으면 자동 검사로 올린다.

## 끝내기 전
1. Unity 콘솔에 새 에러·경고가 없는지 확인한다.
2. 문제를 해결했다면 `docs/lessons.md`에 기록할지 판단한다(기준은 그 파일 맨 위).
3. 커밋·푸시는 사용자가 확인한 뒤에 한다. `Library`, `Temp`, `Logs`, `*.csproj`, `*.sln`, `mono_crash.*`는 올리지 않는다.
