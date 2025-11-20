const { configureGoogleSheets } = require('../config/googleSheet');
const { sendContactConfirmation, sendZaloMessage } = require('./sendService');
const axios = require('axios');
require('dotenv').config();
const SHEET_ID = process.env.GOOGLE_SHEET_ID;

function parseVietnameseDateToISO(str) {
    if (!str) return null;

    const [datePart, timePart] = str.split(" ");
    const [day, month, year] = datePart.split("/").map(Number);

    // Xử lý phần giờ nếu có
    let hours = 0, minutes = 0, seconds = 0;
    if (timePart) {
        const timeParts = timePart.split(":");
        hours = parseInt(timeParts[0]) || 0;
        minutes = parseInt(timeParts[1]) || 0;
        seconds = parseInt(timeParts[2]) || 0;
    }

    // Tạo string ISO 8601 với định dạng +07:00 (múi giờ Việt Nam)
    // Đảm bảo các giá trị có 2 chữ số (padding số 0)
    const paddedMonth = String(month).padStart(2, '0');
    const paddedDay = String(day).padStart(2, '0');
    const paddedHours = String(hours).padStart(2, '0');
    const paddedMinutes = String(minutes).padStart(2, '0');
    const paddedSeconds = String(seconds).padStart(2, '0');

    // Tạo string ISO với múi giờ rõ ràng (UTC+7 cho VN)
    // Định dạng: YYYY-MM-DDTHH:mm:ss+07:00
    const isoString = `${year}-${paddedMonth}-${paddedDay}T${paddedHours}:${paddedMinutes}:${paddedSeconds}+07:00`;

    // Tạo Date từ string ISO (sẽ chuyển đổi sang UTC nội bộ)
    return new Date(isoString).toISOString();
}

// Function gửi thông báo Zalo cho admin khi có contact mới
const sendZaloNotification = async (contactData) => {
    try {
        const message = `Liên hệ mới từ khách hàng!
ID: ${contactData.id}
Sản phẩm: ${contactData.productName || 'Chưa có'}
SĐT: ${contactData.phone || 'Chưa có'}
Thời gian: ${new Date(contactData.createdAt).toLocaleString('vi-VN')}`;

        // Gửi qua API Zalo Bot
        const entrypoint = `https://bot-api.zapps.me/bot${process.env.BOT_TOKEN}/sendMessage`;
        const response = await axios.post(entrypoint, {
            chat_id: process.env.ZALO_ADMIN_ID,
            text: message
        });
        return response.data;
    } catch (error) {
        console.error('❌ Lỗi khi gửi thông báo Zalo:', error.message);
        // Không throw error để không làm gián đoạn việc tạo contact
        return null;
    }
};
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes default
const cache = {
    products: null,
    productsTs: 0,
    categories: null,
    categoriesTs: 0
};

// exponential backoff helper
const callWithRetry = async (fn, attempts = 5, baseDelay = 250) => {
    let lastErr;
    for (let i = 0; i < attempts; i++) {
        try {
            return await fn();
        } catch (err) {
            lastErr = err;
            const status = err && err.response && err.response.status;
            // if unrecoverable (400,401,403) break
            if (status && [400, 401, 403, 404].includes(status)) break;
            const delay = Math.floor(baseDelay * Math.pow(2, i) + Math.random() * 100);
            await new Promise(r => setTimeout(r, delay));
        }
    }
    throw lastErr;
};



