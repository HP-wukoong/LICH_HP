# Nhật ký thay đổi

## 3.13.4
- Tờ lịch: nút "Về hôm nay" gọn một dòng, dải "THÁNG · NĂM · TUẦN" không còn bị đẩy xuống dòng; dòng chào tách 2 dòng (Chào buổi… / Thứ, ngày).
- Bố cục chịu được cỡ chữ lớn (tới 140%) & máy nhỏ: hàng nút tự xuống hàng cả nút thay vì bẻ chữ; lưới widget, biểu tượng, nút chi tiết ngày tự đổi số cột; ô Tết, bảng 7 ngày, danh sách vùng thời tiết, mục chọn phông gọn gàng; rút gọn vài nhãn dài.
- Thêm bài RÀ SOÁT BỐ CỤC TỰ ĐỘNG chạy mỗi lần phát hành: cả 2 kiểu trang chủ, 5 tab, 16 công cụ, mọi nhóm Cài đặt, ở khổ 360/411 px × cỡ chữ 100/140%, dùng phông rộng (như phông riêng của hãng máy) – bắt chữ xuống dòng trong nút/nhãn, tràn ngang, chữ lòi khỏi thẻ, chữ đè chữ.
- Sửa thêm theo rà soát: tên địa điểm dài đè dòng "Dự báo" ở ô thời tiết, tiêu đề tháng, tiêu đề nhóm Cài đặt, ô "Quanh bạn".

## 3.13.3
- Sửa "Thực đo" không hiện (lỗi w obs: HTTP 204 – API JSON của aviationweather không trả dữ liệu sân bay VN): đổi sang đọc thẳng bản tin METAR của NOAA theo từng trạm (3 sân bay gần nhất trong 150 km), tự giải mã giờ đo, nhiệt độ, gió, mưa/dông, mây; tối đa 1 lần / 20 phút.
- Thêm unit test giải mã METAR.

## 3.13.2
- Giọng đọc tiếng Việt chuẩn: tự dò bộ đọc có giọng Việt thật (ưu tiên Google), không còn đọc giọng Trung trên máy vivo/OPPO/Xiaomi; máy chưa có giọng Việt thì hiện hướng dẫn cài (CH Play, tải giọng Việt).
- Đọc tự nhiên hơn: 03/12/2026 → "ngày 3 tháng 12 năm 2026", ÂL → âm lịch, 14h–17h → "14 giờ đến 17 giờ", °, %, km/h, mm, T2…CN, QĐND, TP.HCM…
- Màn Lịch: tiêu đề phụ 2 dòng rõ ràng (không còn "tháng Mười – Một" khó hiểu; thống nhất tên "tháng Mười Một"); chi tiết ngày thẳng cột, canh trái, giãn dòng đủ cho dấu; Hỷ thần / Tài thần mỗi thứ một dòng; 3 nút thao tác luôn một dòng.
- "Sắp tới" không còn hiện sự kiện đã qua.
- Thẻ chi tiết ngày dùng nền mờ đặc thay kính mờ (tránh vệt nền lệch trên một số máy).

## 3.13.1
- Sửa theo ảnh thử máy thật: mưa phùn kéo dài không còn bị báo "khả năng thấp" (tính mưa từ 0,1 mm và tin mô hình chính khi khả năng ≥70%); nhận định ghi "Đang mưa phùn, kéo dài tới hết ngày / tạnh khoảng …h".
- Sửa lỗi phần thời tiết chi tiết bị vẽ đè bằng bản cũ (mất gió & số mô hình ở 24 giờ, gợi ý mưa và dòng nguồn cũ).
- Giờ nắng tự tính từ mây & mưa từng giờ; UV ghi "không có số liệu" khi nguồn không có (không hiện 0).
- Thực đo: thêm cách tìm dự phòng theo danh sách sân bay VN, bán kính 150 km; báo rõ khi không có trạm nào gần.
- Bảng theo buổi gọn hơn (Mưa %, Ít mưa, Nắng/Râm mát/Âm u + gió); mũi tên hướng gió không còn lấn chữ.

