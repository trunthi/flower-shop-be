const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');


// Route để tạo review mới
router.post('/reviews', reviewController.createReview);

module.exports = router;