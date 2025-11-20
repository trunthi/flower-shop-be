const sheetService = require('../services/sheetService');
const { getProductsByCategoryId } = require('../services/sheetService');
const nodemailer = require('nodemailer');
const axios = require('axios');


// Hàm tiện ích để định dạng ngày tháng và các trường khác trước khi trả về JSON
const formatProductData = (product) => {
    const formatted = { ...product };

    // Định dạng ngày tháng với độ chính xác cao
    if (formatted.createAt && formatted.createAt instanceof Date) {
        // Giữ nguyên giờ, phút, giây từ Google Sheets
        formatted.createAt = formatted.createAt.toISOString();
    }

    if (formatted.updatedAt && formatted.updatedAt instanceof Date) {
        // Giữ nguyên giờ, phút, giây từ Google Sheets
        formatted.updatedAt = formatted.updatedAt.toISOString();
    }


    return formatted;
};

// Controller để lấy tất cả sản phẩm
const getAllProducts = async (req, res) => {
    try {
        const products = await sheetService.getAllProducts();
        const formattedProducts = products.map(formatProductData);
        res.status(200).json({
            success: true,
            count: formattedProducts.length,
            data: formattedProducts
        });
    } catch (error) {
        console.error('Error getting all products:', error);
        res.status(500).json({
            success: false,
            message: 'Không thể lấy dữ liệu sản phẩm',
            error: error.message
        });
    }
};

// Controller để lấy sản phẩm theo ID
const getProductById = async (req, res) => {
    try {
        const product = await sheetService.getProductById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: `Không tìm thấy sản phẩm với ID: ${req.params.id}`
            });
        }

        res.status(200).json({
            success: true,
            data: formatProductData(product)
        });
    } catch (error) {
        console.error('Error getting product by ID:', error);
        res.status(500).json({
            success: false,
            message: 'Không thể lấy thông tin sản phẩm',
            error: error.message
        });
    }
};



// Controller để lấy tất cả danh mục
const getAllCategories = async (req, res) => {
    try {
        const categories = await sheetService.getAllCategories();

        res.status(200).json({
            success: true,
            count: categories.length,
            data: categories
        });
    } catch (error) {
        console.error('Error getting all categories:', error);
        res.status(500).json({
            success: false,
            message: 'Không thể lấy danh sách danh mục',
            error: error.message
        });
    }
};
const getByCategoryId = async (req, res) => {
    try {
        const categoryId = req.params.categoryId;
        const products = await getProductsByCategoryId(categoryId);
        return res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });
    } catch (error) {
        console.error('Lỗi getByCategoryId:', error);
        return res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};
const getSaleProducts = async (req, res) => {
    try {
        const products = await sheetService.getSaleProducts();
        const formattedProducts = products.map(formatProductData);

        res.status(200).json({
            success: true,
            count: formattedProducts.length,
            data: formattedProducts
        });
    } catch (error) {
        console.error('Error getting sale products:', error);
        res.status(500).json({
            success: false,
            message: 'Không thể lấy danh sách sản phẩm giảm giá',
            error: error.message
        });
    }
};
const getProductsByQuery = async (req, res) => {
    try {
        const query = req.query.q;
        const products = await sheetService.getProductsByQuery(query);
        const formattedProducts = products.map(formatProductData);
        res.status(200).json({
            success: true,
            count: formattedProducts.length,
            data: formattedProducts
        });
    }
    catch (error) {
        console.error('Error getting products by query:', error);
        res.status(500).json({
            success: false,
            message: 'Không thể lấy dữ liệu sản phẩm',
            error: error.message
        });
    }
};




module.exports = {
    getAllProducts,
    getProductById,
    getAllCategories,
    getSaleProducts,
    getByCategoryId,
    getProductsByQuery,
};
