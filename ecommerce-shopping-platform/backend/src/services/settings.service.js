const Setting = require('../models/Setting');

exports.get = async () => {
  let s = await Setting.findOne({ key: 'store' });
  if (!s) {
    try {
      s = await Setting.create({ key: 'store' });
    } catch (e) {
      if (e.code !== 11000) throw e;
      s = await Setting.findOne({ key: 'store' }); // created by a parallel request
    }
  }
  return s;
};

exports.update = async (data) => {
  const s = await exports.get();
  s.set(data);
  return s.save();
};