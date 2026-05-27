const express = require('express');
const User = require('../models/User');
const { hashPassword, verifyPassword, createSession, getUserFromRequest } = require('../utils/auth');

function authRoutes(redisClient) {
  const router = express.Router();

  router.post('/register', async (req, res) => {
    try {
      const { name, email, password, city, favoriteTeam, bio, avatar } = req.body;

      if (!name || !email || !password) {
        return res.status(400).json({ message: 'Nome, email e senha são obrigatórios' });
      }

      const existing = await User.findOne({ email });

      if (existing) {
        return res.status(409).json({ message: 'Este email já está em uso' });
      }

      const passwordHash = hashPassword(password);
      const user = await User.create({
        name,
        email,
        passwordHash,
        city: city || 'São Paulo',
        favoriteTeam: favoriteTeam || 'Flamengo',
        bio: bio || 'Novo membro da RetroShirt Hub.',
        avatar: avatar || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80'
      });

      const token = await createSession(user._id, redisClient);

      return res.status(201).json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          city: user.city,
          favoriteTeam: user.favoriteTeam,
          bio: user.bio,
          avatar: user.avatar,
          favoriteRarity: user.favoriteRarity
        }
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao criar conta' });
    }
  });

  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: 'Email e senha são obrigatórios' });
      }

      const user = await User.findOne({ email });

      if (!user || !verifyPassword(password, user.passwordHash)) {
        return res.status(401).json({ message: 'Credenciais inválidas' });
      }

      const token = await createSession(user._id, redisClient);

      return res.json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          city: user.city,
          favoriteTeam: user.favoriteTeam,
          bio: user.bio,
          avatar: user.avatar,
          favoriteRarity: user.favoriteRarity
        }
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao fazer login' });
    }
  });

  router.get('/me', async (req, res) => {
    try {
      const user = await getUserFromRequest(req, redisClient);

      if (!user) {
        return res.status(401).json({ message: 'Não autenticado' });
      }

      return res.json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          city: user.city,
          favoriteTeam: user.favoriteTeam,
          bio: user.bio,
          avatar: user.avatar,
          favoriteRarity: user.favoriteRarity
        }
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao buscar usuário' });
    }
  });

  router.post('/logout', async (req, res) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '').trim();

      if (token) {
        await redisClient.del(`session:${token}`);
      }

      return res.json({ message: 'Logout realizado' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao encerrar sessão' });
    }
  });

  return router;
}

module.exports = authRoutes;