## 3.13.0
- Phông chữ: 27 phông chữ thường chia nhóm (Không chân, Hiện đại, Tròn thân thiện, Có chân) + 14 phông trang trí, đều đủ dấu tiếng Việt; xem trước ngay trong Cài đặt.
- Sửa mất dấu/cắt nét ở chữ lớn (tiêu đề, giờ, ngày âm) khi đổi phông; tự co chữ lại sau khi phông nạp xong. Có bài kiểm tra tự động cho mọi phông (không mất dấu, không cắt nét, không chữ chồng chữ).
- Cài đặt chia 7 nhóm đóng/mở: Cá nhân & gia đình · Thông báo & lịch · Giao diện · Widget · Thời tiết · Sao lưu · Ứng dụng & hỗ trợ; nhớ nhóm đang mở; tìm kiếm tự mở đúng nhóm.
- Thời tiết chi tiết, sát thực tế:
  - Đối chiếu 4 mô hình (ECMWF, GFS, ICON, JMA): chỉ báo "có mưa" khi đa số mô hình đồng ý, ghi rõ số mô hình đồng ý; 1 nguồn báo thì ghi "ít khả năng".
  - Số thực đo METAR từ trạm sân bay gần nhất, báo khi dự báo lệch nhiều so với thực đo.
  - Nhận định hôm nay (nhiệt độ, mưa lúc nào – bao nhiêu mm, nắng/râm, gió hướng – giật, UV, sương mù), bảng theo buổi Sáng/Trưa/Chiều/Tối, 24 giờ có lượng mưa – gió – độ đồng thuận.
  - Gió, nắng & không khí: gió, gió giật, mây, độ ẩm, UV, giờ nắng, tầm nhìn, mọc/lặn.
  - Quanh bạn (~20 km, 8 hướng): nơi nào mưa, lúc nào.
  - Toàn quốc theo khu vực: bản đồ nhiệt ~80 điểm (gắn tỉnh mới, có Hoàng Sa, Trường Sa) và danh sách theo 8 vùng – nhiệt độ, mưa khung giờ nào, gió; xem hôm nay/ngày mai.

## 3.12.0
- Icon Vạn Niên làm lại từ bản tách nền gốc (nét hơn, viền sạch).
- Đầu trang Hôm nay sắp xếp lại: hàng trên là thứ + tuần và các nút gọn, hàng dưới là ngày lớn trọn một dòng (không còn vỡ 3 dòng khi chữ to).
- Phông chữ (Cài đặt › Giao diện): chọn phông chữ thường (Hệ thống, Roboto, Be Vietnam Pro) và phông trang trí cho ngày lớn, số lớn, tiêu đề (Playfair, Dancing Script, Great Vibes, Pacifico, Lobster, Charm…), đủ dấu tiếng Việt.
- Thêm phông từ máy (.ttf/.otf): dùng được SVN-Sunflora, 1FTV, Hatton, Pecita… mà bạn có.

## 3.11.0
- Icon mới “Vạn Niên”: cuộn thư pháp trên nền đỏ son, có bản đơn sắc cho giao diện icon theo chủ đề (Android 13+).
- Biểu tượng app (Cài đặt › Giao diện): chọn mẫu Vạn Niên / Cổ điển hoặc ảnh của bạn (tự cắt vuông, xoay đúng chiều), đặt tên tùy ý rồi đặt ra màn hình chính.
- Lượt tải app (Cài đặt › Cộng đồng): tổng lượt tải và theo từng phiên bản, lấy từ trang phát hành.
- Hòm thư góp ý: viết góp ý / báo lỗi / ý tưởng (tự kèm đời máy, phiên bản, nhật ký lỗi nếu muốn), gửi lên Hòm thư hoặc qua Zalo/Email; xem các góp ý, trạng thái xử lý và phản hồi.

## 3.10.3
- Sửa lỗi nghiêm trọng: widget ngoài màn hình chính không cập nhật (lỗi "gio render: StackOverflowError" trong Báo lỗi). Hàm gửi hình widget tự gọi lại chính nó thay vì gửi lên launcher – ảnh hưởng mọi widget từ bản 3.10.0.
- Test máy ảo giờ kiểm tra cả nhật ký lỗi của app sau khi ghim widget để lỗi kiểu này không lọt nữa.

