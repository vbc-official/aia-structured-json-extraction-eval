#!/usr/bin/env python3
"""Python runner and input validator for aia-structured-json-extraction-eval."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "462",
  "slug": "aia-structured-json-extraction-eval",
  "title": "Trích xuất dữ liệu JSON có cấu trúc từ văn bản tự do và kiểm định độ chính xác",
  "description": "Thiết kế hệ thống trích xuất dữ liệu có cấu trúc (Structured JSON) từ email, tin nhắn, hợp đồng hoặc ghi chú tự do bằng Structured Outputs / Pydantic Schema, kèm bộ kiểm thử đánh giá độ chính xác (Precision/Recall/F1) theo từng trường dữ liệu.",
  "category": "AI Agent, Tự động hóa & BI Dữ liệu",
  "language": "vi",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Tập mẫu văn bản thô đa dạng",
      "detail": "30-100 mẫu thực tế bao gồm cả mẫu chuẩn, mẫu viết tắt, sai chính tả và mẫu thiếu thông tin."
    },
    {
      "field": "Lược đồ JSON mục tiêu (Target Schema)",
      "detail": "Tên từng trường, kiểu dữ liệu, mô tả ý nghĩa, giá trị enum hợp lệ và trường nào bắt buộc / cho phép null."
    },
    {
      "field": "Nhãn chuẩn (Ground Truth Dataset)",
      "detail": "Kết quả JSON đúng do con người gán nhãn cho tập mẫu dùng để chấm điểm tự động."
    },
    {
      "field": "Ngưỡng chấp nhận sản xuất",
      "detail": "Độ chính xác tối thiểu yêu cầu cho từng trường quan trọng (ví dụ: Số tiền >= 99%, Ghi chú >= 90%)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Định nghĩa Schema chặt chẽ bằng Pydantic / JSON Schema",
      "actions": [
        "Thiết kế schema với kiểu dữ liệu tường minh, sử dụng Enum cho các trường phân loại cố định và Optional/Nullable cho thông tin có thể vắng mặt.",
        "Viết mô tả (description) súc tích kèm 1 ví dụ định dạng ngay trong từng thuộc tính của schema (ví dụ ngày chuẩn YYYY-MM-DD)."
      ]
    },
    {
      "stepTitle": "Thiết kế Prompt trích xuất có quy tắc chống bịa và chuỗi dẫn chứng",
      "actions": [
        "Hướng dẫn mô hình: 'Nếu văn bản không đề cập rõ ràng một trường, bắt buộc trả về null; tuyệt đối không suy đoán'.",
        "Với các trường nhạy cảm (số tiền, điều khoản), cân nhắc thêm trường phụ `evidence_quote` trích nguyên văn đoạn chứa thông tin để dễ kiểm tra chéo."
      ]
    },
    {
      "stepTitle": "Xây dựng tầng hậu kiểm (Post-validation) bằng code thuần",
      "actions": [
        "Chạy validator kiểm tra logic chéo mà JSON Schema không bắt được (ví dụ: ngay_ket_thuc >= ngay_bat_dau, tong_tien = sum(chi_tiet)).",
        "Cấu hình cơ chế tự sửa lỗi (Auto-retry with validation error feedback) tối đa 1-2 lần nếu validator báo sai logic."
      ]
    },
    {
      "stepTitle": "Xây dựng bộ kiểm thử tự động (Eval Harness) theo từng trường",
      "actions": [
        "Chạy trích xuất hàng loạt trên tập 30-100 mẫu Ground Truth và so sánh từng trường với kết quả chuẩn (chuẩn hóa chữ hoa/thường và khoảng trắng trước khi so).",
        "Tính Accuracy / F1-score riêng cho từng trường dữ liệu để phát hiện chính xác trường nào đang yếu nhất."
      ]
    },
    {
      "stepTitle": "Phân tích lỗi (Error Analysis) và khóa phiên bản",
      "actions": [
        "Phân nhóm các ca sai: do văn bản quá mơ hồ, do thiếu ví dụ few-shot trong prompt hay do định nghĩa schema còn nhập nhằng.",
        "Bổ sung 2-3 ví dụ biên (edge-case few-shot) vào prompt, chạy lại Eval xác nhận điểm tăng lên trước khi đưa lên production."
      ]
    }
  ],
  "rules": [
    "Tỷ lệ tuân thủ Schema (Schema Compliance Rate) phải đạt 100% khi dùng Structured Outputs / Strict JSON mode.",
    "Quy tắc phân biệt Missing vs Zero: Không có thông tin số lượng trong văn bản -> `null`, tuyệt đối không điền `0` để tránh làm sai lệch phép tính trung bình.",
    "F1-Score từng trường = 2 * (Precision * Recall) / (Precision + Recall), đo riêng cho cả trường hợp có giá trị và trường hợp phải trả về `null`."
  ],
  "pitfalls": [
    "Chỉ đánh giá bằng mắt 2-3 ví dụ đẹp rồi đưa vào chạy thật, đến khi gặp tin nhắn viết tắt hoặc thiếu dấu tiếng Việt thì sai hàng loạt.",
    "Không tách phần suy luận/trích dẫn khỏi giá trị cuối cùng khiến mô hình vừa bịa vừa ép vào kiểu dữ liệu.",
    "Thay đổi phiên bản mô hình hoặc sửa prompt nhưng không chạy lại tập Eval để kiểm tra hồi quy (Regression)."
  ],
  "checklist": [
    "Định nghĩa Pydantic / JSON Schema chuẩn strict mode kèm mô tả chi tiết từng trường.",
    "Prompt trích xuất có bộ ví dụ Few-shot cho các tình huống biên và quy tắc trả `null`.",
    "Bộ kiểm thử tự động (Eval Script) xuất báo cáo Accuracy/F1 theo từng trường trên tập Ground Truth.",
    "Lớp Post-validation kiểm tra logic nghiệp vụ trước khi ghi vào database."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
