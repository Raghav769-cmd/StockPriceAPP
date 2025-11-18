const { pool } = require('./connection');

// SQL to create tables
const createTablesSQL = `
  CREATE TABLE IF NOT EXISTS stocks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    symbol VARCHAR(10) NOT NULL UNIQUE,
    name VARCHAR(255),
    country VARCHAR(100),
    currency VARCHAR(10),
    exchange VARCHAR(50),
    ipo DATE,
    marketCapitalization BIGINT,
    phone VARCHAR(20),
    shareOutstanding BIGINT,
    ticker VARCHAR(10),
    weburl VARCHAR(255),
    logo VARCHAR(255),
    finnhubIndustry VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS stock_prices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    stock_id INT,
    price DECIMAL(10, 2),
    change_percent DECIMAL(5, 2),
    open DECIMAL(10, 2),
    high DECIMAL(10, 2),
    low DECIMAL(10, 2),
    volume BIGINT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (stock_id) REFERENCES stocks(id) ON DELETE CASCADE
  );
`;

// Function to initialize the database
async function initDatabase() {
  try {
    const connection = await pool.getConnection();
    console.log('🔧 Initializing database...');

    // Split SQL into individual statements and execute
    const statements = createTablesSQL.trim().split(';').filter(stmt => stmt.trim());
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await connection.execute(statement);
        } catch (err) {
          if (statement.includes('ALTER TABLE')) {
            console.log('ALTER statement failed (possibly column exists):', err.message);
          } else {
            throw err; // Re-throw for CREATE errors
          }
        }
      }
    }

    console.log('✅ Database tables created successfully!');
    connection.release();
  } catch (error) {
    console.error('❌ Error initializing database:', error.message);
  }
}

module.exports = { initDatabase };