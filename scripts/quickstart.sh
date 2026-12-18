#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="462"
SKILL_SLUG="aia-structured-json-extraction-eval"
REPO_URL="https://github.com/vbc-official/aia-structured-json-extraction-eval.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Tập mẫu văn bản thô đa dạng" "30-100 mẫu thực tế bao gồm cả mẫu chuẩn, mẫu viết tắt, sai chính tả và mẫu thiếu thông tin."
  printf '  - %s: %s\n' "Lược đồ JSON mục tiêu (Target Schema)" "Tên từng trường, kiểu dữ liệu, mô tả ý nghĩa, giá trị enum hợp lệ và trường nào bắt buộc / cho phép null."
  printf '  - %s: %s\n' "Nhãn chuẩn (Ground Truth Dataset)" "Kết quả JSON đúng do con người gán nhãn cho tập mẫu dùng để chấm điểm tự động."
  printf '  - %s: %s\n' "Ngưỡng chấp nhận sản xuất" "Độ chính xác tối thiểu yêu cầu cho từng trường quan trọng (ví dụ: Số tiền >= 99%, Ghi chú >= 90%)."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Định nghĩa Pydantic / JSON Schema chuẩn strict mode kèm mô tả chi tiết từng trường."
  printf '%s\n' "2. [ ] Prompt trích xuất có bộ ví dụ Few-shot cho các tình huống biên và quy tắc trả `null`."
  printf '%s\n' "3. [ ] Bộ kiểm thử tự động (Eval Script) xuất báo cáo Accuracy/F1 theo từng trường trên tập Ground Truth."
  printf '%s\n' "4. [ ] Lớp Post-validation kiểm tra logic nghiệp vụ trước khi ghi vào database."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
