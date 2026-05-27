const express = require('express');
const Favorite = require('../models/Favorite');
const { getUserFromRequest } = require('../utils/auth');

function favoriteRoutes(redisClient) {
  const router = express.Router();

  async function resolveContext(req) {
    const user = await getUserFromRequest(req, redisClient);
    const sessionId = req.body.sessionId || req.query.sessionId || req.headers['x-session-id'];

    return { user, sessionId };
  }

  router.post('/', async (req, res) => {
    try {
      const { user, sessionId } = await resolveContext(req);
      const { productId } = req.body;

      if (!productId) {
        return res.status(400).json({ message: 'productId é obrigatório' });
      }

      const filter = user
        ? { userId: user._id, productId }
        : { sessionId, productId };

      const existing = await Favorite.findOne(filter);

      if (existing) {
        return res.json({ message: 'Favorito já estava salvo' });
      }

      const payload = user
        ? { userId: user._id, productId }
        : { sessionId, productId };

      await Favorite.create(payload);

      return res.json({ message: 'Favorito salvo' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao salvar favorito' });
    }
  });

  router.delete('/:productId', async (req, res) => {
    try {
      const { user, sessionId } = await resolveContext(req);

      const filter = user
        ? { userId: user._id, productId: req.params.productId }
        : { sessionId, productId: req.params.productId };

      await Favorite.deleteOne(filter);
      return res.json({ message: 'Favorito removido' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao remover favorito' });
    }
  });

  router.get('/', async (req, res) => {
    try {
      const { user, sessionId } = await resolveContext(req);

      if (!user && !sessionId) {
        return res.status(400).json({ message: 'Faça login ou envie sessionId' });
      }

      const filter = user
        ? { userId: user._id }
        : { sessionId };

      const favorites = await Favorite.find(filter).populate('productId').lean();
      const products = favorites.map((favorite) => favorite.productId).filter(Boolean);

      return res.json(products);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao carregar favoritos' });
    }
  });

  return router;
}

module.exports = favoriteRoutes;