## 3.10.2
- Sửa lag: bỏ hiệu ứng nền chạy liên tục làm kính mờ phải vẽ lại mỗi khung hình; tắt kính mờ lồng nhau trong màn công cụ và bảng nhắc (nhìn như cũ).
- Đồng hồ trang chủ không còn ghi lại chữ và co chữ mỗi giây; ngừng hẹn giờ khi app ở nền.
- Widget vẽ trên luồng nền riêng (không còn chặn app khi mở lại / đổi sáng-tối, không chặn launcher khi đổi cỡ, bấm tháng trước/sau); gộp các lần vẽ dồn dập.
- Sao lưu tự động lúc nửa đêm chạy nền thay vì luồng chính.
- WebView tạm dừng khi rời app: đỡ tốn pin, không nóng máy.

## 3.10.1
- Hạn niên (bát hạn) theo tuổi mụ & giới trong Sao hạn năm: Huỳnh Tuyền, Tam Kheo, Ngũ Mộ, Thiên Tinh, Toán Tận, Thiên La, Địa Võng, Diêm Vương.
- Ngày kỵ thêm Thụ Tử (Thọ Tử), Sát Chủ Dương, Sát Chủ Âm (theo tháng âm & chi ngày) trong chi tiết ngày.

## 3.10.0
**Widget – sửa lỗi nghiêm trọng, viết lại toàn bộ**
- Sửa: thêm widget từ trong app bị màn hình chính gỡ ngay (màn tùy chỉnh trả về "hủy"); nay widget luôn được giữ, tùy chỉnh là tùy chọn. Máy không cho app tự thêm (vivo, OPPO, Xiaomi) có hướng dẫn thêm tay + nút mở quyền "Lối tắt màn hình chính".
- Sửa: widget "Tổng hợp + Châm ngôn" và widget bản đồ bị mất mã vẽ (từ bản gốc) nên không hiện; mục "Sắp tới" luôn trống – đã viết lại phần lấy sự kiện (lịch máy, ngày lễ, mùng 1 – rằm, nhắc việc, ngày giỗ).
- Bộ vẽ widget mới: mỗi widget vẽ thành ảnh đúng kích thước thật của ô, không phụ thuộc cỡ chữ hệ thống → không còn bị cắt chữ; tự co giãn khi đổi kích thước; có chế độ sáng/tối, độ trong suốt, 6 màu chủ đạo.
- Widget "Bản đồ" đổi thành **Thời tiết 5×3** (theo giờ + các ngày tới), widget "Nghệ thuật" đổi thành **Lịch tháng** (âm lịch, ngày lễ, chấm ngày giỗ/nhắc việc, ‹ › đổi tháng).
- Màn tùy chỉnh widget mới: ảnh xem trước vẽ bằng chính bộ vẽ widget, đúng như trên màn hình chính.
- Mỗi bản phát hành được thử tự động trên máy ảo Android 14: vẽ 128 ảnh widget, thử ghim widget ra màn hình chính, kiểm tra crash.

**Sao lưu & nhắc việc**
- **Sao lưu tự động** hằng ngày / hằng tuần vào Tải về › LichViet (giữ 6 bản), "Sao lưu ngay", "Khôi phục từ file…" khi đổi máy.
- **Thử nhắc sau 1 phút** + hướng dẫn chạy nền cho vivo/OPPO/Xiaomi, nút mở quyền tự khởi động.
- **Nhắc lễ Tết cổ truyền** trước 1 ngày: ông Táo, Tất niên, Hàn thực, Giỗ Tổ, Phật đản, Đoan ngọ, Vu Lan, Trung thu, Rằm tháng Giêng, Hạ nguyên.
- Thẻ **Sắp đến** trên trang chủ: đếm ngược mùng 1/rằm, ngày giỗ, nhắc việc, ngày lễ gần nhất.

**Lịch pháp**
- Tiết khí có thời điểm bắt đầu (giờ VN) và tiết kế tiếp.
- Giờ hoàng đạo / hắc đạo đủ 12 sao (Thanh Long, Minh Đường…), đánh dấu giờ xung ngày và xung tuổi bạn.
- Ngày lễ mở rộng theo nhóm bật/tắt: ngày truyền thống Việt Nam, ngày quốc tế (có Ngày của Mẹ/Cha), Phật giáo (âm lịch), Công giáo (có Phục Sinh tính theo năm).

