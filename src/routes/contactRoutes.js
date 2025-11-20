const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');


// Route để tạo contact mới
router.post('/contacts', contactController.createContact);

module.exports = router;