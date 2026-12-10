#!/usr/bin/env bash
# Claude Code PreToolUse 훅 — Bash 명령에 git commit이 있으면 check_repo.sh --staged를 돌린다.
# 에러가 있으면 exit 2로 커밋을 막고, 이유를 Claude에게 돌려준다.
input=$(cat)
cmd=$(printf '%s' "$input" | tr '\n' ' ' | sed -n 's/.*"command"[[:space:]]*:[[:space:]]*"\(\([^"\\]\|\\.\)*\)".*/\1/p')
printf '%s' "$cmd" | grep -qE '(^|[;&| ])git( -[^ ]+)* commit( |$)' || exit 0

# git add와 commit을 한 명령에 묶으면 훅이 add 전에 돌아서 새 파일을 못 본다.
if printf '%s' "$cmd" | grep -qE 'git( -[^ ]+)* add|commit( [^;&|]*)? -[a-zA-Z]*a'; then
  echo "git add(또는 commit -a)와 git commit을 나눠서 실행하세요. 스테이징이 끝난 뒤에 검사해야 합니다." >&2
  exit 2
fi

cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 0
out=$(bash tools/checks/check_repo.sh --staged 2>&1)
status=$?
if [ $status -ne 0 ]; then
  printf '%s\n\n커밋 전 검사에서 에러가 나왔습니다. 고친 뒤 다시 커밋하세요.\n' "$out" >&2
  exit 2
fi
# 경고만 있으면 통과. 경고 내용은 기록으로 남긴다.
printf '%s\n' "$out" | grep -q '\[경고\]' && printf '%s\n' "$out" >&2
exit 0
