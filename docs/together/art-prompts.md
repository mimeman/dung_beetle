# 똥 투게더 아트 테스트 프롬프트

| 항목 | 내용 |
|---|---|
| 목적 | 캐릭터와 똥 모델을 AI로 뽑아 볼 때 쓰는 이미지 프롬프트 모음 |
| 담당 | 예형 |
| 상태 | 테스트 중 |
| 관련 | 01 게임 컨셉, 02 게임 플로우 (랜덤 똥 12종), 03 마일스톤 (AI 테스트) |

## 진행 순서

1. 이미지 생성 도구(GPT, 나노바나나 등)로 아래 프롬프트를 돌려 2D 이미지를 뽑음
2. 마음에 드는 이미지를 Hugging Face 3D 생성 Space에 넣어 3D로 바꿈
3. 블렌더(MCP)에서 다듬기 → 애니메이션 도구에서 수정 → 블렌더에서 한 번 더 수정 → 애니메이션 테스트

## 톤 방향

- 로우폴리 아님. 매끈하고 말랑한 스타일라이즈드
- 파티 게임 톤: 장난감처럼 둥글고, 밝고, 멀리서도 실루엣이 읽힘
- 똥은 더럽지 않게. 동글동글한 과자나 젤리처럼 귀엽게

## 3D 변환용 공통 규칙

모든 프롬프트 끝에 이 문장을 붙임. 3D 생성 모델이 잘 읽는 조건임.

```text
Single object only, centered, full body visible, front view, plain pure white background, soft even studio lighting, no cast shadow, no ground, no text, no other objects.
```

- 캐릭터는 팔을 옆으로 벌린 T자 또는 A자 자세로 뽑음. 리깅이 쉬워짐
- 캐릭터 레퍼런스 이미지(`beetle_front.png`)를 같이 첨부하면 원래 체형이 유지됨
- 같은 프롬프트로 앞, 옆, 뒤를 따로 뽑으면 다중 시점 3D 모델에 넣을 수 있음. 끝에 `front view` 대신 `side view`, `back view`

## 1. 캐릭터 스타일 테스트 (4종)

같은 캐릭터를 4가지 질감으로 뽑아 비교함. 첨부: `beetle_front.png`

### A. 말랑 장난감 (기본안)

- 사유: 파티 게임에서 가장 익숙한 톤. 몸 개그가 귀엽게 보임

```text
Use the attached dung beetle as the base design. A cute chubby dung beetle party-game character, soft rounded jelly-bean body, glossy vinyl toy material, big friendly eyes, short bendy antennae, tiny stubby arms and legs, standing in a T-pose. Dark chocolate brown shell with a subtle glossy highlight, warm cream belly. Smooth stylized 3D, no polygon facets, playful and bouncy.
```

### B. 점토 인형

- 사유: 손으로 빚은 느낌이라 친근함. 똥 경단과 질감이 잘 어울림

```text
Use the attached dung beetle as the base design. A cute dung beetle character made of soft matte clay, visible gentle fingerprint texture, rounded chunky proportions, big eyes, short antennae, stubby arms and legs, standing in a T-pose. Warm brown clay body, cream belly. Stop-motion claymation style 3D figure.
```

### C. 봉제 인형

- 사유: 넘어지고 날아갈 때 가장 무해하고 웃김

```text
Use the attached dung beetle as the base design. A cute dung beetle plush toy character, soft felt and fleece fabric, visible stitched seams, slightly squishy rounded body, embroidered eyes, short antennae with fabric tips, stubby arms and legs in a T-pose. Brown fabric shell, cream belly patch.
```

### D. 반질반질 사탕

- 사유: 화면에서 가장 화려함. 희귀 똥이나 꾸미기 톤과 맞추기 좋음

```text
Use the attached dung beetle as the base design. A cute dung beetle character with a glossy hard-candy shell, translucent caramel brown with soft subsurface glow, rounded body, big shiny eyes, short antennae, stubby arms and legs in a T-pose. Bright, sweet, toy-like stylized 3D.
```

## 2. 캐릭터 색 바리에이션 (6명 구분용)

6명이 한 화면에서 구분돼야 함. A 결과가 나오면 색만 바꿔 뽑음.

```text
Same character as the attached image, keep the exact shape, pose and material. Change only the shell color to [색]. Keep the eyes, belly and antennae the same.
```

- `[색]`: bright red, sky blue, lime green, sunny yellow, bubblegum pink, royal purple

## 3. 똥 12종

공통 문장 앞에 아래 똥별 묘사를 넣음. 크기는 모두 같은 공 모양 기준.

