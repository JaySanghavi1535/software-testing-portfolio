const mongoose = require('mongoose');
const { mongoUri, nodeEnv } = require('../config/env');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');
const Banner = require('../models/Banner');
const InventoryLog = require('../models/InventoryLog');
const Setting = require('../models/Setting');
const AuditLog = require('../models/AuditLog');
const EmailToken = require('../models/EmailToken');
const RefreshToken = require('../models/RefreshToken');
const Review = require('../models/Review');
const Address = require('../models/Address');
const WebhookEvent = require('../models/WebhookEvent');
const { checkSeedTarget } = require('./seedGuard');
const reviewService = require('../services/review.service');

const day = 24 * 60 * 60 * 1000;

const users = [
  { name: 'Admin', email: 'admin@shop.com', password: 'Admin@123', role: 'admin', emailVerified: true },
  { name: 'John Doe', email: 'john@shop.com', password: 'User@123', emailVerified: true },
  { name: 'Jane Smith', email: 'jane@shop.com', password: 'User@123', emailVerified: true },
  { name: 'Blocked User', email: 'blocked@shop.com', password: 'User@123', isActive: false, emailVerified: true },
  { name: 'Unverified User', email: 'unverified@shop.com', password: 'User@123' },
];

const categories = ['Electronics', 'Fashion', 'Home & Kitchen', 'Books', 'Sports'];

const products = [
  ['Wireless Mouse', 'Logitech', 0, 29.99, 24.99, 100],
  ['Bluetooth Speaker', 'JBL', 0, 79.99, 59.99, 50],
  ['USB-C Charger', 'Anker', 0, 25, null, 200],
  ['Noise Cancelling Headphones', 'Sony', 0, 249.99, 199.99, 15],
  ['Mechanical Keyboard', 'Keychron', 0, 89.99, null, 40],
  ['4K Monitor', 'LG', 0, 399.99, 359.99, 8],
  ['Cotton T-Shirt', 'Nike', 1, 19.99, null, 300],
  ['Denim Jacket', 'Levis', 1, 89.99, 69.99, 60],
  ['Running Shoes', 'Adidas', 1, 109.99, 89.99, 45],
  ['Leather Wallet', 'Fossil', 1, 39.99, null, 3],
  ['Non-stick Frying Pan', 'Tefal', 2, 34.99, 29.99, 80],
  ['Electric Kettle', 'Philips', 2, 44.99, null, 70],
  ['Vacuum Cleaner', 'Dyson', 2, 299.99, 279.99, 0],
  ['Cotton Bedsheet Set', 'Bombay Dyeing', 2, 49.99, null, 120],
  ['Clean Code', 'Pearson', 3, 39.99, null, 90],
  ['Atomic Habits', 'Penguin', 3, 16.99, 12.99, 150],
  ['The Pragmatic Programmer', 'Addison-Wesley', 3, 44.99, null, 55],
  ['Yoga Mat', 'Decathlon', 4, 22.99, null, 110],
  ['Dumbbell Set 20kg', 'Cosco', 4, 59.99, 49.99, 25],
  ['Football', 'Nivia', 4, 24.99, null, 5],
  ['Badminton Racket', 'Yonex', 4, 54.99, 44.99, 35],
];

const coupons = [
  { code: 'SAVE10', description: '10% off, max 20', type: 'percentage', value: 10, minOrderAmount: 50, maxDiscount: 20 },
  { code: 'FLAT50', description: '50 off orders above 200', type: 'fixed', value: 50, minOrderAmount: 200 },
  { code: 'WELCOME5', description: '5 off, reusable', type: 'fixed', value: 5, oncePerUser: false },
  { code: 'EXPIRED10', type: 'percentage', value: 10, expiresAt: new Date(Date.now() - day) },
  { code: 'FUTURE15', type: 'percentage', value: 15, startsAt: new Date(Date.now() + 30 * day) },
  { code: 'USEDUP', type: 'fixed', value: 10, usageLimit: 1, usedCount: 1 },
  { code: 'INACTIVE20', type: 'percentage', value: 20, isActive: false },
];

// Sample saved addresses (john: 2 with one default, jane: 1)
const addressData = (john, jane) => [
  { user: john._id, label: 'home', fullName: 'John Doe', phone: '9876543210', line1: '12 Park Street', city: 'Ahmedabad', state: 'Gujarat', postalCode: '380001', country: 'India', isDefault: true },
  { user: john._id, label: 'work', fullName: 'John Doe', phone: '9876543210', line1: '45 Business Hub', line2: 'Floor 3', city: 'Ahmedabad', state: 'Gujarat', postalCode: '380015', country: 'India', isDefault: false },
  { user: jane._id, label: 'home', fullName: 'Jane Smith', phone: '9123456780', line1: '7 Lake View Road', city: 'Pune', state: 'Maharashtra', postalCode: '411001', country: 'India', isDefault: true },
];

