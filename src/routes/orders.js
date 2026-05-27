const express = require('express');
const Order = require('../models/Order');
const { getUserFromRequest } = require('../utils/auth');

function orderRoutes(redisClient) {
  const router = express.Router();

  async function resolveContext(req) {
    const user = await getUserFromRequest(req, redisClient);
    const sessionId = req.body.sessionId || req.query.sessionId || req.headers['x-session-id'];

    return { user, sessionId };
  }

  router.post('/', async (req, res) => {
    try {
      const { user, sessionId } = await resolveContext(req);
      const { customerName, productId, size, quantity = 1 } = req.body;

      if (!productId || !size) {
        return res.status(400).json({ message: 'productId e size são obrigatórios' });
      }

      const payload = user
        ? { userId: user._id, customerName: user.name, productId, size, quantity }
        : { customerName, sessionId, productId, size, quantity };

      const order = await Order.create(payload);

      return res.status(201).json(order);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao registrar compra' });
    }
  });

  router.get('/', async (req, res) => {
    try {
      const { user, sessionId } = await resolveContext(req);

      if (!user && !sessionId) {
        return res.status(400).json({ message: 'Faça login ou envie sessionId' });
      }

      const filter = user ? { userId: user._id } : { sessionId };
      const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();

      return res.json(orders);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao listar compras' });
    }
  });

  return router;
}

module.exports = orderRoutes;