```text
A cute stylized dung ball game item, perfectly round, soft and smooth like a chubby cookie or jelly, [똥별 묘사]. Clean readable silhouette, toy-like, not dirty, not realistic.
```

| 똥 | 등급 | `[똥별 묘사]` |
|---|---|---|
| 소똥 | 일반 | flat round pancake shape, olive brown with soft swirl lines |
| 말똥 | 일반 | slightly oval, golden brown with straw strands poking out |
| 토끼똥 | 일반 | a cluster of three small round chocolate pellets stuck together |
| 염소똥 | 일반 | a bouncy shiny dark ball with a rubber-ball highlight |
| 닭똥 | 일반 | grey-brown ball with a white creamy swirl on top |
| 지렁이똥 | 일반 | ball made of coiled noodle-like soil strands, earthy brown |
| 코끼리똥 | 희귀 | huge heavy ball, dark brown with grass and leaves pressed in |
| 새똥 | 희귀 | white and light grey ball with paint-splash pattern |
| 고양이똥 | 희귀 | sandy beige ball covered in tiny cat litter crystals, little green stink swirls |
| 박쥐똥 | 희귀 | dark purple ball with tiny bat wings on the sides |
| 황금똥 | 전설 | shiny polished gold ball with sparkles and a tiny crown |
| 무지개 유니콘똥 | 전설 | pastel rainbow swirl ball like soft-serve ice cream, glitter stars |

## 4. 똥 한 장 비교용 (컨셉 확인용, 3D 변환용 아님)

```text
Game item concept sheet, 16:9: twelve cute stylized dung balls in a 4 by 3 grid on a cream background, each with a small English label: COW, HORSE, RABBIT, GOAT, CHICKEN, WORM, ELEPHANT, BIRD, CAT, BAT, GOLDEN, UNICORN. Common items have a grey frame, rare a blue frame, legendary a gold frame. Soft, toy-like, glossy, not dirty.
```

## 5. 04 문서 삽화 (주요 재미, 플레이 방식)

- 도구: GPT 이미지 (16:9). 캐릭터 레퍼런스로 `art/base/beetle_base_4view.png`를 꼭 첨부함
- 사유: 비율의 정답은 기준 모델. 첨부 없이 뽑으면 v1처럼 넓고 납작해짐
- 모든 프롬프트 끝에 붙임

```text
Use the attached 4-view as the exact character design: same round barrel body (as deep as it is wide), head narrower than the shoulders, short straight legs, short arms, two big 3D eyeballs, three tones of the same brown (darkest glossy shell, medium head, light matte belly and limbs). Do not make the body wider or flatter. Each beetle may have a different body hue. Stylized smooth vinyl-toy look, bright party-game lighting, insect-eye-level nature setting, no text, no UI.
```

### 5-1. 대표 장면: 끼우고 밀기

```text
Wide action shot, 16:9, slightly high three-quarter camera. A small green island surrounded by bright blue sea. On the sandy edge, one dung beetle in a handstand pushes its dung ball into another beetle who is stuck halfway inside a soggy, dripping dark wet dung ball, legs flailing with a panicked face; both are about to tip over the edge into the water. A third beetle in the background holds a small wooden bat, laughing and pointing, next to a cracked dung ball with chunks broken off. A water puddle and a dropped water flask lie on the grass.
```

### 5-2. 굴리는 자세: 뒷다리 물구나무

```text
Character pose illustration, 16:9, side three-quarter view. One dung beetle doing a handstand: both hands planted on the grass, head low near the ground and facing the camera with a determined straining face, body tipped forward and upside down, both hind legs raised up behind it pressing against a large dung ball. The beetle walks backwards pushing the ball, motion lines behind the ball. Clean light background with a little grass.
```

### 5-3. 한 판 전체: 좁혀 오는 방귀 안개

```text
Top-down overview, 16:9, slight perspective. A round grassy island in the sea, about the size of a small arena, with a few bushes, three small water puddles, scattered pickup items (small wooden bats and water flasks), and six small dung beetles of different colors pushing dung balls, some balls cracked with chunks missing, one ball dark and wet. A thick glowing lime-green fart fog wall closes in from the edges toward the center, leaving a smaller safe circle. Playful, readable, like a party game key art.
```

## 변경 이력

| 날짜 | 변경 내용 | 사유 |
|---|---|---|
| 2026-12-12 | 초안 작성 | AI 모델링 테스트 준비 |
| 2026-12-13 | 5장 04 문서 삽화 3종 추가. 기준 모델 4면도 첨부 규칙 | 비율이 틀어지지 않게 함 |
| 2026-12-13 | 5-1, 5-3을 새 규칙(물, 방망이, 끼임, 부위별 붕괴)에 맞게 고침 | 04 문서 메인 하나로 좁힘 |
