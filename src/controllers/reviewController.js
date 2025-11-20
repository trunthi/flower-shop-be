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


// Controller để tạo review mới
const createReview = async (req, res) => {
    try {
        const { name, phone, comment } = req.body;

        // Validation
        if (!name || !phone || !comment) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ thông tin: tên, số điện thoại và comment'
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

        const reviewData = {
            name: name.trim(),
            phone: phone.trim(),
            comment: comment.trim()
        };

        const newReview = await sheetService.createReview(reviewData);

        res.status(201).json({
            success: true,
            message: 'Tạo review thành công',
            data: formatReviewData(newReview)
        });
    } catch (error) {
        console.error('Error creating review:', error);
        res.status(500).json({
            success: false,
            message: 'Không thể tạo review',
            error: error.message
        });
    }
};


module.exports = {
    createReview,
};