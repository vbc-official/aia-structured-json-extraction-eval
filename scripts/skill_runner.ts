import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
