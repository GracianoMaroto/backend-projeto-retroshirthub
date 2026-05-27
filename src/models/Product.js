const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    brand: { type: String, required: true },
    year: { type: Number, required: true },
    team: { type: String, required: true },
    rarity: { type: String, enum: ['baixa', 'média', 'alta', 'raríssima'], required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    sizes: [{ type: String }],
    colors: [{ type: String }],
    image: { type: String, required: true },
    tags: [{ type: String }],
    featured: { type: Boolean, default: false },
    likesCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
