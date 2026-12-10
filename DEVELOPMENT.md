# 쇠똥구리 개발 환경

원격 저장소: https://github.com/mimeman/dung_beetle

## 집 PC에서 처음 열기

1. Git, Unity Hub, Visual Studio Code를 설치한다.
2. Unity Hub에서 **6000.7.0f1**을 설치한다. 이 프로젝트는 이 버전의 API에 맞춰져 있다.
3. VS Code의 `Git: Clone`에서 위 저장소 주소를 입력하고 폴더를 연다.
4. Unity Hub의 Add project from disk에서 같은 폴더를 선택한다. 최초 패키지/에셋 가져오기를 기다린다.
5. VS Code가 추천하는 Unity 및 Claude Code 확장을 설치한다. C# 및 C# Dev Kit도 필요하다. 프로젝트를 신뢰하고 Claude 계정으로 로그인한다.
6. Unity의 Preferences > External Tools에서 External Script Editor를 Visual Studio Code로 선택하고 프로젝트 파일을 다시 생성한다.

## Unity MCP

프로젝트에는 MCP for Unity 10.3.0이 포함되어 있다.

1. 집 PC에도 uv를 설치하고 `uv python install 3.12`를 실행한다. 시스템 PATH의 `python`은 필요 없다(Microsoft Store 바로가기가 잡혀도 무시).
2. Unity의 Window > MCP for Unity에서 로컬 HTTP 서버를 시작하고 Unity 세션을 연결한다.
3. 연결 주소는 `http://127.0.0.1:8080/mcp`이다. VS Code 설정은 `.vscode/mcp.json`에 포함되어 있다.
4. Claude Code 설정은 저장소 루트의 `.mcp.json`에 포함되어 있어서, 프로젝트를 열고 승인하면 자동으로 잡힌다. `.vscode/mcp.json`은 VS Code 자체용이다. 사용자 범위로 따로 등록하려면 아래 명령을 쓴다.

   ```powershell
   claude mcp add --transport http --scope user unity http://127.0.0.1:8080/mcp
   claude mcp get unity
   ```

5. `Connected`를 확인하고 VS Code에서 `Claude Code: Open in Side Bar`를 실행한다. 기존 대화에 도구가 표시되지 않으면 새 Claude 대화를 연다. Claude의 `/mcp`에서 연결 상태를 확인할 수 있다.
6. Unity 프로젝트가 여러 개 열려 있을 때는 대상 인스턴스 이름을 `dung_beetle`로 지정한다. JellyMolly_Beta는 필요한 코드/에셋을 참조하는 별도 프로젝트다.

## 두 PC에서 이어서 작업하기

- 한 씬은 한 번에 한 곳에서만 수정한다. 두 곳에서 같은 씬을 고치면 병합이 거의 불가능하다.

- 작업 시작 전에 Unity를 닫은 상태에서 VS Code의 Source Control > Pull로 최신 변경을 받는다.
- 작업을 마치면 Unity에서 씬과 에셋을 저장하고 VS Code에서 변경 내용을 확인한다.
- Source Control에서 Commit 후 Push를 실행한다. 그 뒤 다른 PC에서 Pull한다.
- `Assets`, `Packages`, `ProjectSettings`, `.vscode`와 메타 파일을 함께 관리한다.
- `Library`, `Temp`, `Logs`, 생성된 솔루션/프로젝트 파일은 자동으로 다시 만들어지므로 Git에 올리지 않는다.
- GitHub는 프로젝트 파일과 변경 이력을 동기화한다. Unity 실행은 각 PC에서 한다.

## Claude 작업 규칙

- `CLAUDE.md`: Claude가 이 저장소에서 따르는 작업 규칙
- `docs/lessons.md`: 문제 → 원인 → 재발 방지 규칙 기록. 30분 이상 걸린 문제나 다른 PC에서도 생길 문제는 여기에 남긴다.
- `docs/level-design.md`: 레벨 디자인 규칙
- `docs/design.md`: 기획서 v2
- `docs/pipeline.md`: 모델링 · 애니메이션 · 업그레이드 정리 대상

## 문제 해결

- **모든 git 명령이 `unable to parse command-line config`로 실패**: Codex 앱이 남긴 `GIT_CONFIG_*` 환경 변수가 원인이다. Codex 앱을 끄고 VS Code를 다시 시작한다. 그래도 안 되면 Windows 환경 변수에서 `GIT_CONFIG_*` 항목을 지운다.
- **`python`이 Microsoft Store를 연다**: 정상이다. Python은 uv로만 쓴다.

## 결정 필요: Git LFS

FBX·PNG·PSD·WAV 같은 바이너리가 일반 Git으로 올라가 있어서 저장소가 크다(얕은 클론 기준 약 1GB). 모델·애니메이션 에셋이 늘기 전에 LFS 전환을 권장한다. 이미 올라간 파일까지 바꾸는 작업이라 두 PC 모두 커밋을 올린 뒤 한 곳에서 진행한다.

```powershell
git lfs install
git lfs track "*.fbx" "*.png" "*.tga" "*.psd" "*.jpg" "*.jpeg" "*.exr" "*.wav" "*.mp3" "*.ogg" "*.ttf" "*.otf" "*.aseprite"
git add .gitattributes
git add --renormalize .
git commit -m "Move binary assets to Git LFS"
git push
```

전환 후 다른 PC는 `git lfs install` 후 Pull한다. 과거 이력까지 줄이려면 `git lfs migrate`가 필요하지만 이력을 다시 쓰므로 별도로 결정한다.

## 현재 검증 범위

개발 도구 연결과 에디터 컴파일을 확인한다. 씬의 머티리얼, 조명, 게임 플레이는 별도 검증 대상이다.
