# 쇠똥구리 — Claude 작업 규칙

게임: "가장 낮은 곳에서 가장 빛나는 별로". 3D 로우폴리 어드벤처, 약 2시간, 4개 챕터 + 오프닝·엔딩 컷신.
환경 세팅은 `DEVELOPMENT.md`, 반복된 문제와 규칙은 `docs/lessons.md`.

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
2. Unity 작업은 UnityMCP로 실제 상태(씬 하이라키, 콘솔)를 먼저 확인한 뒤 수정한다. 대상 인스턴스는 `dung_beetle`.
3. `JellyMolly_Beta`는 참조용 별도 프로젝트다. 읽기만 하고 수정하지 않는다.

## 코드 규칙
- 기존 코드 관례를 따른다: private 필드는 `_camelCase` + `[SerializeField]`, `#region`으로 구역 나누기, 파일 맨 위 한국어 설명 주석.
- 최소 해결책을 쓴다. 새 매니저·팩토리·인터페이스는 구현체가 2개 이상 생길 때만 만든다.
- 직렬화 필드 이름을 바꿀 때는 `[FormerlySerializedAs]`를 붙인다. 안 붙이면 인스펙터 값이 사라진다.
- Unity 6 API를 쓴다: `Rigidbody.linearVelocity`/`linearDamping`, `FindFirstObjectByType`, Cinemachine 3(`Unity.Cinemachine`, `CinemachineCamera`).
- Input System 액션맵은 `OnEnable`에서 Enable, `OnDisable`에서 Disable을 짝으로 호출한다.

## 수정하지 않는 폴더
서드파티 에셋은 직접 고치지 않는다. 바꿔야 하면 래퍼나 별도 스크립트로 처리한다.
- `Assets/Plugins/` (DOTween, DemiLib 등)
- `Assets/PolygonParticles/`, `Assets/04. Map/06. Map Assets/`
- `Packages/` 안의 외부 패키지

## 씬·에셋
- 한 씬은 한 번에 한 곳(한 PC, 한 사람)에서만 수정한다. 큰 작업은 프리팹이나 애디티브 씬으로 나눈다.
- 에셋을 옮기거나 이름을 바꿀 때는 `.meta`와 함께 옮긴다(Unity 에디터 안에서 하거나 `git mv`).
- 개인 테스트 씬은 `Assets/00. Scenes/<이니셜>/`에 둔다. `Main_Scene`은 합의 후에만 수정한다.

## 끝내기 전
1. Unity 콘솔에 새 에러·경고가 없는지 확인한다.
2. 문제를 해결했다면 `docs/lessons.md`에 기록할지 판단한다(기준은 그 파일 맨 위).
3. 커밋·푸시는 사용자가 확인한 뒤에 한다. `Library`, `Temp`, `Logs`, `*.csproj`, `*.sln`, `mono_crash.*`는 올리지 않는다.
