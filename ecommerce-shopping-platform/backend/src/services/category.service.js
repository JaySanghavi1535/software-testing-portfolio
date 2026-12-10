const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');

exports.list = () => Category.find({ isActive: true }).sort('name');

exports.create = (data) => Category.create(data);

exports.update = async (id, data) => {
  const cat = await Category.findById(id);
  if (!cat) throw new ApiError(404, 'Category not found');
  cat.set(data);
  return cat.save();
};

exports.remove = async (id) => {
  const cat = await Category.findById(id);
  if (!cat) throw new ApiError(404, 'Category not found');
  if (await Product.exists({ category: id })) {
    throw new ApiError(400, 'Category has products; deactivate it instead');
  }
  await cat.deleteOne();
};