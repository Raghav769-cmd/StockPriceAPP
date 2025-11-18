const express = require('express');
const StockController = require('../controllers/stockController');

const router = express.Router();

// GET /api/stocks - Get all stocks
router.get('/', StockController.getStocks);

// POST /api/stocks - Add a new stock
router.post('/', StockController.addStock);

module.exports = router;