**Gia lễ**
- **Phả hệ gia đình**: cây nhiều đời (cha, mẹ, vợ/chồng), ngày mất nhập dương lịch tự đổi âm và tự ghi vào Sổ giỗ; in PDF A4.
- **Gửi / nhập file gia đình** (sổ giỗ + phả hệ) cho người thân qua Zalo… – không qua máy chủ.
- Văn khấn in kiểu **sớ trang trọng** (khung viền, ngày âm lịch, chữ ký tín chủ).

**Tiện ích**
- **Tìm kiếm chung**: "giỗ bố", "rằm tháng 7", "20/11", "15/8 âm", "tuổi 1990", "làm nhà", "sao lưu"…
- **Hướng dẫn lần đầu** (nhập ngày sinh dương lịch), **chế độ người lớn tuổi** (chữ to, nút to, tắt hiệu ứng), **đọc thành tiếng** thông tin ngày và văn khấn.
- Dọn mã: bỏ 3 bộ vẽ dịch ngược lỗi, 9 layout widget cũ, 2 thư viện bản đồ không dùng.

## 3.9.0
- Sửa: các ô ngày lễ (chấm đỏ) trên bảng Lịch bị lệch, co nhỏ (xung đột kiểu chữ từ bản 3.8.0).
- **Chi tiết ngày** khi chọn một ngày trên Lịch: sao Nhị thập bát tú (tốt/xấu, nên – kỵ), hướng Hỷ thần – Tài thần, ngày kỵ (Tam Nương, Nguyệt Kỵ, Dương Công Kỵ Nhật), giờ xuất hành Lý Thuần Phong 12 giờ. Trang Hôm nay cũng hiện sao, hướng xuất hành, ngày kỵ.
- **Lối tắt từ ngày đang chọn**: ＋ Nhắc việc, 🕯️ Ghi ngày giỗ, 🙏 Văn khấn – tự điền sẵn ngày âm.
- **In / lưu PDF khổ A4**: văn khấn (đã điền tên, ngày) và Sổ giỗ gia đình (bảng theo bên Nội / Ngoại).
- **Widget mới "Ngày giỗ sắp tới"** (3×2): 3 ngày giỗ gần nhất, đếm ngược, chạm mở Sổ giỗ.
- Gọn lại: "Xem ngày tốt theo việc" và "Văn khấn" chuyển hẳn vào tab Gia lễ; ngày giỗ trong Nhắc việc có nhãn 🕯️, chạm mở Sổ giỗ; Cài đặt chia 5 nhóm (Hồ sơ · Thông báo · Thời tiết · Giao diện & widget · Dữ liệu & ứng dụng).

## 3.8.2
- **Nhập ngày dương lịch, app tự đổi sang âm lịch** ở mọi chỗ cần ngày/năm âm: Sổ giỗ (ngày mất), Nhắc việc, năm sinh trong các công cụ Gia lễ (tuổi làm nhà, hợp tuổi, sao hạn, hướng, xông đất), ngày sinh/dự sinh khi đặt tên con. Người sinh tháng 1–2 trước Tết được tự tính đúng năm âm (VD: 20/01/1991 → Canh Ngọ 1990); ngày mất rơi vào tháng nhuận có ghi chú cúng theo tháng thường.
- Sao Thủy Diệu xếp lại mức "trung" (trước đây ghi "tốt") cho khớp cách xếp phổ biến.

## 3.8.1
- **Gia lễ › Đặt tên con**: gợi ý tên Hán Việt hợp mệnh nạp âm năm sinh của bé (ưu tiên hành sinh mệnh bé, không khắc mệnh bố mẹ), kèm 3 tên đệm hợp hành và hài hòa thanh bằng – trắc; lọc theo chữ cái đầu hoặc nghĩa; lưu tên thích.

