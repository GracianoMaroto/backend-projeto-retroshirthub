const Product = require('./models/Product');
const User = require('./models/User');
const Favorite = require('./models/Favorite');
const Order = require('./models/Order');
const { hashPassword } = require('./utils/auth');

const baseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 4000}`;
const assetUrl = (filename) => `${baseUrl.replace(/\/$/, '')}/api/assets/${encodeURIComponent(filename)}`;

const products = [
  {
    name: 'Flamengo 2009 — Lubrax',
    brand: 'Nike',
    year: 2009,
    team: 'Flamengo',
    rarity: 'raríssima',
    category: 'Clássica',
    description: 'A camisa que marcou a era de ouro do Flamengo com detalhes em vermelho e preto.',
    price: 299,
    sizes: ['P', 'M', 'G', 'GG'],
    colors: ['vermelho', 'preto'],
    image: assetUrl('flamengo.jpeg'),
    tags: ['flamengo', 'vintage', 'preto'],
    featured: true
  },
  {
    name: 'Palmeiras 1996 — Parmalat',
    brand: 'Rhumell',
    year: 1996,
    team: 'Palmeiras',
    rarity: 'média',
    category: 'Clássica',
    description: 'Uma peça clássica com o verde marcante e textura retrô.',
    price: 189,
    sizes: ['P', 'M', 'G'],
    colors: ['verde', 'branco'],
    image: assetUrl('palmeiras.jpeg'),
    tags: ['palmeiras', 'vintage', 'verde']
  },
  {
    name: 'Grêmio 2022 — Umbro',
    brand: 'Umbro',
    year: 2022,
    team: 'Grêmio',
    rarity: 'raríssima',
    category: 'Especial',
    description: 'Camiseta icônica do Grêmio com corte e estampa vintage.',
    price: 329,
    sizes: ['M', 'G', 'GG'],
    colors: ['Verde', 'branco'],
    image: assetUrl('grêmio.jpeg'),
    tags: ['gremio', 'retro', 'colecionável']
  },
  {
    name: 'Corinthians 2009 — Batavo',
    brand: 'Nike',
    year: 2009,
    team: 'Corinthians',
    rarity: 'alta',
    category: 'Especial',
    description: 'Versão retrô da camisa do corinthians com o visual clássico.',
    price: 279,
    sizes: ['M', 'G'],
    colors: ['branco', 'preto'],
    image: assetUrl('corinthians.jpeg'),
    tags: ['corinthians', '2009', 'clássica'],
    featured: true
  }
];

const users = [
  {
    name: 'Ana Silva',
    email: 'ana@retroshirt.com',
    password: 'retroana123',
    city: 'São Paulo',
    favoriteTeam: 'Flamengo',
    bio: 'Colecionadora de camisas raras e fã de clássicos dos anos 90.',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    favoriteRarity: 'raríssima',
    isDemo: true
  },
  {
    name: 'Mateus Costa',
    email: 'mateus@retroshirt.com',
    password: 'vintage2024',
    city: 'Rio de Janeiro',
    favoriteTeam: 'Corinthians',
    bio: 'Acompanha rankings e sempre quer saber quais camisas estão em alta.',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    favoriteRarity: 'alta',
    isDemo: true
  },
  {
    name: 'Juliana Rocha',
    email: 'juliana@retroshirt.com',
    password: 'goldenhub',
    city: 'Belo Horizonte',
    favoriteTeam: 'Palmeiras',
    bio: 'Ama peças com história e curte montar looks inspirados no retro.',
    avatar: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=200&q=80',
    favoriteRarity: 'média',
    isDemo: true
  }
];

async function seedDemoData() {
  const shouldReset = process.env.SEED_RESET === 'true';

  if (shouldReset) {
    await Promise.all([
      Product.deleteMany({}),
      User.deleteMany({}),
      Favorite.deleteMany({}),
      Order.deleteMany({})
    ]);
  }

  const [productCount, userCount] = await Promise.all([
    Product.countDocuments(),
    User.countDocuments()
  ]);

  if (productCount === 0) {
    await Product.insertMany(products);
  }

  if (userCount === 0) {
    const preparedUsers = await Promise.all(
      users.map(async (user) => ({
        ...user,
        passwordHash: hashPassword(user.password)
      }))
    );

    const createdUsers = await User.insertMany(preparedUsers.map(({ password, ...rest }) => rest));
    const productDocs = await Product.find({}).lean();

    const demoFavorites = [
      { userId: createdUsers[0]._id, productId: productDocs[0]._id },
      { userId: createdUsers[1]._id, productId: productDocs[1]._id },
      { userId: createdUsers[2]._id, productId: productDocs[2]._id }
    ];

    const demoOrders = [
      {
        userId: createdUsers[0]._id,
        customerName: createdUsers[0].name,
        productId: productDocs[0]._id,
        size: 'G',
        quantity: 1,
        status: 'confirmada'
      },
      {
        userId: createdUsers[1]._id,
        customerName: createdUsers[1].name,
        productId: productDocs[1]._id,
        size: 'M',
        quantity: 1,
        status: 'pendente'
      },
      {
        userId: createdUsers[2]._id,
        customerName: createdUsers[2].name,
        productId: productDocs[2]._id,
        size: 'P',
        quantity: 1,
        status: 'confirmada'
      }
    ];

    await Favorite.insertMany(demoFavorites);
    await Order.insertMany(demoOrders);
  }
}

module.exports = seedDemoData;