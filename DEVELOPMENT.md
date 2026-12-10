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

1. 집 PC에도 Python 3.12와 uv를 설치한다.
2. Unity의 Window > MCP for Unity에서 로컬 HTTP 서버를 시작하고 Unity 세션을 연결한다.
3. 연결 주소는 `http://127.0.0.1:8080/mcp`이다. VS Code 설정은 `.vscode/mcp.json`에 포함되어 있다.
4. Claude Code를 설치하고 아래 명령으로 Unity MCP를 등록한다. VS Code의 Claude Code 확장은 같은 설정을 사용한다.

   ```powershell
   claude mcp add --transport http --scope user unity http://127.0.0.1:8080/mcp
   claude mcp get unity
   ```

5. `Connected`를 확인하고 VS Code에서 `Claude Code: Open in Side Bar`를 실행한다. 기존 대화에 도구가 표시되지 않으면 새 Claude 대화를 연다. Claude의 `/mcp`에서 연결 상태를 확인할 수 있다.
6. Unity 프로젝트가 여러 개 열려 있을 때는 대상 인스턴스 이름을 `dung_beetle`로 지정한다. JellyMolly_Beta는 필요한 코드/에셋을 참조하는 별도 프로젝트다.

## 두 PC에서 이어서 작업하기

- 작업 시작 전에 Unity를 닫은 상태에서 VS Code의 Source Control > Pull로 최신 변경을 받는다.
- 작업을 마치면 Unity에서 씬과 에셋을 저장하고 VS Code에서 변경 내용을 확인한다.
- Source Control에서 Commit 후 Push를 실행한다. 그 뒤 다른 PC에서 Pull한다.
- `Assets`, `Packages`, `ProjectSettings`, `.vscode`와 메타 파일을 함께 관리한다.
- `Library`, `Temp`, `Logs`, 생성된 솔루션/프로젝트 파일은 자동으로 다시 만들어지므로 Git에 올리지 않는다.
- GitHub는 프로젝트 파일과 변경 이력을 동기화한다. Unity 실행은 각 PC에서 한다.

## 현재 검증 범위

개발 도구 연결과 에디터 컴파일을 확인한다. 씬의 머티리얼, 조명, 게임 플레이는 별도 검증 대상이다.
