const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');

const MAX_ADDRESSES = 10;

const find = async (id, userId) => {
  const address = await Address.findOne({ _id: id, user: userId });
  if (!address) throw new ApiError(404, 'Address not found');
  return address;
};

// Clears the old default first so the one-default rule is never broken
const makeDefault = async (address) => {
  await Address.updateMany(
    { user: address.user, _id: { $ne: address._id }, isDefault: true },
    { isDefault: false }
  );
  address.isDefault = true;
  await address.save();
};

exports.list = (userId) => Address.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 });

exports.get = find;

exports.create = async (userId, data) => {
  const count = await Address.countDocuments({ user: userId });
  if (count >= MAX_ADDRESSES) {
    throw new ApiError(400, `You can save up to ${MAX_ADDRESSES} addresses`);
  }
  const { isDefault, ...rest } = data;
  const address = await Address.create({ ...rest, user: userId, isDefault: false });
  if (isDefault || count === 0) await makeDefault(address);
  return address;
};

exports.update = async (id, userId, data) => {
  const address = await find(id, userId);
  const { isDefault, ...rest } = data;
  address.set(rest);
  await address.save();
  if (isDefault && !address.isDefault) await makeDefault(address);
  return address;
};

exports.setDefault = async (id, userId) => {
  const address = await find(id, userId);
  if (!address.isDefault) await makeDefault(address);
  return address;
};

exports.remove = async (id, userId) => {
  const address = await find(id, userId);
  await address.deleteOne();
  if (address.isDefault) {
    const next = await Address.findOne({ user: userId }).sort('-createdAt');
    if (next) await makeDefault(next);
  }
};