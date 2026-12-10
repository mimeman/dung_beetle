#!/usr/bin/env bash
# 저장소 검사 — 커밋 전(Claude 훅)과 PR(GitHub Actions)에서 같은 스크립트를 돌린다.
# 바뀐 파일만 검사한다. 에러는 exit 1, 경고는 출력만 한다.
#
# 사용법
#   bash tools/checks/check_repo.sh --staged            # 스테이징된 변경
#   bash tools/checks/check_repo.sh --range A...B       # 두 커밋 사이 변경 (CI)
#
# 검사 항목 (기준과 근거는 docs/ai-assets.md 3장)
#   [에러] 금지 파일: Library/ Temp/ Logs/ obj/ *.csproj *.sln mono_crash.*
#   [에러] 50 MB 넘는 파일
#   [에러] Assets/ 아래 .meta 짝 (추가한 파일에 .meta 없음, .meta만 남음)
#   [경고] Unity 6에서 바뀐 API: FindObjectOfType, Rigidbody.velocity/.drag, Cinemachine 2
#   [경고] 삭제된 시스템 이름: IDamageable, TakeDamage, Stamina, IEquippable 등 (CLAUDE.md)
#   [경고] 서드파티 폴더 수정
#   [경고] 2D 스프라이트(07. UI, AI/Sprites): 투명 배경, 2048 px 이하, PNG
#   [경고] 사운드: 음량 -24~-12 LUFS, 피크 -1 dBTP 이하, 앞 무음 0.05초 이하, 44.1/48 kHz (ffmpeg 필요)
#   [경고] AI 에셋을 새로 추가했는데 docs/ai-assets.md에 기록 없음
#
# Windows는 Git Bash에서 돈다. jq, python 없이 bash + git + od 만 쓴다.

set -u

#region 기준값 — 바꾸면 docs/ai-assets.md도 같이 고친다
MAX_FILE_MB=50
SPRITE_MAX_PX=2048
SFX_LUFS_MIN=-24
SFX_LUFS_MAX=-12
SFX_PEAK_MAX=-1
LEAD_SILENCE_MAX=0.05
SAMPLE_RATES="44100 48000"

THIRD_PARTY_RE='^(Assets/Plugins/|Assets/PolygonParticles/|Assets/04\. Map/06\. Map Assets/|Packages/[^/]+/)'
SPRITE_DIR_RE='^(Assets/07\. UI/|Assets/AI/Sprites/)'
AI_RE='^Assets/AI/|^Assets/TripoModels/|tripo_convert_|Gemini_Generated_Image'
MUSIC_RE='/(Music|BGM|Ambience|Ambient)/'
FORBIDDEN_RE='(^|/)(Library|Temp|Logs|obj)/|\.csproj$|\.sln$|(^|/)mono_crash\.'
AI_DOC='docs/ai-assets.md'
#endregion

#region 인자 · 변경 목록
MODE="${1:-}"
case "$MODE" in
  --staged) DIFF_ARGS=(--cached) ;;
  --range)  [ -n "${2:-}" ] || { echo "사용법: --range A...B"; exit 2; }; DIFF_ARGS=("$2") ;;
  *) echo "사용법: $0 --staged | --range A...B"; exit 2 ;;
esac

cd "$(git rev-parse --show-toplevel)" || exit 2

ERRORS=0
WARNINGS=0
err()  { echo "  [에러] $*"; ERRORS=$((ERRORS+1)); }
warn() { echo "  [경고] $*"; WARNINGS=$((WARNINGS+1)); }

# 상태(A/M/D/R)와 경로. 이름 바꾸기는 새 경로로 본다.
# diff가 실패하면(커밋 없음, 얕은 클론에서 merge base 없음 등) 통과시키지 않고 멈춘다.
if ! CHANGES=$(git -c core.quotepath=off diff "${DIFF_ARGS[@]}" --name-status --no-renames); then
  echo "git diff 실패: ${DIFF_ARGS[*]} — CI라면 checkout의 fetch-depth: 0을 확인"
  exit 2
fi
if [ -z "$CHANGES" ]; then
  echo "검사할 변경 없음"
  exit 0
fi
ADDED=$(printf '%s\n' "$CHANGES" | awk -F'\t' '$1=="A"{print $2}')
DELETED=$(printf '%s\n' "$CHANGES" | awk -F'\t' '$1=="D"{print $2}')
PRESENT=$(printf '%s\n' "$CHANGES" | awk -F'\t' '$1!="D"{print $2}')
#endregion

#region 금지 파일 · 크기
echo "■ 금지 파일 · 크기"
while IFS= read -r f; do
  [ -z "$f" ] && continue
  if printf '%s' "$f" | grep -qE "$FORBIDDEN_RE"; then
    err "올리면 안 되는 파일: $f"
  fi
  if [ -f "$f" ]; then
    bytes=$(wc -c < "$f" | tr -d ' ')
    if [ "$bytes" -gt $((MAX_FILE_MB*1024*1024)) ]; then
      err "$((bytes/1024/1024)) MB > ${MAX_FILE_MB} MB: $f (데시메이트하거나 Git LFS 결정 후 올린다)"
    fi
  fi