## 3.8.0
- **Tab mới "Gia lễ"** với 14 công cụ:
  - **Sổ giỗ gia tộc**: bên Nội / Ngoại / riêng, vai vế, năm mất; tự đổi sang ngày dương mỗi năm, nhắc trước 1 ngày (cáo giỗ); bấm là mở văn khấn giỗ / cáo giỗ đã điền sẵn "Hiển khảo…, Hiển tỷ…"; gửi sổ giỗ cho người thân.
  - **Tuổi làm nhà**: Kim Lâu, Hoang Ốc, Tam Tai; các năm tự đủ tuổi; gợi ý người cho mượn tuổi và 5 bước mượn tuổi.
  - **Hợp tuổi vợ chồng** (nạp âm, thiên can, địa chi, cung phi – thang 10 điểm) và **tháng cưới** Đại lợi / Tiểu lợi theo tuổi cô dâu, Kim Lâu cưới.
  - **Sao hạn năm**: sao chiếu mệnh (Cửu diệu), Tam Tai, Kim Lâu, Thái tuế, màu hợp – kỵ mệnh.
  - **Hướng hợp tuổi** (Bát trạch): 4 hướng tốt – 4 hướng xấu, cách đặt cửa, bếp, bàn thờ, giường.
  - **La bàn 24 sơn** dùng cảm biến của máy (có nhập độ tay), cho biết sơn, tọa – hướng và hướng đó hợp tuổi không.
  - **Thước Lỗ Ban** 52,2 / 42,9 / 38,8 cm, gợi ý kích thước tốt gần nhất.
  - **Tuổi xông đất** Tết, **Sắm lễ** (danh sách tích chọn), **Sổ hiếu hỷ** (đi – nhận, cộng tiền), **Xưng hô họ hàng** 3 miền, **Nhịp sinh học**.
- **Văn khấn** thêm: Cáo giỗ, Thần Tài – Thổ Địa, Nhập trạch, Khai trương, Động thổ, Đầy tháng, Rằm tháng Bảy.
- Sao lưu & khôi phục gồm cả dữ liệu Gia lễ.

## 3.7.2
- Châm ngôn của tôi: **dán nhanh cả danh sách** – app tự lấy phần trong ngoặc kép, bỏ gạch đầu dòng, tiêu đề, câu trùng; câu chữ Hán thì lấy bản dịch trong ngoặc; tự gắn tên tác giả bạn nhập.

## 3.7.1
- **Châm ngôn của tôi** (Cài đặt): tự nhập câu yêu thích, mỗi dòng "Câu — Tác giả"; chọn trộn với kho của app hoặc chỉ hiện câu của mình. Câu hiện trên tờ lịch, widget, ảnh chia sẻ; có trong sao lưu.
- Giản lược tục ngữ trong kho châm ngôn (còn 2 câu).

## 3.7.0
- **Châm ngôn mới, có tác giả và nguồn**: Bác Hồ, Đại tướng Võ Nguyên Giáp, Binh pháp Tôn Tử, cổ nhân phương Đông và Việt Nam, vĩ nhân thế giới, góc tích cực. Vuốt lật tờ lịch thì châm ngôn đổi theo ngày.
- **Widget mới "Tờ lịch xé"** (3×3): ngày âm lớn, ‹ › để lật ngày ngay trên màn hình chính, chạm mở lịch đúng ngày đó; sang ngày mới tự về hôm nay; có màu ban đêm.
- **Xem ngày tốt theo việc**: cưới hỏi, động thổ, nhập trạch, khai trương, xuất hành, mua xe, ký hợp đồng, cầu an – gợi ý các ngày tốt trong tháng theo tuổi.
- **Gia đình nhiều hồ sơ tuổi**: thêm vợ/chồng, con, bố mẹ; thẻ tuổi trên trang chủ chọn được người để xem.
- **Chia sẻ tờ lịch thành ảnh** (nút chia sẻ ở trang chủ) – gửi Zalo, Facebook…
- **Đưa nhắc việc âm lịch vào Google Lịch / lịch máy**: xuất file .ics cho 10 năm tới (đã đổi sang ngày dương, có báo trước).
- **Văn khấn**: Mùng 1 & Rằm, ngày giỗ, ông Công ông Táo, Giao thừa – tự điền ngày âm lịch, can chi, tên và địa chỉ tín chủ; gửi/sao chép được.
- Thời tiết trên trang chủ đổi theo ngày đang lật (trong 7 ngày dự báo).
- Cỡ chữ lớn (115–130%): số ngày, giờ, nhiệt độ tự co cho vừa, không bị cắt.
- Nhắc việc dùng báo thức chính xác, kèm hướng dẫn tắt tối ưu pin trên vivo; "báo bù" chỉ khi thật sự bị lỡ.
- Sắp xếp trang chủ thêm cách dùng nút ↑↓ trong Cài đặt (ngoài nhấn giữ & kéo).

