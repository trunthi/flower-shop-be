const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');

// Route để lấy tất cả sản phẩm
router.get('/products', productController.getAllProducts);

// Route để lấy sản phẩm theo ID (Lưu ý: đặt sau các routes cụ thể hơn để tránh xung đột)
router.get('/products/:id', productController.getProductById);

// Route để lấy tất cả danh mục
router.get('/categories', productController.getAllCategories);

// Route để lấy sản phẩm theo danh mục
router.get('/categories/:categoryId/products', productController.getByCategoryId);

// Route để lấy sản phẩm đang giảm giá
router.get('/sale', productController.getSaleProducts);

// Route để tìm kiếm sản phẩm theo từ khóa
router.get('/search', productController.getProductsByQuery);


module.exports = router;
