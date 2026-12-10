# 제작 파이프라인

모델링 · 애니메이션 · Unity 업그레이드 정리 방식. 기준 기획은 `docs/design.md`.

## 1. 모델링: Blender 연동

- **Blender MCP**: 오픈소스 blender-mcp 서버로 Claude가 Blender에서 모델 생성 · 수정 · 내보내기를 직접 할 수 있다. PC에서 여는 Claude Code 세션에서 사용.
- **파이프라인**: AI 3D 생성(Higgsfield 3D, Meshy, Tripo 등) → Blender 정리(폴리곤 줄이기, 플랫 셰이딩, 팔레트 적용) → FBX → Unity
- **스타일 통일**: 텍스처 대신 **팔레트 텍스처 1장 또는 버텍스 컬러**로 칠한다. AI 모델도 같은 팔레트로 다시 칠하면 스타일이 맞고 드로우콜도 줄어든다.
- **기준 먼저 정하기**: 모델러가 팔레트와 폴리곤 밀도 기준을 정하고, AI 결과물은 그 기준에 맞춰 다듬는다.
- Tripo 결과물(`Assets/TripoModels`, `tripo_convert_*.fbx`)은 수십 MB짜리가 많다. 게임에 넣기 전에 Blender에서 폴리곤을 줄인다.

## 2. 애니메이션

- **다리 6개는 절차적 IK**로 처리한다. Animation Rigging 패키지로 다리가 지형을 따라 걷게 하면 오르막 · 외줄에서도 자연스럽다.
- Mixamo 같은 인간형 모션 라이브러리는 곤충에 못 쓴다.
- 손 애니메이션은 **오프닝 · 엔딩 컷신**과 특수 동작(물구나무 밀기, 경단 위 올라서기)에만 쓴다.
- 컷신: 스토리보드 → AI 샷 시안(프리비즈) → 애니메이터 작업. 각 1~2분, 샷 10~15개 이내.

## 3. Unity 6000.7 업그레이드 후 확인

| 항목 | 내용 |
|---|---|
| Cinemachine 3 | 네임스페이스 `Unity.Cinemachine`, `CinemachineVirtualCamera` → `CinemachineCamera` |
| 물리 API | `Rigidbody.velocity` → `linearVelocity`, `drag` → `linearDamping` |
| 사용 중단 API | `FindObjectOfType` → `FindFirstObjectByType` 등 |
| TextMeshPro | UGUI 패키지에 통합 |
| 서드파티 에셋 | Dialogue System 등은 새 버전 호환 업데이트 확인 |

업그레이드 정리와 기획 정리(아래 4장)는 섞지 않는다. 섞으면 무엇이 깨졌는지 추적이 어렵다.

## 4. 새 기획 기준 정리 대상

기획서 v2에서 HP · 스태미나 · 망원경 · 공격 · 뒤집힘을 뺐다. 아래 인터페이스는 삭제하거나 줄인다(`Assets/01. Scripts/00. Interfaces/`).

| 대상 | 처리 | 이유 |
|---|---|---|
| IDamageable | 즉사 처리 하나로 축소 | HP 없음. 포식자는 즉사, 체크포인트 복귀 |
| IStaminaUser | 삭제 | 스태미나 삭제, 대시는 쿨타임 |
| IEquippable | 삭제 | 장착 아이템 없음 |
| IAbilityUnlocker | 삭제 | 해금 스킬은 대시 하나 |
| IPhysicalState의 Flipped | 삭제 | 뒤집힘 연타 삭제. Wet은 유지 |
| ITargetable(미끼) | 삭제 | 미끼 아이템 없음 |
| IContainer(플레이어 입) | 플레이어 쪽 삭제 | 입에 무는 아이템 없음 |
| HUD | HP 바 · 쇠똥 바 삭제 | 경단 상태는 크기 · 외형으로만 표현 |

- 구현체가 2개 이상인 것만 인터페이스로 남기고, 나머지는 일반 클래스로 둔다.
- 삭제 전에 씬 · 프리팹에서 참조를 확인한다(UnityMCP로 검색). 직렬화 필드 이름을 바꿀 때는 `[FormerlySerializedAs]`.

## 5. 작업 환경

- Unity 작업은 PC의 VS Code Claude Code 세션에서 UnityMCP로 진행한다(에디터 상태 · 콘솔 확인 가능).
- 클라우드 세션에서는 UnityMCP가 연결되지 않는다. 기획 · 문서 작업만 한다.
