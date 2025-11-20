const transporter = require('../config/transporter');
const axios = require('axios');
require('dotenv').config();



const sendContactConfirmation = async (contactData) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.ADMIN_EMAIL,
            subject: 'Thông Báo: Yêu Cầu Tư Vấn Mới',
            html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border-radius: 15px; background: linear-gradient(145deg, #ffffff, #f0f0f0); box-shadow: 0 10px 30px rgba(0,0,0,0.1);">
            <div style="text-align: center; padding: 25px 0; background: linear-gradient(135deg, #28a745, #20c997); border-radius: 10px; margin-bottom: 25px;">
                <h1 style="color: #fff; margin: 0; font-size: 28px; text-shadow: 2px 2px 4px rgba(0,0,0,0.2);">✨ Yêu Cầu Tư Vấn Mới ✨</h1>
            </div>
            
            <div style="padding: 25px; background-color: #fff; border-radius: 12px; box-shadow: 0 5px 15px rgba(0,0,0,0.05); margin-top: 20px;">
                <div style="border-left: 4px solid #28a745; padding-left: 15px; margin: 15px 0;">
                    <p style="margin: 12px 0; font-size: 16px;">
                        <strong style="color: #2d3436; display: inline-block; width: 140px;">Mã Sản Phẩm:</strong>
                        <span style="color: #28a745; font-weight: 500;">#${contactData.id}</span>
                    </p>
                    <p style="margin: 12px 0; font-size: 16px;">
                        <strong style="color: #2d3436; display: inline-block; width: 140px;">Sản Phẩm:</strong>
                        <span style="color: #2d3436;">${contactData.productName || 'Chưa chọn sản phẩm'}</span>
                    </p>
                    <p style="margin: 12px 0; font-size: 16px;">
                        <strong style="color: #2d3436; display: inline-block; width: 140px;">Số Điện Thoại:</strong>
                        <span style="color: #e17055; font-weight: 500;">${contactData.phone}</span>
                    </p>
                    <p style="margin: 12px 0; font-size: 16px;">
                        <strong style="color: #2d3436; display: inline-block; width: 140px;">Thời Gian:</strong>
                        <span style="color: #2d3436;">${new Date(contactData.createdAt).toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh'
            })}</span>
                    </p>
                </div>
            </div>

            <div style="text-align: center; margin-top: 25px; padding: 20px; background: linear-gradient(145deg, #f8f9fa, #e9ecef); border-radius: 12px; border: 1px solid #dee2e6;">
                <p style="color: #2d3436; margin: 0; font-size: 16px; font-weight: 500;">
                    🔔 Vui lòng liên hệ với khách hàng trong thời gian sớm nhất!
                </p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px dashed #dee2e6;">
                <img src="https://your-logo-url.com/logo.png" alt="Flora Shop" style="width: 100px; margin-bottom: 10px;">
                <p style="color: #a0a0a0; margin: 5px 0; font-size: 13px;">Email này được gửi tự động từ hệ thống Flora Shop</p>
                <div style="margin-top: 15px;">
                    <a href="#" style="color: #28a745; text-decoration: none; margin: 0 10px;">Website</a>
                    <a href="#" style="color: #28a745; text-decoration: none; margin: 0 10px;">Facebook</a>
                    <a href="#" style="color: #28a745; text-decoration: none; margin: 0 10px;">Instagram</a>
                </div>
            </div>
        </div>
    `
        };

        await transporter.sendMail(mailOptions);
        console.log('Contact confirmation email sent successfully');
    } catch (error) {
        console.error('Error sending email:', error);
        throw new Error('Failed to send confirmation email');
    }
};



module.exports = {
    sendContactConfirmation,
};