// Service để lấy tất cả sản phẩm từ Google Sheet
const getAllProducts = async () => {
    try {
        const now = Date.now();
        if (cache.products && (now - cache.productsTs) < CACHE_TTL) {
            return cache.products;
        }

        const sheets = configureGoogleSheets();

        // fetch only Products sheet (no Categories lookup)
        const res = await callWithRetry(() =>
            sheets.spreadsheets.values.get({
                spreadsheetId: SHEET_ID,
                range: 'Products!A3:Z',
            })
        );

        const productsRows = (res.data && res.data.values) || [];

        // map products (use category value from column C directly)
        const products = productsRows.map(row => {
            const categoryNameRaw = row[2] !== undefined ? String(row[2]).trim() : '';
            const categoryName = categoryNameRaw || '';
            return {
                id: row[0],
                name: row[1] || '',
                category: categoryName,
                imageUrl: row[3] || '',
                description: row[4] || '',
                price: parseFloat(row[5]) || 0,
                sale: parseFloat(row[6]) || 0,
                price_after_sale: parseFloat(row[7]) || 0,
                inStock: row[8] === '1' || row[8] === 'true' || row[8] === true,
                isFeatured: row[9] === '1' || row[9] === 'true' || row[9] === true,
                createAt: row[10] ? parseVietnameseDateToISO(row[10]) : null,
                updatedAt: row[11] ? parseVietnameseDateToISO(row[11]) : null,
            };
        });

        // update cache
        cache.products = products;
        cache.productsTs = Date.now();
        // // also populate categories cache for quick reads
        // const uniqueNames = [...new Set(products.map(p => p.category).filter(Boolean))];
        // cache.categories = uniqueNames.map(name => ({ name, description: '', imageUrl: '' }));
        // cache.categoriesTs = Date.now();

        return products;
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm từ Google Sheet (batchGet):', {
            message: error.message,
            status: error && error.response && error.response.status,
            response: error && error.response && error.response.data
        });
        // nếu có cache cũ, trả cache để ứng dụng vẫn hoạt động
        if (cache.products) return cache.products;
        throw error;
    }
};
// Service để lấy sản phẩm theo ID
const getProductById = async (id) => {
    try {
        const allProducts = await getAllProducts();
        return allProducts.find(product => product.id === id) || null;
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm theo ID:', error);
        throw error;
    }
};

// Service để lấy tất cả danh mục
const getAllCategories = async () => {
    try {
        const now = Date.now();
        if (cache.categories && (now - cache.categoriesTs) < CACHE_TTL) {
            return cache.categories;
        }

        const sheets = configureGoogleSheets();

        // Read categories with retry/backoff
        // NOTE: sheet columns expected: A: id, B: name, C: imageUrl, D: description (optional)
        const response = await callWithRetry(() =>
            sheets.spreadsheets.values.get({
                spreadsheetId: SHEET_ID,
                range: 'Categories!A3:C'
            })
        );

        const rows = (response && response.data && response.data.values) || [];

        let categories;
        if (!rows.length) {
            // fallback: derive from products to avoid extra reads
            const products = await getAllProducts();
            const uniqueCategories = [...new Set(products.map(product => product.category).filter(Boolean))];
            // When deriving, use category name as id as a safe fallback
            categories = uniqueCategories.map(name => ({ name, description: '', imageUrl: '' }));
        } else {
            // Map rows to objects using explicit columns
            categories = rows.map(row => {
                const name = row[0] !== undefined ? String(row[0]).trim() : '';
                const description = row[1] !== undefined ? String(row[1]).trim() : '';
                const imageUrl = row[2] !== undefined ? String(row[2]).trim() : '';
                
                return {
                    name,
                    description,
                    imageUrl
                };
            });
        }

        // cache and return
        cache.categories = categories;
        cache.categoriesTs = Date.now();
        return categories;
    } catch (error) {
        console.error('Lỗi khi lấy danh mục từ Google Sheet:', {
            message: error.message,
            status: error && error.response && error.response.status,
            response: error && error.response && error.response.data
        });
        if (cache.categories) return cache.categories;
        throw error;
    }
};

// ...existing code...
const getProductsByCategoryId = async (categoryId) => {
    try {
        if (!categoryId) return [];
        const allProducts = await getAllProducts();
        // normalize: lowercase, remove diacritics, trim, spaces -> '-'
        const normalize = str => String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .replace(/\s+/g, '-');

        const target = normalize(categoryId);

        return allProducts.filter(product => {
            if (product.category && normalize(product.category) === target) return true;
            return false;
        });
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm theo categoryId:', error);
        throw error;
    }
};
const getSaleProducts = async () => {
    try {
        const allProducts = await getAllProducts();
        return allProducts.filter(product => product.sale > 0);
    } catch (error) {
        console.error('Lỗi khi lấy sản phẩm giảm giá:', error);
        throw error;
    }
};

