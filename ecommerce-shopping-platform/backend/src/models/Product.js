const mongoose = require('mongoose');
const slugify = require('../utils/slugify');

const variantSchema = new mongoose.Schema({
  sku: { type: String, required: true, trim: true, uppercase: true },
  shortDescription: { type: String, trim: true, maxlength: 200 },
  color: { type: String, trim: true },
  size: { type: String, trim: true },
  price: { type: Number, min: 0 },
  discountPrice: { type: Number, min: 0 },
  stock: { type: Number, default: 0, min: 0 },
  images: [String],
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    sku: { type: String, trim: true, uppercase: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: {
      type: Number,
      min: 0,
      validate: {
        validator(v) { return v == null || v <= this.price; },
        message: 'discountPrice cannot exceed price',
      },
    },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    brand: { type: String, trim: true },
    images: [String],
    stock: { type: Number, default: 0, min: 0 },
    variants: [variantSchema],
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text' });
productSchema.index({ category: 1, price: 1 });
productSchema.index({ sku: 1 }, { unique: true, partialFilterExpression: { sku: { $type: 'string' } } });
productSchema.index({ isFeatured: 1 });
productSchema.index(
  { 'variants.sku': 1 },
  { unique: true, partialFilterExpression: { 'variants.sku': { $type: 'string' } } }
);

productSchema.pre('validate', function () {
  if (this.isNew) this.slug = `${slugify(this.name)}-${Math.random().toString(36).slice(2, 7)}`;
  if (this.variants.length) this.stock = this.variants.reduce((s, v) => s + (v.stock || 0), 0);
});

module.exports = mongoose.model('Product', productSchema);