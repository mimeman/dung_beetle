# 쇠똥구리 v3.1 (Codex 결과)

똥 투게더용 쇠똥구리 모델. 원본 `Player.fbx`를 매끈하게 다시 만들고 10부위로 나눈 뒤 Generic 리그를 붙임. 애니메이션 없음.

| 파일 | 내용 |
|---|---|
| `Beetle.fbx` | 게임에 쓸 파일. 7,956 삼각형, 메쉬 10개, 뼈 33개 |
| `Beetle.blend` | 작업 원본. Blender 5.3에서 저장됨 |
| `Textures/` | 기본색 텍스처. `Beetle_Head_Clean.png`는 얼굴 없는 머리 |
| `check_*.png` | 4면, 겹침, 포즈, 게임 시점 확인 렌더 |
| `check_sections.md` | 단면 측정, 예산, 리그 검증 기록 (Codex 작성) |

**Unity로 옮기기 (PC에서)**
- Unity 에디터에서 `Assets/AI/Characters/Beetle/`로 `Beetle.fbx`와 `Textures/`를 복사함. `.meta`는 Unity가 만듦
- 확인할 것: 정면이 +Z인지, 재질과 텍스처 연결, Rig는 Generic
- 사유: 이 폴더는 `Assets/` 밖이라 `.meta` 없이 보관만 함. 클라우드 세션에서는 `.meta`를 만들 수 없음

**알려진 점**
- 얼굴(입, 눈썹)이 머리 텍스처에 그려져 있음. 표정 6종 전환은 별도 작업
- 회전 제한은 Blender에만 있음. Unity에서는 적용 안 됨
- 뼈 수는 33개가 맞음. 설명서 v3.1의 "27 + 10 = 37"은 꼬임 뼈 수를 12개로 잘못 셈 (실제 16개)
