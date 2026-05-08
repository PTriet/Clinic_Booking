🏥 Web Đặt Lịch Phòng Khám

Hệ thống đặt lịch khám bệnh trực tuyến — bao gồm Web quản lý (Admin & Bác sĩ) và Ứng dụng di động (Bệnh nhân)


📌 Mô tả dự án
Web Đặt Lịch Phòng Khám là một hệ thống quản lý và đặt lịch khám bệnh hoàn chỉnh, gồm hai nền tảng:

Web Admin/Doctor — Giao diện quản trị dành cho Admin và Bác sĩ, xây dựng bằng React.js.
Mobile App (Android) — Ứng dụng dành cho bệnh nhân đặt lịch khám, xây dựng bằng Kotlin + Jetpack Compose.

Hệ thống sử dụng Firebase làm nền tảng xác thực và cơ sở dữ liệu thời gian thực, kết hợp Node.js/Express làm backend REST API.

🧑‍💻 Thành viên
Nguyễn Phan Triết Full-stack (Cá nhân)

⚙️ Tech Stack
🌐 Frontend Web (Admin & Doctor Dashboard)

HTML, SCSS, React.js, Bootstrap
React Router DOM — điều hướng SPA
Firebase SDK (Auth, Firestore) — xác thực và dữ liệu real-time
Material UI Icons

🖥️ Backend (REST API)

Node.js, Express.js
Firebase Admin SDK — xác thực token, quản lý user
Nodemailer — gửi email xác thực & thông báo
Firestore (NoSQL) — lưu trữ dữ liệu

📱 Mobile App (Android — Bệnh nhân)

Kotlin, Jetpack Compose
Firebase Auth + Firestore
Retrofit / OkHttp — gọi REST API
ViewModel + StateFlow — quản lý trạng thái UI
Jetpack Navigation Compose — điều hướng màn hình
DataStore Preferences — lưu cài đặt cục bộ (dark mode)

🗄️ Database

Firebase Firestore (NoSQL, real-time)


✨ Tính năng chính
👤 Bệnh nhân (Mobile App)

Đăng ký / Đăng nhập bằng Email — yêu cầu xác thực email
Quên mật khẩu & đặt lại mật khẩu qua deep link
Xem danh sách bác sĩ theo chuyên khoa
Xem lịch làm việc của bác sĩ theo tuần
Kiểm tra khung giờ trống / đã đặt / khóa theo ngày
Đặt lịch hẹn với bác sĩ (chống trùng slot)
Xem lịch sử đặt lịch & đặt lại nhanh
Nhận thông báo real-time (xác nhận / hủy lịch)
Chỉnh sửa thông tin cá nhân & đổi mật khẩu
Hỗ trợ Dark Mode

🩺 Bác sĩ (Web Dashboard)

Đăng nhập bảo mật (JWT + Firebase ID Token)
Xem danh sách lịch hẹn theo ngày / trạng thái
Xác nhận hoặc hủy lịch hẹn (tự động gửi thông báo đến bệnh nhân)
Xem lịch làm việc theo tuần của chính mình
Tìm kiếm bệnh nhân theo tên / email / mã bệnh nhân
Chỉnh sửa thông tin cá nhân & đổi mật khẩu

🔧 Admin (Web Dashboard)

Tạo tài khoản Bác sĩ / Admin (tự động gửi email xác thực)
Quản lý danh sách bác sĩ (xem, xóa)
Quản lý danh sách người dùng
Quản lý kế hoạch khám theo tuần:

Gán ca sáng / ca chiều thủ công cho từng ngày
Random lịch tuần tự động theo bác sĩ hiện có



