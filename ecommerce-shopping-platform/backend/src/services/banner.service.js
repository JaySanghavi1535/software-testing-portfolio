const Banner = require('../models/Banner');
const ApiError = require('../utils/ApiError');

exports.listActive = (position) => {
  const now = new Date();
  const filter = {
    isActive: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  };
  if (position) filter.position = position;
  return Banner.find(filter).sort('position sortOrder').select('-__v');
};

exports.listAll = (position) =>
  Banner.find(position ? { position } : {}).sort('position sortOrder -createdAt');

exports.create = (data) => Banner.create(data);

exports.update = async (id, data) => {
  const b = await Banner.findById(id);
  if (!b) throw new ApiError(404, 'Banner not found');
  b.set(data);
  if (b.startsAt && b.endsAt && b.endsAt <= b.startsAt) {
    throw new ApiError(400, 'endsAt must be after startsAt');
  }
  return b.save();
};

exports.remove = async (id) => {
  const b = await Banner.findById(id);
  if (!b) throw new ApiError(404, 'Banner not found');
  await b.deleteOne();
};