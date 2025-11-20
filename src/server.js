const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const productRoutes = require('./routes/productRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const contactRoutes = require('./routes/contactRoutes');


// Load biến môi trường
dotenv.config();

// Khởi tạo Express
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Route chính
app.get('/', (req, res) => {
    res.send('Flower Shop API is running...');
});

// Sử dụng routes
app.use('/api', productRoutes);
app.use('/api', reviewRoutes);
app.use('/api', contactRoutes);


// Xử lý lỗi 404
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route không tồn tại'
    });
});

// Port và khởi động server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server đang chạy ở port ${PORT}`);
    console.log(`Môi trường: ${process.env.NODE_ENV}`);
});