## 3.6.3
- **Tự kiểm tra cập nhật mỗi khi mở app** (và khi quay lại app từ nền; hỏi GitHub tối đa 30 phút/lần). Có bản mới thì **tự bật bảng "Cập nhật ngay"** – bấm là tải, kiểm tra chữ ký và cài.
- Nút **"Để sau"**: tạm không nhắc lại phiên bản đó trong 12 giờ (vẫn còn banner trên trang chủ để cập nhật bất cứ lúc nào).

## 3.6.2
- Vuốt lật tờ lịch: **thẻ tốt/xấu theo tuổi** và **bảng thông tin ngày** (can chi, tiết khí, giờ hoàng đạo, sự kiện) tính lại theo đúng ngày đang xem, có dòng "Đang xem …". Bấm "Chi tiết" mở phân tích của ngày đó và 14 ngày tiếp theo. Về hôm nay thì tự trở lại.

## 3.6.1
- Trang chủ kiểu Tờ lịch xé: **ngày âm lịch lên ô số lớn** phía trên (kèm "Tháng … · Âm lịch"), **ngày dương lịch xuống ô nhỏ** bên dưới. Các phần khác giữ nguyên.

## 3.6.0
- **Phát hành tự động**: mỗi phiên bản mới đẩy lên GitHub được tự kiểm thử, build, ký và tạo Release kèm APK.
- **Tự báo bản mới**: app kiểm tra khi mở (vài giờ một lần) và chạy nền mỗi ngày; có bản mới thì hiện thông báo – chạm vào là mở thẳng bảng cập nhật, bấm "Cập nhật ngay" để tải và cài.
- Kênh thông báo riêng "Bản cập nhật" (tắt được trong cài đặt thông báo của Android).

## 3.5.1
- Sửa: mục **Lịch** ở thanh dưới luôn mở ra ngày hôm nay (trước đây còn giữ tháng đã xem lần trước, vd. tháng Tết).
- Bấm vào **tờ lịch** ở trang chủ (kiểu Tờ lịch xé) mở bảng lịch đúng ngày đang hiện trên tờ lịch (kể cả khi đã vuốt sang ngày khác). Vuốt để lật thì không mở.
- Chỉ bấm mục **Tết Đinh Mùi** mới chuyển tới ngày Tết.
- Mở lại app: bảng lịch tự về hôm nay.

## 3.5.0
- **Tờ lịch xé: vuốt để lật ngày** – vuốt trái sang ngày sau, vuốt phải về ngày trước, có hiệu ứng xé tờ lịch. Hiện "Ngày mai/Hôm qua", ngày lễ của ngày đang xem; nút "Về hôm nay" trên gáy lịch. Mở lại app tự về hôm nay.
- **Cập nhật ngay trong app**: tải bản mới, kiểm tra đúng app – mới hơn – cùng chữ ký, rồi nhờ Android cài đè (giữ dữ liệu). Lần đầu Android sẽ hỏi quyền "Cài ứng dụng không rõ nguồn" cho Lịch Việt.
- **Sửa kiểm tra cập nhật**: trước đây repo chưa có bản phát hành (GitHub trả 404) bị báo nhầm là "không có mạng". Nay phân biệt rõ: không có mạng / chưa có bản phát hành / GitHub lỗi; tự dùng đường dự phòng khi API GitHub giới hạn lượt gọi (hay gặp với mạng di động dùng chung IP).
- **Nút & hiệu ứng anime** (Sakuga VFX, MIT): nút viền mực, bóng lệch, nhấn nén – thả bật nảy; hiệu ứng nổ, mây, chém, chữ ドン!/シュッ… theo từng loại nút; thanh tiến trình mây giông khi tải bản cập nhật. Bật/tắt ở Cài đặt › Trang chủ; tự tắt khi máy tiết kiệm pin.

