# 문제 기록 · 재발 방지 규칙

같은 문제가 두 번 생기지 않게 하는 기록이다. Claude와 팀원 모두 작업 전에 읽는다.

## 기록 기준
- 30분 이상 걸렸거나, 다른 PC·다른 사람에게도 생길 수 있는 문제만 적는다.
- 한 번 쓰고 끝내지 않는다. 규칙으로 막을 수 있으면 `CLAUDE.md`나 `DEVELOPMENT.md`에 올리고, 자동 검사(훅, CI)로 막을 수 있으면 그렇게 한다. 올린 곳을 "조치"에 적는다.

## 양식

```
### YYYY-MM-DD 제목
- 증상: 무엇이 어떻게 안 됐는지 (에러 메시지 그대로)
- 원인:
- 해결:
- 재발 방지: 규칙 한 줄
- 조치: 반영한 위치 (CLAUDE.md / DEVELOPMENT.md / 훅 / 없음)
- 자동 검사: 예(검사 이름) / 아니오(이유)
```

"자동 검사"가 `예`면 `tools/checks/check_repo.sh`에 해당 검사가 있어야 한다. `아니오`면 이유(사람이 판단해야 함, 에디터 안에서만 보임 등)를 적는다.

---

### 2026-12-10 모든 git 명령이 `unable to parse command-line config`로 실패
- 증상: `fatal: unable to parse command-line config`. VS Code의 Pull·Push도 실패할 수 있음.
- 원인: Codex 앱이 남긴 `GIT_CONFIG_*` 환경 변수 중 `GIT_CONFIG_VALUE_0`이 비어 있음.
- 해결: Codex 앱을 끄고 VS Code 재시작. 그래도 안 되면 Windows 환경 변수에서 `GIT_CONFIG_*` 삭제.
- 재발 방지: git이 이상하면 먼저 `GIT_CONFIG_*` 환경 변수를 확인한다.
- 조치: DEVELOPMENT.md 문제 해결 항목
- 자동 검사: 아니오 (개인 PC 환경 변수라 저장소에서 검사할 수 없음)

### 2026-12-10 Python 3.12가 PATH에 없음
- 증상: `python` 실행 시 Microsoft Store 바로가기가 잡힘.
- 원인: Python 3.12가 uv 관리 형태로만 설치됨.
- 해결: uv로 설치·실행한다. MCP for Unity는 uv로 서버를 띄우므로 시스템 Python이 없어도 동작한다.
- 재발 방지: Python은 `uv python install 3.12`로 설치한다.
- 조치: DEVELOPMENT.md 설치 단계 수정
- 자동 검사: 아니오 (개인 PC 설치 상태)

### 2026-12-10 DOTween·DemiLib `.dll.meta` 옛 형식 경고
- 증상: `Assets/Plugins/Demigiant` 아래 `.dll.meta` 6개가 옛 PluginImporter 형식(v1)이라는 경고 반복.
- 원인: 이전 Unity 버전에서 만들어진 meta 파일.
- 해결: Unity에서 해당 폴더 Reimport 후 바뀐 meta 커밋. (진행 중)
- 재발 방지: Unity 버전을 올린 뒤에는 콘솔의 importer 경고를 확인하고 Reimport 결과를 커밋한다.
- 조치: 없음
- 자동 검사: 아니오 (Unity 콘솔에서만 보임)

### 2026-12-10 크래시 덤프가 저장소에 올라가 있었음
- 증상: `.gitignore`에 `mono_crash.*`가 있는데 `mono_crash.16661da1b0.0.json`이 추적되고 있었음.
- 원인: `.gitignore` 추가 전에 커밋된 파일은 계속 추적된다.
- 해결: `git rm --cached`로 추적 해제.
- 재발 방지: `.gitignore`에 항목을 추가하면 이미 올라간 파일이 있는지 `git ls-files`로 확인한다.
- 조치: `tools/checks/check_repo.sh`
- 자동 검사: 예 (`check_repo.sh` 금지 파일 검사: Library, Temp, Logs, csproj, sln, mono_crash)
