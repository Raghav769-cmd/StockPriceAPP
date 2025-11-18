require('dotenv').config(); // Load environment variables
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { testConnection } = require('./db/connection');
const { initDatabase } = require('./db/init');
const stockRoutes = require('./routes/stockRoutes');
const StockController = require('./controllers/stockController');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:5173", // Frontend URL (Vite default)
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json()); // Parse JSON requests

// Basic route for testing
app.get('/', (req, res) => {
  res.json({ message: 'Stock Market API is running!' });
});

// API routes
app.use('/api/stocks', stockRoutes);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔗 A user connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
  });
});

// Start server
async function startServer() {
  try {
    // Test DB connection (won't exit on fail now)
    const dbConnected = await testConnection();

    if (dbConnected) {
      // Initialize database (create tables) only if connected
      await initDatabase();
    }

    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log('📡 Socket.io ready for realtime updates');
      if (!dbConnected) {
        console.log('⚠️  Database not connected. Update .env and restart.');
      }

      // Start realtime polling (every 60 seconds)
      if (dbConnected) {
        setInterval(async () => {
          try {
            // Poll for popular stocks (you can make this dynamic later)
            const symbols = ['AAPL', 'GOOGL', 'MSFT', 'TSLA'];
            const updates = await StockController.updateStockPrices(symbols);

            if (updates.length > 0) {
              io.emit('stockUpdates', updates); // Send to all connected clients
              console.log('📈 Emitted stock updates:', updates.length);
            }
          } catch (error) {
            console.error('Error during realtime polling:', error.message);
          }
        }, 60000); // 60 seconds
      }
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