## 3.4.0
- **Hai kiểu trang chủ**: *Kính lỏng* (A) và *Tờ lịch xé* (B: giấy kem, gáy đỏ, số ngày lớn, can chi, tiết khí, hoàng đạo/hắc đạo, châm ngôn mỗi ngày). Nút ⇆ trên trang chủ để hoán đổi; cũng chọn được trong Cài đặt › Trang chủ.
- **Tự sắp xếp trang chủ**: nhấn giữ một mục ~0,4 giây rồi kéo tới chỗ muốn đặt (có rung nhẹ, tự cuộn khi kéo gần mép). Mỗi kiểu nhớ thứ tự riêng; có nút "Đặt lại thứ tự mặc định". Bố cục được đưa vào sao lưu/khôi phục.
- **Icon mới "Tờ lịch xé"** (adaptive icon, có lớp đơn sắc cho icon theo chủ đề Android 13+).
- Kiểu B đổi tông màu toàn app sang đỏ – kem (sáng) / nâu trầm (tối).

## 3.3.0
**Bản đầu tiên phát hành từ mã nguồn trên GitHub, gộp lộ trình 3.1 – 3.3.**

Cập nhật & phát hành
- App tự kiểm tra bản mới trên GitHub Releases (tối đa 1 lần/ngày), có nút "Tải về". Cài đặt › Cập nhật ứng dụng để kiểm tra ngay.
- Mã nguồn đầy đủ (Gradle), GitHub Actions tự kiểm thử, build và ký APK mỗi khi gắn tag `v*`.

Pin & hiệu năng
- Cập nhật thời tiết nền dùng JobScheduler, chỉ chạy khi có mạng (thay báo thức lặp).
- Bỏ quyền "vị trí mọi lúc". Thêm chế độ **vị trí cố định** (tìm theo tên tỉnh/xã), không cần GPS.
- Chế độ tiết kiệm pin của máy: tự tắt hiệu ứng kính mờ và chuyển động.
- Thời tiết đã lưu hiện nhãn "Dữ liệu cũ" khi quá 3 giờ chưa cập nhật.

Tính năng mới
- **Nhắc việc âm lịch**: giỗ, sinh nhật âm…, lặp hằng năm/hằng tháng, báo trước 1/3/7 ngày. Ngày 30 ở tháng thiếu sẽ nhắc vào ngày 29; bỏ qua tháng nhuận.
- Nhắc mùng 1, rằm (bật/tắt), chọn giờ nhắc mỗi ngày.
- **Cảnh báo thời tiết**: sắp mưa trong 2 giờ tới, nắng nóng ≥ 37°C, UV cực cao.
- **Đổi ngày âm ↔ dương** (có tháng nhuận) và **đếm ngược Tết**.
- Widget mới mặc định kiểu kính mờ (Liquid Glass) và nhớ kiểu bạn chọn gần nhất.
- **Sao lưu / khôi phục** cài đặt (gửi qua Zalo, Drive, email…).
- Chọn **cỡ chữ** trong app (Nhỏ / Vừa / Lớn / Rất lớn).

Chất lượng
- Nhật ký lỗi lưu trên máy (app văng, lỗi giao diện), có nút gửi cho người hỗ trợ.
- Kiểm tra dữ liệu đầu vào (ngày sinh, nguồn dự báo, nhắc việc, sao lưu).
- Bộ kiểm thử tự động: âm lịch Java ↔ JS từng ngày 1900–2100, Tết các năm, quy tắc nhắc việc, giao diện.

## 3.0
- Giao diện Liquid Glass, tràn viền, tối ưu cho vivo X200 Pro mini.
- Vá bảo mật (tắt debuggable, khóa điều hướng WebView), tự phục hồi khi WebView bị tắt.
- Widget đổi ngày đúng nửa đêm kể cả khi máy ngủ, tự chạy lại sau khởi động.
- Sửa nút Back, vuốt lịch, chu kỳ cập nhật thời tiết, lỗi dữ liệu thiếu.

## 2.16
- Bản gốc.
