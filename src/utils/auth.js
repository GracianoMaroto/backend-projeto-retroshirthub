const crypto = require('crypto');
const User = require('../models/User');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedPassword) {
  const [salt, hash] = storedPassword.split(':');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');

  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}

function createSessionToken() {
  return crypto.randomUUID().replace(/-/g, '');
}

async function getUserFromRequest(req, redisClient) {
  const token = req.headers.authorization?.replace('Bearer ', '').trim();

  if (!token) {
    return null;
  }

  const userId = await redisClient.get(`session:${token}`);

  if (!userId) {
    return null;
  }

  return User.findById(userId).lean();
}

async function createSession(userId, redisClient) {
  const token = createSessionToken();
  await redisClient.set(`session:${token}`, String(userId), {
    EX: 60 * 60 * 24 * 7
  });

  return token;
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  getUserFromRequest
};