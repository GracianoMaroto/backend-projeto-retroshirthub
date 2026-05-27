const express = require('express');
const Product = require('../models/Product');
const { getUserFromRequest } = require('../utils/auth');

function productRoutes(redisClient) {
  const router = express.Router();

  async function getCacheKey(query = {}) {
    const search = query.search || '';
    const rarity = query.rarity || '';
    const sort = query.sort || 'recent';
    return `products:${search}:${rarity}:${sort}`;
  }

  async function getPopularProducts() {
    const topIds = await redisClient.zRange('retroshirt:views', 0, 4, { REV: true });

    if (topIds.length) {
      const products = await Product.find({ _id: { $in: topIds } }).lean();
      const ranked = topIds
        .map((id) => products.find((product) => String(product._id) === id))
        .filter(Boolean);

      if (ranked.length) {
        return ranked;
      }
    }

    return Product.find().sort({ viewCount: -1 }).limit(5).lean();
  }

  router.get('/', async (req, res) => {
    try {
      const { search = '', rarity = '', sort = 'recent' } = req.query;
      const cacheKey = await getCacheKey(req.query);
      const cached = await redisClient.get(cacheKey);

      if (cached) {
        return res.json(JSON.parse(cached));
      }

      const filter = {};

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { team: { $regex: search, $options: 'i' } },
          { tags: { $regex: search, $options: 'i' } }
        ];
      }

      if (rarity) {
        filter.rarity = rarity;
      }

      let query = Product.find(filter).sort({ createdAt: -1 });

      if (sort === 'price-asc') query = Product.find(filter).sort({ price: 1 });
      if (sort === 'price-desc') query = Product.find(filter).sort({ price: -1 });
      if (sort === 'views') query = Product.find(filter).sort({ viewCount: -1 });

      const products = await query.lean();
      await redisClient.set(cacheKey, JSON.stringify(products), { EX: 60 });

      return res.json(products);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao buscar camisas' });
    }
  });

  router.get('/popular', async (_req, res) => {
    try {
      const cached = await redisClient.get('retroshirt:popular');

      if (cached) {
        return res.json(JSON.parse(cached));
      }

      const products = await getPopularProducts();
      await redisClient.set('retroshirt:popular', JSON.stringify(products), { EX: 30 });

      return res.json(products);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao buscar ranking' });
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      const product = await Product.findByIdAndUpdate(
        req.params.id,
        { $inc: { viewCount: 1 } },
        { new: true }
      ).lean();

      if (!product) {
        return res.status(404).json({ message: 'Camisa não encontrada' });
      }

      await redisClient.zIncrBy('retroshirt:views', 1, req.params.id);
      await redisClient.del('retroshirt:popular');

      return res.json(product);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao buscar camisa' });
    }
  });

  router.post('/:id/like', async (req, res) => {
    try {
      const user = await getUserFromRequest(req, redisClient);
      const sessionId = req.body.sessionId || req.headers['x-session-id'];

      if (!user && !sessionId) {
        return res.status(400).json({ message: 'Faça login ou envie sessionId' });
      }

      await Product.findByIdAndUpdate(req.params.id, { $inc: { likesCount: 1 } });
      await redisClient.hIncrBy('retroshirt:likes', req.params.id, 1);

      return res.json({ message: 'Curtida registrada' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao registrar curtida' });
    }
  });

  return router;
}

module.exports = productRoutes;