const getProductsByQuery = async (query) => {
    try {
        if (!query) return [];
        const allProducts = await getAllProducts();

        const normalize = str => String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .replace(/\s+/g, '-');

        const target = normalize(query);

        return allProducts.filter(product => {
            // kiểm tra  name, description, category
            if (product.name && normalize(product.name).includes(target)) return true;
            if (product.description && normalize(product.description).includes(target)) return true;
            if (product.category && normalize(product.category).includes(target)) return true;
            return false;
        });
    } catch (error) {
        console.error('Lỗi khi tìm sản phẩm theo query:', error);
        throw error;
    }
};



// Service để tạo review mới
const createReview = async (reviewData) => {
    try {
        const sheets = configureGoogleSheets();

        // Tạo ID unique bằng cách kết hợp timestamp và random string
        const generateUniqueId = () => {
            const timestamp = Date.now().toString(36); // Chuyển timestamp thành base36
            const randomChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            const randomPart = Array.from({ length: 4 }, () =>
                randomChars.charAt(Math.floor(Math.random() * randomChars.length))
            ).join('');
            const id = `${timestamp}${randomPart}`;
            return id; // RV prefix cho Review
        };

        let newId = generateUniqueId();


        const now = new Date();
        const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            timeZone: 'Asia/Ho_Chi_Minh'
        }).format(now);

        const newRow = [
            newId,
            reviewData.name,
            "'" + reviewData.phone, // Thêm dấu ' để Google Sheets lưu như text và giữ số 0 đầu
            reviewData.comment,
            vietnamTime,
            vietnamTime
        ];

        // Thêm dữ liệu vào sheet "Reviews"
        await sheets.spreadsheets.values.append({
            spreadsheetId: SHEET_ID,
            range: 'Reviews!A3:F',
            valueInputOption: 'USER_ENTERED',
            requestBody: {
                values: [newRow]
            }
        });

        return {
            id: newId,
            name: reviewData.name,
            phone: reviewData.phone,
            comment: reviewData.comment,
            createdAt: now,
            updatedAt: now
        };
    } catch (error) {
        console.error('Error creating review:', error);
        throw new Error('Không thể tạo review mới');
    }
};

const createContact = async (contactData) => {
    try {
        const sheets = configureGoogleSheets();

        // Generate random ID
        const generateUniqueId = () => {
            const timestamp = Date.now().toString(36); // Chuyển timestamp thành base36
            const randomChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            const randomPart = Array.from({ length: 4 }, () =>
                randomChars.charAt(Math.floor(Math.random() * randomChars.length))
            ).join('');
            const id = `${timestamp}${randomPart}`; // CT prefix cho Contact
            return id; // Không có prefix cho ID
        };

        let newId = generateUniqueId();

        const now = new Date();
        const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            timeZone: 'Asia/Ho_Chi_Minh'
        }).format(now);

        const newRow = [
            newId,
            contactData.productId || '',
            contactData.productName || '',
            "'" + (contactData.phone || ''),
            vietnamTime,
            vietnamTime
        ];

        // Add data to "Contacts" sheet
        await sheets.spreadsheets.values.append({
            spreadsheetId: SHEET_ID,
            range: 'Contacts!A3:F',
            valueInputOption: 'USER_ENTERED',
            requestBody: {
                values: [newRow]
            }
        });

        const result = {
            id: newId,
            productId: contactData.productId || null,
            productName: contactData.productName || null,
            phone: contactData.phone || null,
            createdAt: now,
            updatedAt: now
        };

        // Send confirmation email
        await sendContactConfirmation(result);

        // Gửi thông báo Zalo cho admin
        await sendZaloNotification(result);

        return result;
    } catch (error) {
        console.error('Error creating contact:', error);
        throw new Error('Không thể tạo contact mới');
    }
};



module.exports = {
    getAllProducts,
    getProductById,
    getProductsByQuery,
    getAllCategories,
    parseVietnameseDateToISO,
    getProductsByCategoryId,
    getSaleProducts,
    createReview,
    createContact,
    sendZaloNotification
};
