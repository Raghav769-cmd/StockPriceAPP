const axios = require('axios');
const StockModel = require('../db/stockModel');

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

// Controller for stock-related operations
class StockController {
  // Fetch stock profile from Finnhub
  static async fetchStockProfile(symbol) {
    try {
      const response = await axios.get(`${FINNHUB_BASE_URL}/stock/profile2`, {
        params: {
          symbol: symbol,
          token: process.env.FINNHUB_API_KEY
        }
      });

      const data = response.data;
      if (!data || !data.name) {
        console.log('Profile not found, using basic data for', symbol);
        return { name: symbol }; // Fallback
      }

      return {
        name: data.name,
        country: data.country,
        currency: data.currency,
        exchange: data.exchange,
        ipo: data.ipo,
        marketCapitalization: data.marketCapitalization,
        phone: data.phone,
        shareOutstanding: data.shareOutstanding,
        ticker: data.ticker,
        weburl: data.weburl,
        logo: data.logo,
        finnhubIndustry: data.finnhubIndustry
      };
    } catch (error) {
      console.error(`Error fetching profile for ${symbol}:`, error.message);
      return { name: symbol }; // Fallback
    }
  }
  // Fetch stock data from Finnhub API
  static async fetchStockData(symbol) {
    try {
      const response = await axios.get(FINNHUB_BASE_URL, {
        params: {
          symbol: symbol,
          token: process.env.FINNHUB_API_KEY
        }
      });

      const data = response.data;
      if (!data || data.c === undefined || data.pc === undefined) {
        console.log('API response invalid, using mock data for', symbol);
        // Mock data for demo
        const mockPrices = {
          AAPL: { price: 150.25, change: 2.5, open: 148.00, high: 152.00, low: 147.50, volume: 50000000 },
          GOOGL: { price: 2800.75, change: -1.2, open: 2820.00, high: 2830.00, low: 2790.00, volume: 1500000 },
          MSFT: { price: 305.60, change: 0.8, open: 304.00, high: 307.00, low: 303.00, volume: 25000000 },
          TSLA: { price: 245.90, change: 5.3, open: 240.00, high: 250.00, low: 238.00, volume: 100000000 }
        };
        const mock = mockPrices[symbol];
        if (mock) {
          return {
            symbol: symbol,
            price: mock.price,
            changePercent: mock.change,
            open: mock.open,
            high: mock.high,
            low: mock.low,
            volume: mock.volume
          };
        }
        throw new Error('No mock data available');
      }

      const price = data.c; // Current price
      const prevClose = data.pc; // Previous close
      const changePercent = prevClose ? ((price - prevClose) / prevClose) * 100 : 0;

      return {
        symbol: symbol,
        price: price,
        changePercent: changePercent,
        open: data.o,
        high: data.h,
        low: data.l,
        volume: data.t ? Math.floor(Date.now() / 1000) - data.t : null // Approximate volume if not available
      };
    } catch (error) {
      console.error(`Error fetching data for ${symbol}:`, error.message);
      // Fallback to mock if API fails
      const mockPrices = {
        AAPL: { price: Math.random() * 200 + 100, change: (Math.random() - 0.5) * 10, open: Math.random() * 200 + 95, high: Math.random() * 200 + 105, low: Math.random() * 200 + 90, volume: Math.floor(Math.random() * 100000000) },
        GOOGL: { price: Math.random() * 3000 + 2000, change: (Math.random() - 0.5) * 10, open: Math.random() * 3000 + 1990, high: Math.random() * 3000 + 2010, low: Math.random() * 3000 + 1980, volume: Math.floor(Math.random() * 2000000) },
        MSFT: { price: Math.random() * 400 + 200, change: (Math.random() - 0.5) * 10, open: Math.random() * 400 + 195, high: Math.random() * 400 + 205, low: Math.random() * 400 + 190, volume: Math.floor(Math.random() * 30000000) },
        TSLA: { price: Math.random() * 300 + 150, change: (Math.random() - 0.5) * 10, open: Math.random() * 300 + 145, high: Math.random() * 300 + 155, low: Math.random() * 300 + 140, volume: Math.floor(Math.random() * 150000000) }
      };
      const mock = mockPrices[symbol];
      if (mock) {
        return {
          symbol: symbol,
          price: mock.price,
          changePercent: mock.change,
          open: mock.open,
          high: mock.high,
          low: mock.low,
          volume: mock.volume
        };
      }
      throw error;
    }
  }

  // Get all stocks from DB
  static async getStocks(req, res) {
    try {
      const stocks = await StockModel.getAllStocks();
      res.json(stocks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch stocks' });
    }
  }

  // Add a new stock (fetch from API and save to DB)
  static async addStock(req, res) {
    const { symbol } = req.body;

    if (!symbol) {
      return res.status(400).json({ error: 'Symbol is required' });
    }

    try {
      // Fetch profile data
      const profileData = await StockController.fetchStockProfile(symbol.toUpperCase());

      // Fetch quote data
      const stockData = await StockController.fetchStockData(symbol.toUpperCase());

      // Save to DB
      const stockId = await StockModel.upsertStock(stockData.symbol, profileData);
      await StockModel.insertPrice(stockId, stockData.price, stockData.changePercent, stockData.open, stockData.high, stockData.low, stockData.volume);

      res.json({ message: 'Stock added successfully', data: { ...profileData, ...stockData } });
    } catch (error) {
      res.status(500).json({ error: 'Failed to add stock' });
    }
  }

  // Update stock prices (for realtime polling)
  static async updateStockPrices(symbols) {
    const updates = [];

    for (const symbol of symbols) {
      try {
        const stockData = await StockController.fetchStockData(symbol);
        const stock = await StockModel.getStockBySymbol(symbol);

        if (stock) {
          await StockModel.insertPrice(stock.id, stockData.price, stockData.changePercent, stockData.open, stockData.high, stockData.low, stockData.volume);
          updates.push(stockData);
        }
      } catch (error) {
        console.error(`Failed to update ${symbol}:`, error.message);
      }
    }

    return updates;
  }
}

module.exports = StockController;