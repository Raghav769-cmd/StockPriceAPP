const { pool } = require('./connection');

// Model for stock-related database operations
class StockModel {
  // Insert or update a stock
  static async upsertStock(symbol, profileData = {}) {
    try {
      const { name, country, currency, exchange, ipo, marketCapitalization, phone, shareOutstanding, ticker, weburl, logo, finnhubIndustry } = profileData;
      const [result] = await pool.execute(
        `INSERT INTO stocks (symbol, name, country, currency, exchange, ipo, marketCapitalization, phone, shareOutstanding, ticker, weburl, logo, finnhubIndustry) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) 
         ON DUPLICATE KEY UPDATE 
         name = VALUES(name), country = VALUES(country), currency = VALUES(currency), exchange = VALUES(exchange), 
         ipo = VALUES(ipo), marketCapitalization = VALUES(marketCapitalization), phone = VALUES(phone), 
         shareOutstanding = VALUES(shareOutstanding), ticker = VALUES(ticker), weburl = VALUES(weburl), 
         logo = VALUES(logo), finnhubIndustry = VALUES(finnhubIndustry)`,
        [symbol, name, country, currency, exchange, ipo, marketCapitalization, phone, shareOutstanding, ticker, weburl, logo, finnhubIndustry]
      );
      return result.insertId || result.affectedRows;
    } catch (error) {
      console.error('Error upserting stock:', error);
      throw error;
    }
  }

  // Insert stock price
  static async insertPrice(stockId, price, changePercent, open, high, low, volume) {
    try {
      await pool.execute(
        'INSERT INTO stock_prices (stock_id, price, change_percent, open, high, low, volume) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [stockId, price, changePercent, open, high, low, volume]
      );
    } catch (error) {
      console.error('Error inserting price:', error);
      throw error;
    }
  }

  // Get all stocks with latest price
  static async getAllStocks() {
    try {
      const [rows] = await pool.execute(`
        SELECT s.*, sp.price, sp.change_percent, sp.open, sp.high, sp.low, sp.volume, sp.timestamp
        FROM stocks s
        LEFT JOIN stock_prices sp ON s.id = sp.stock_id
        WHERE sp.timestamp = (
          SELECT MAX(timestamp) FROM stock_prices WHERE stock_id = s.id
        ) OR sp.id IS NULL
        ORDER BY s.symbol
      `);
      return rows;
    } catch (error) {
      console.error('Error fetching stocks:', error);
      throw error;
    }
  }

  // Get stock by symbol
  static async getStockBySymbol(symbol) {
    try {
      const [rows] = await pool.execute(
        'SELECT * FROM stocks WHERE symbol = ?',
        [symbol]
      );
      return rows[0];
    } catch (error) {
      console.error('Error fetching stock by symbol:', error);
      throw error;
    }
  }
}

module.exports = StockModel;