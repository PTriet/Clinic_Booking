// clinicbooking-api/lib/mailer.js
const nodemailer = require("nodemailer");

function mustEnv(name) {
  const v = String(process.env[name] || "").trim();
  if (!v) throw new Error(`MISSING_ENV_${name}`);
  return v;
}

let cachedTransporter = null;

function buildTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const host = mustEnv("MAIL_HOST");
  const port = Number(process.env.MAIL_PORT || 587);
  const user = mustEnv("MAIL_USER");
  const pass = mustEnv("MAIL_PASS");

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 465 => true, 587 => false
    auth: { user, pass },
  });

  return cachedTransporter;
}

async function sendVerifyEmail(toEmail, verifyLink) {
  const from = mustEnv("MAIL_FROM");
  const transporter = buildTransporter();

  await transporter.sendMail({
    from,
    to: toEmail,
    subject: "Xác thực tài khoản ClinicBooking",
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.5">
        <h3>ClinicBooking</h3>
        <p>Chào bạn,</p>
        <p>Vui lòng bấm nút bên dưới để xác thực email và kích hoạt tài khoản:</p>
        <p>
          <a href="${verifyLink}"
             style="display:inline-block;padding:10px 14px;background:#1976d2;color:#fff;border-radius:8px;text-decoration:none">
            Xác thực email
          </a>
        </p>
        <p>Nếu bạn không yêu cầu tạo tài khoản, hãy bỏ qua email này.</p>
      </div>
    `,
  });
}

module.exports = { sendVerifyEmail };