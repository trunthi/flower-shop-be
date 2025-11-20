const sheetService = require('../services/sheetService');

// Hàm tiện ích để định dạng dữ liệu review trước khi trả về JSON
const formatReviewData = (review) => {
    const formatted = { ...review };

    // Định dạng ngày tháng nếu có
    if (formatted.createdAt && formatted.createdAt instanceof Date) {
        formatted.createdAt = formatted.createdAt.toISOString();
    }

    if (formatted.updatedAt && formatted.updatedAt instanceof Date) {
        formatted.updatedAt = formatted.updatedAt.toISOString();
    }

    return formatted;
};


// Controller để tạo contact mới
const createContact = async (req, res) => {
    try {
        const { productId, productName, phone } = req.body;

        // Validation
        if (!productId || !productName || !phone) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ thông tin: productId, productName và phone'
            });
        }

        // Validate phone number format (basic Vietnamese phone number validation)
        const phoneRegex = /^(\+84|84|0)(3|5|7|8|9)[0-9]{8}$/;
        if (!phoneRegex.test(phone.replace(/\s/g, ''))) {
            return res.status(400).json({
                success: false,
                message: 'Số điện thoại không đúng định dạng'
            });
        }

        const contactData = {
            productId: productId.trim(),
            productName: productName.trim(),
            phone: phone.trim()
        };

        const newContact = await sheetService.createContact(contactData);


        res.status(201).json({
            success: true,
            message: 'Tạo contact thành công',
            data: formatReviewData(newContact)
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Không thể tạo contact',
            error: error.message
        });
    }
};


module.exports = {
    createContact,
};