done <<< "$PRESENT"
#endregion

#region .meta 짝
echo "■ .meta 짝"
is_folder_meta() { grep -q '^folderAsset: yes' "$1" 2>/dev/null; }
in_list() { printf '%s\n' "$2" | grep -qxF "$1"; }
while IFS= read -r f; do
  [ -z "$f" ] && continue
  case "$f" in Assets/*) ;; *) continue ;; esac
  if [[ "$f" == *.meta ]]; then
    asset="${f%.meta}"
    if [ ! -e "$asset" ] && ! is_folder_meta "$f"; then
      err ".meta만 있고 에셋이 없음: $f"
    fi
  else
    if ! in_list "$f.meta" "$ADDED" && ! git ls-files --error-unmatch "$f.meta" >/dev/null 2>&1; then
      err ".meta 없이 추가됨: $f (Unity에서 한 번 열어 .meta를 만든 뒤 같이 커밋)"
    fi
  fi
done <<< "$ADDED"
while IFS= read -r f; do
  [ -z "$f" ] && continue
  case "$f" in Assets/*) ;; *) continue ;; esac
  [[ "$f" == *.meta ]] && continue
  if [ -e "$f.meta" ] && ! in_list "$f.meta" "$DELETED"; then
    err "에셋을 지웠는데 .meta가 남음: $f.meta"
  fi
done <<< "$DELETED"
#endregion

#region 서드파티 폴더
echo "■ 서드파티 폴더"
tp=$(printf '%s\n' "$PRESENT" | grep -E "$THIRD_PARTY_RE" | grep -v '\.meta$' | head -5)
[ -n "$tp" ] && while IFS= read -r f; do warn "서드파티 파일 수정: $f (래퍼로 처리할 수 없는지 확인)"; done <<< "$tp"
tpm=$(printf '%s\n' "$PRESENT" | grep -E "$THIRD_PARTY_RE" | grep -c '\.meta$')
[ "$tpm" -gt 0 ] && echo "  (서드파티 .meta $tpm개 변경 — Reimport 결과면 정상)"
#endregion

#region C# — 추가된 줄만
echo "■ C# 코드"
cs_added=$(git -c core.quotepath=off diff "${DIFF_ARGS[@]}" -U0 --no-color -- '*.cs' 2>/dev/null | awk '
  /^\+\+\+ b\//{file=substr($0,7); sub(/\t$/,"",file); next}
  /^@@/{ split($3,a,","); line=substr(a[1],2)+0; next}
  /^\+/{ print file "\t" line "\t" substr($0,2); line++; next}
')
check_cs() {
  local re="$1" msg="$2"
  printf '%s\n' "$cs_added" | grep -vE "^($(echo "$THIRD_PARTY_RE" | sed 's/^\^(//; s/)$//'))" \
    | awk -F'\t' -v re="$re" '$3 ~ re && $3 !~ /^[ \t]*\/\// {print $1 ":" $2}' \
    | while IFS= read -r loc; do echo "  [경고] $msg — $loc"; done
}
cs_warn_out=$( {
  check_cs 'FindObjectsOfType[ <(]|FindObjectOfType[ <(]' 'FindObjectOfType → FindFirstObjectByType / FindObjectsByType'
  check_cs '\.velocity([^A-Za-z]|$)' '.velocity → Rigidbody면 .linearVelocity (NavMeshAgent면 무시)'
  check_cs '\.(drag|angularDrag)([^A-Za-z]|$)' '.drag → .linearDamping, .angularDrag → .angularDamping'
  check_cs 'CinemachineVirtualCamera|CinemachineFreeLook|using Cinemachine;' 'Cinemachine 2 → Cinemachine 3 (Unity.Cinemachine, CinemachineCamera)'
  check_cs 'IDamageable|TakeDamage|IStaminaUser|Stamina|IEquippable|IAbilityUnlocker|ITargetable|Flipped|Telescope|AttackState|MaxHp|CurrentHp' '삭제된 시스템(HP·스태미나·장비·공격·뒤집힘·망원경) 이름 — 기획 v2에서 뺀 기능인지 확인'
} )
if [ -n "$cs_warn_out" ]; then
  echo "$cs_warn_out"
  WARNINGS=$((WARNINGS + $(printf '%s\n' "$cs_warn_out" | wc -l)))
fi
#endregion

#region 2D 스프라이트
echo "■ 2D 스프라이트"
png_info() { # 출력: 가로 세로 색형식
  od -An -tu1 -j16 -N10 "$1" 2>/dev/null | tr -s ' \n' ' ' | awk '{print $1*16777216+$2*65536+$3*256+$4, $5*16777216+$6*65536+$7*256+$8, $10}'
}
while IFS= read -r f; do
  [ -z "$f" ] && continue
  printf '%s' "$f" | grep -qE "$SPRITE_DIR_RE" || continue
  [ -f "$f" ] || continue
  lower=$(printf '%s' "$f" | tr 'A-Z' 'a-z')
  case "$lower" in
    *.meta) continue ;;
    *.jpg|*.jpeg) warn "스프라이트는 PNG로: $f (JPG는 투명 없음)"; continue ;;
    *.png) ;;
    *) continue ;;
  esac
  read -r w h ct <<< "$(png_info "$f")"
  [ -z "${w:-}" ] && { warn "PNG 헤더를 못 읽음: $f"; continue; }
  if [ "$w" -gt "$SPRITE_MAX_PX" ] || [ "$h" -gt "$SPRITE_MAX_PX" ]; then
    warn "${w}x${h} > ${SPRITE_MAX_PX}: $f"
  fi
  case "$ct" in
    4|6) ;;
    3) LC_ALL=C grep -q 'tRNS' "$f" || warn "투명 배경 없음(팔레트, tRNS 없음): $f" ;;
    *) warn "투명 배경 없음(색 형식 $ct): $f — 일부러 불투명이면 무시" ;;
  esac
done <<< "$PRESENT"
#endregion

#region 사운드
echo "■ 사운드"
audio=$(printf '%s\n' "$PRESENT" | grep -iE '\.(wav|mp3|ogg)$')
if [ -n "$audio" ]; then
  if ! command -v ffmpeg >/dev/null 2>&1 || ! command -v ffprobe >/dev/null 2>&1; then
    echo "  (ffmpeg 없음 — 사운드 검사 건너뜀. CI에서는 검사함)"
  else
    while IFS= read -r f; do
      [ -f "$f" ] || continue
      sr=$(ffprobe -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "$f" </dev/null | tr -d '\r')
      case " $SAMPLE_RATES " in *" $sr "*) ;; *) warn "샘플레이트 ${sr} Hz (44100/48000 권장): $f" ;; esac
      read -r lufs peak <<< "$(ffmpeg -nostdin -nostats -hide_banner -i "$f" -af ebur128=peak=true -f null - 2>&1 | tr -d '\r' \
        | awk '/I:/{i=$2} /Peak:/{p=$2} END{print i, p}')"
      if [ -n "${peak:-}" ] && awk -v p="$peak" -v m="$SFX_PEAK_MAX" 'BEGIN{exit !(p>m)}'; then
        warn "피크 ${peak} dBTP > ${SFX_PEAK_MAX} (클리핑 위험): $f"
      fi
      if ! printf '%s' "$f" | grep -qiE "$MUSIC_RE" && [ -n "${lufs:-}" ]; then
        if awk -v l="$lufs" -v a="$SFX_LUFS_MIN" -v b="$SFX_LUFS_MAX" 'BEGIN{exit !(l<a || l>b)}'; then
          warn "음량 ${lufs} LUFS (효과음 ${SFX_LUFS_MIN}~${SFX_LUFS_MAX}): $f"
        fi
      fi
      lead=$(ffmpeg -nostdin -nostats -hide_banner -i "$f" -af silencedetect=n=-50dB:d=0.02 -f null - 2>&1 | tr -d '\r' \
        | awk '/silence_start: -?0(\.0+)?$/{s=1} /silence_start: 0\.00[0-9]*$/{s=1} s&&/silence_end/{print $5; exit}')
      if [ -n "$lead" ] && awk -v l="$lead" -v m="$LEAD_SILENCE_MAX" 'BEGIN{exit !(l>m)}'; then
        warn "앞 무음 ${lead}초 > ${LEAD_SILENCE_MAX}: $f"
      fi
    done <<< "$audio"
  fi
fi
#endregion

#region AI 에셋 기록
echo "■ AI 에셋 기록"
# docs/ai-assets.md 5장 이후 표의 첫 칸 `경로`만 읽는다.
ai_paths=$(awk '/^## 5\./{on=1} on && /^\| `/{ s=$0; sub(/^\| `/,"",s); sub(/`.*/,"",s); sub(/\*$/,"",s); print s }' "$AI_DOC" 2>/dev/null)
while IFS= read -r f; do
  [ -z "$f" ] && continue
  [[ "$f" == *.meta ]] && continue
  printf '%s' "$f" | grep -qE "$AI_RE" || continue
  found=0
  while IFS= read -r p; do
    [ -z "$p" ] && continue
    case "$f" in "$p"*) found=1; break ;; esac
  done <<< "$ai_paths"
  [ "$found" -eq 0 ] && warn "AI 에셋 기록 없음: $f → $AI_DOC 5장 표에 추가"
done <<< "$ADDED"
#endregion

echo
echo "결과: 에러 ${ERRORS}개, 경고 ${WARNINGS}개"
[ "$ERRORS" -eq 0 ]