(async () => {
  // Safety first: refuse unless SEED_ALLOWED_DB matches the database inside MONGO_URI.
  // This runs before any connection is made, so a refusal deletes nothing.
  let target;
  try {
    target = checkSeedTarget({ mongoUri, allowedDb: process.env.SEED_ALLOWED_DB, nodeEnv });
  } catch (err) {
    console.error('Seed refused:', err.message);
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  // Second check against the database the driver actually connected to
  if (mongoose.connection.name !== target.dbName) {
    console.error(`Seed refused: connected to "${mongoose.connection.name}", expected "${target.dbName}". Nothing was deleted.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const wipeList = [
    User,
    Category,
    Product,
    Cart,
    Wishlist,
    Order,
    Payment,
    Coupon,
    Banner,
    InventoryLog,
    Setting,
    AuditLog,
    EmailToken,
    RefreshToken,
    Review,
    Address,
    WebhookEvent,
  ];

  console.log(`Seeding database "${target.dbName}" on ${target.host}`);
  console.log(`Deleting ALL documents in: ${wipeList.map((m) => m.collection.collectionName).join(', ')}`);

  await Promise.all(wipeList.map((m) => m.deleteMany({})));

  await User.create(users);

  const cats = await Category.create(categories.map((name) => ({ name })));

  await Product.create(
    products.map(([name, brand, c, price, discountPrice, stock]) => ({
      name,
      brand,
      category: cats[c]._id,
      price,
      ...(discountPrice && { discountPrice }),
      stock,
      description: `${name} by ${brand}. Quality product for everyday use.`,
      images: [`https://picsum.photos/seed/${encodeURIComponent(name)}/600/600`],
    }))
  );

  // Add sample variants to selected products
  const addVariants = async (name, variants) => {
    const p = await Product.findOne({ name });
    if (!p) throw new Error(`Product not found: ${name}`);
    p.variants = variants;
    await p.save();
  };

  await addVariants('Cotton T-Shirt', [
    { sku: 'TSH-BLK-S', color: 'Black', size: 'S', stock: 50 },
    { sku: 'TSH-BLK-M', color: 'Black', size: 'M', stock: 80 },
    { sku: 'TSH-WHT-M', color: 'White', size: 'M', stock: 0 },
    { sku: 'TSH-WHT-L', color: 'White', size: 'L', stock: 40, price: 21.99 },
  ]);

  await addVariants('Running Shoes', [
    { sku: 'RUN-BLU-8', color: 'Blue', size: '8', stock: 20 },
    { sku: 'RUN-BLU-9', color: 'Blue', size: '9', stock: 3 },
    { sku: 'RUN-RED-9', color: 'Red', size: '9', stock: 15, price: 119.99, discountPrice: 99.99 },
  ]);

  await Coupon.create(coupons);

  await Product.updateMany(
    { name: { $in: ['Wireless Mouse', 'Bluetooth Speaker', 'Running Shoes', 'Atomic Habits', 'Yoga Mat'] } },
    { isFeatured: true }
  );

  const img = (n) => `https://picsum.photos/seed/banner-${n}/1200/400`;

  await Banner.create([
    { title: 'Mega Electronics Sale', subtitle: 'Up to 30% off', image: img(1), link: '/deals', position: 'hero', sortOrder: 1 },
    { title: 'New Fashion Arrivals', subtitle: 'Fresh styles', image: img(2), link: '/products', position: 'hero', sortOrder: 2 },
    { title: 'Free Shipping Over 100', image: img(3), link: '/products', position: 'secondary', sortOrder: 1 },
    // Edge cases: none of these should appear on the storefront
    { title: 'Inactive Banner', image: img(4), position: 'hero', sortOrder: 3, isActive: false },
    { title: 'Expired Banner', image: img(5), position: 'hero', sortOrder: 4, endsAt: new Date(Date.now() - day) },
    { title: 'Future Banner', image: img(6), position: 'hero', sortOrder: 5, startsAt: new Date(Date.now() + 30 * day) },
  ]);

  const who = async (email) => User.findOne({ email });

  const [john, jane, blocked] = await Promise.all([
    who('john@shop.com'),
    who('jane@shop.com'),
    who('blocked@shop.com'),
  ]);

  // Default store settings are created now instead of lazily on the first request
  await Setting.create({ key: 'store' });

  await Address.create(addressData(john, jane));

  const pid = async (name) => (await Product.findOne({ name }))._id;

  const reviews = [
    ['Wireless Mouse', john, 5, 'Great mouse', 'Smooth and accurate tracking.', true],
    ['Wireless Mouse', jane, 4, 'Good value', 'Works well for the price.', false],
    ['Bluetooth Speaker', john, 3, 'Okay sound', 'Decent but bass is weak.', true],
    ['Running Shoes', jane, 2, 'Not comfortable', 'Too tight after an hour.', false],
    ['Atomic Habits', john, 5, 'Life changing', 'Practical and easy to read.', true],
    ['Atomic Habits', jane, 5, 'Loved it', 'Highly recommended.', false],
  ];

  for (const [name, user, rating, title, comment, verified] of reviews) {
    await Review.create({
      product: await pid(name),
      user: user._id,
      rating,
      title,
      comment,
      verifiedPurchase: verified,
    });
  }

  // Edge case: a hidden review that must not count
  await Review.create({
    product: await pid('Wireless Mouse'),
    user: blocked._id,
    rating: 1,
    title: 'Spam',
    comment: 'Buy cheap stuff at my site',
    status: 'hidden',
    moderationNote: 'Spam',
  });

  for (const name of ['Wireless Mouse', 'Bluetooth Speaker', 'Running Shoes', 'Atomic Habits']) {
    await reviewService.recompute(await pid(name));
  }

  console.log(`Seeded ${users.length} users, ${cats.length} categories, ${products.length} products, ${coupons.length} coupons, 6 banners, 3 addresses and default settings`);
  console.log('Admin: admin@shop.com / Admin@123');
  console.log('User:  john@shop.com / User@123');

  await mongoose.disconnect();
})().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});