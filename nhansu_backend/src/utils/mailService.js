const Brevo = require("@getbrevo/brevo");

// Khởi tạo ApiClient và set API key
const defaultClient = Brevo.ApiClient.instance;
// Configure API key authorization: api-key
const apiKey = defaultClient.authentications['api-key'];
apiKey.apiKey = process.env.BREVO_API_KEY;

// Tạo client sau khi đã set API key
const client = new Brevo.TransactionalEmailsApi();

// Hàm gửi mail
exports.sendMail = async (to, subject, html) => {
  try {
    const sendSmtpEmail = new Brevo.SendSmtpEmail();
    sendSmtpEmail.subject = subject;
    sendSmtpEmail.htmlContent = html;
    sendSmtpEmail.sender = { name: "Hệ thống Quản lý Nhân Sự", email: "lecongdatd36@gmail.com" };
    sendSmtpEmail.to = [{ email: to }];

    const response = await client.sendTransacEmail(sendSmtpEmail);
    console.log("📨 Đã gửi mail qua API thành công:", response.messageId || response);
  } catch (error) {
    console.error("❌ Lỗi gửi mail qua API:", error.response?.text || error.message);
  }
};
