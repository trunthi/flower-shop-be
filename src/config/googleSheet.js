const { google } = require('googleapis');
require('dotenv').config();

const configureGoogleSheets = () => {
    try {
        // Sử dụng trực tiếp thông tin từ biến môi trường
        // Tạo JWT (JSON Web Token) cho xác thực
        const auth = new google.auth.JWT({
            email: process.env.GOOGLE_CLIENT_EMAIL,
            key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });

        const sheets = google.sheets({
            version: 'v4',
            auth
        });

        return sheets;
    } catch (error) {
        console.error('Lỗi cấu hình Google Sheets:', error);
        throw error;
    }
};

module.exports = { configureGoogleSheets };
