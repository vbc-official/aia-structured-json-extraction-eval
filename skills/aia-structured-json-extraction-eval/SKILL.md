---
name: aia-structured-json-extraction-eval
description: >-
  Kích hoạt khi: Doanh nghiệp cần chuyển hàng nghìn email đặt hàng, tin nhắn chốt đơn hoặc hồ sơ văn bản tự do thành bản ghi JSON chuẩn để nạp vào cơ sở dữ liệu. Thiết kế hệ thống trích xuất dữ liệu có cấu trúc (Structured JSON) từ email, tin nhắn, hợp đồng hoặc ghi chú tự do bằng Structured Outputs / Pydantic Schema, kèm bộ kiểm thử đánh giá độ chính xác (Precision/Recall/F1) theo từng trường dữ liệu. Đầu ra: Định nghĩa Pydantic / JSON Schema chuẩn strict mode kèm mô tả chi tiết từng trường.
---

# Trích xuất dữ liệu JSON có cấu trúc từ văn bản tự do và kiểm định độ chính xác

> **Nhóm chuyên môn:** AI Agent, Tự động hóa & BI Dữ liệu | **Repository:** `vbc-official/aia-structured-json-extraction-eval`

## 1. Khi nào kích hoạt
- Doanh nghiệp cần chuyển hàng nghìn email đặt hàng, tin nhắn chốt đơn hoặc hồ sơ văn bản tự do thành bản ghi JSON chuẩn để nạp vào cơ sở dữ liệu.
- Prompt trích xuất hiện tại thỉnh thoảng trả về sai định dạng JSON, tự đổi tên trường (key) hoặc bịa giá trị cho những trường không có trong văn bản gốc.
- Cần nâng cấp hoặc đổi mô hình LLM nhưng chưa có bộ đo lường định lượng để biết phiên bản mới chính xác hơn hay tệ đi ở trường nào.

## 2. Căn cứ pháp lý & Chuẩn nghiệp vụ
- Kỹ thuật Constrained Decoding / Structured Outputs (JSON Schema strict mode) đảm bảo 100% đầu ra tuân thủ đúng kiểu dữ liệu và danh sách enum.
- Nguyên tắc chống suy diễn trong trích xuất (Extractive Grounding): thông tin không xuất hiện trong văn bản nguồn phải trả về null, không tự điền.
- Phương pháp đánh giá trích xuất thông tin chuẩn: Exact Match, Fuzzy/Normalized Match và Field-level Precision / Recall / F1.

## 3. Dữ liệu đầu vào cần thu thập
| Thông tin cần có | Mô tả & Yêu cầu cụ thể |
| :--- | :--- |
| **Tập mẫu văn bản thô đa dạng** | 30-100 mẫu thực tế bao gồm cả mẫu chuẩn, mẫu viết tắt, sai chính tả và mẫu thiếu thông tin. |
| **Lược đồ JSON mục tiêu (Target Schema)** | Tên từng trường, kiểu dữ liệu, mô tả ý nghĩa, giá trị enum hợp lệ và trường nào bắt buộc / cho phép null. |
| **Nhãn chuẩn (Ground Truth Dataset)** | Kết quả JSON đúng do con người gán nhãn cho tập mẫu dùng để chấm điểm tự động. |
| **Ngưỡng chấp nhận sản xuất** | Độ chính xác tối thiểu yêu cầu cho từng trường quan trọng (ví dụ: Số tiền >= 99%, Ghi chú >= 90%). |

## 4. Quy trình thực hiện từng bước
### Bước 1: Định nghĩa Schema chặt chẽ bằng Pydantic / JSON Schema
  - Thiết kế schema với kiểu dữ liệu tường minh, sử dụng Enum cho các trường phân loại cố định và Optional/Nullable cho thông tin có thể vắng mặt.
  - Viết mô tả (description) súc tích kèm 1 ví dụ định dạng ngay trong từng thuộc tính của schema (ví dụ ngày chuẩn YYYY-MM-DD).

### Bước 2: Thiết kế Prompt trích xuất có quy tắc chống bịa và chuỗi dẫn chứng
  - Hướng dẫn mô hình: 'Nếu văn bản không đề cập rõ ràng một trường, bắt buộc trả về null; tuyệt đối không suy đoán'.
  - Với các trường nhạy cảm (số tiền, điều khoản), cân nhắc thêm trường phụ `evidence_quote` trích nguyên văn đoạn chứa thông tin để dễ kiểm tra chéo.

### Bước 3: Xây dựng tầng hậu kiểm (Post-validation) bằng code thuần
  - Chạy validator kiểm tra logic chéo mà JSON Schema không bắt được (ví dụ: ngay_ket_thuc >= ngay_bat_dau, tong_tien = sum(chi_tiet)).
  - Cấu hình cơ chế tự sửa lỗi (Auto-retry with validation error feedback) tối đa 1-2 lần nếu validator báo sai logic.

### Bước 4: Xây dựng bộ kiểm thử tự động (Eval Harness) theo từng trường
  - Chạy trích xuất hàng loạt trên tập 30-100 mẫu Ground Truth và so sánh từng trường với kết quả chuẩn (chuẩn hóa chữ hoa/thường và khoảng trắng trước khi so).
  - Tính Accuracy / F1-score riêng cho từng trường dữ liệu để phát hiện chính xác trường nào đang yếu nhất.

### Bước 5: Phân tích lỗi (Error Analysis) và khóa phiên bản
  - Phân nhóm các ca sai: do văn bản quá mơ hồ, do thiếu ví dụ few-shot trong prompt hay do định nghĩa schema còn nhập nhằng.
  - Bổ sung 2-3 ví dụ biên (edge-case few-shot) vào prompt, chạy lại Eval xác nhận điểm tăng lên trước khi đưa lên production.

## 5. Công thức & Quy tắc kiểm soát
- Tỷ lệ tuân thủ Schema (Schema Compliance Rate) phải đạt 100% khi dùng Structured Outputs / Strict JSON mode.
- Quy tắc phân biệt Missing vs Zero: Không có thông tin số lượng trong văn bản -> `null`, tuyệt đối không điền `0` để tránh làm sai lệch phép tính trung bình.
- F1-Score từng trường = 2 * (Precision * Recall) / (Precision + Recall), đo riêng cho cả trường hợp có giá trị và trường hợp phải trả về `null`.

## 6. Lỗi thường gặp & Checklist nghiệm thu
### Lỗi thực tế cần tránh
- [!] Chỉ đánh giá bằng mắt 2-3 ví dụ đẹp rồi đưa vào chạy thật, đến khi gặp tin nhắn viết tắt hoặc thiếu dấu tiếng Việt thì sai hàng loạt.
- [!] Không tách phần suy luận/trích dẫn khỏi giá trị cuối cùng khiến mô hình vừa bịa vừa ép vào kiểu dữ liệu.
- [!] Thay đổi phiên bản mô hình hoặc sửa prompt nhưng không chạy lại tập Eval để kiểm tra hồi quy (Regression).

### Checklist đầu ra bắt buộc
- [ ] Định nghĩa Pydantic / JSON Schema chuẩn strict mode kèm mô tả chi tiết từng trường.
- [ ] Prompt trích xuất có bộ ví dụ Few-shot cho các tình huống biên và quy tắc trả `null`.
- [ ] Bộ kiểm thử tự động (Eval Script) xuất báo cáo Accuracy/F1 theo từng trường trên tập Ground Truth.
- [ ] Lớp Post-validation kiểm tra logic nghiệp vụ trước khi ghi vào database.
