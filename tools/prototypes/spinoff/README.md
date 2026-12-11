# 쇠똥구리 파생 게임 브라우저 프로토타입

기획서: `docs/spinoff-design.md` (노션 사본: 쇠똥구리 파생 게임 아이디어 아래 "기획서: 똥 서바이버 · 똥파티")

| 폴더 | 게임 |
|------|------|
| survivors | 똥 서바이버 (뱀서류 · 경단이 무기로 변함) |
| party | 똥파티 v1 (작은 판 4마리 밀어내기) |
| party_v2 | 똥파티 v2 (큰 섬 · 6마리 · 체력 · 방귀 안개 · 근접 3인칭) |

## 빌드

```bash
cd tools/prototypes/spinoff && npm install && bash build.sh
```

- 결과: `build/똥서바이버.html` · `build/똥파티.html` · `build/똥파티_v2.html` (더블클릭으로 실행, git에는 안 올림)
- 모델 · 텍스처는 레포 `Assets/` 원본을 빌드할 때 HTML 안에 넣음
- `web-assets/`는 웹용 파생 파일
  - `Beetle.glb`: `Assets/TripoModels/DungBeetle/Old Version/Player.fbx` (90만 폴리곤)를 2만 폴리곤으로 줄이고 walk · idle 애니메이션만 남김 (`tools/decimate_beetle.js`, 브라우저에서 실행)
  - `T_SNB_*`: StylizedNatureBundle 텍스처를 512 px로 줄임
- three.js 0.170.0 · esbuild 0.24.0

## 테스트 메모

- 봇 자동 조종(`window.AP.on = true`)으로 시작부터 결과 화면까지 돌려 봄. 사람 플레이 테스트 전
- Unity 프로젝트와 연결 없음. Unity 이식은 재미 검증 후 별도 결정
