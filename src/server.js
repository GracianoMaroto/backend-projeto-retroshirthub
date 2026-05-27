require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const mongoose = require('mongoose');
const { createClient } = require('redis');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const favoriteRoutes = require('./routes/favorites');
const orderRoutes = require('./routes/orders');
const seedDemoData = require('./seed');

const app = express();
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/retroshirt-hub';

app.use(cors());
app.use(express.json());
app.use('/api/assets', express.static(path.join(__dirname, 'assets')));

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => {
  console.error('Redis error:', err.message);
});

async function connectDatabase() {
  await mongoose.connect(MONGO_URI);
  console.log('MongoDB connected');

  await redisClient.connect();
  console.log('Redis connected');
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes(redisClient));
app.use('/api/products', productRoutes(redisClient));
app.use('/api/favorites', favoriteRoutes(redisClient));
app.use('/api/orders', orderRoutes(redisClient));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Erro interno do servidor' });
});

connectDatabase()
  .then(() => seedDemoData())
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });

module.exports = { app, redisClient };
