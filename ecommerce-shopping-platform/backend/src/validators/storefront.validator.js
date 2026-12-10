const Joi = require('joi');

const POSITIONS = ['hero', 'secondary', 'footer'];
const limit = (def) => Joi.number().integer().min(1).max(50).default(def);

exports.suggestions = Joi.object({
  q: Joi.string().trim().min(2).max(50).required(),
  limit: Joi.number().integer().min(1).max(10).default(5),
});
exports.featuredQuery = Joi.object({ limit: limit(10) });
exports.relatedQuery = Joi.object({ limit: limit(8) });
exports.dealsQuery = Joi.object({
  minDiscount: Joi.number().integer().min(1).max(90).default(20),
  limit: limit(10),
});

exports.bannerQuery = Joi.object({ position: Joi.string().valid(...POSITIONS) });

exports.bannerCreate = Joi.object({
  title: Joi.string().min(2).max(100).required(),
  subtitle: Joi.string().max(200),
  image: Joi.string().uri().required(),
  link: Joi.string().max(300),
  position: Joi.string().valid(...POSITIONS).default('hero'),
  sortOrder: Joi.number().integer().min(0).max(1000).default(0),
  startsAt: Joi.date(),
  endsAt: Joi.date().when('startsAt', { is: Joi.exist(), then: Joi.date().greater(Joi.ref('startsAt')) }),
  isActive: Joi.boolean().default(true),
});

exports.bannerUpdate = Joi.object({
  title: Joi.string().min(2).max(100),
  subtitle: Joi.string().max(200).allow(''),
  image: Joi.string().uri(),
  link: Joi.string().max(300).allow(''),
  position: Joi.string().valid(...POSITIONS),
  sortOrder: Joi.number().integer().min(0).max(1000),
  startsAt: Joi.date().allow(null),
  endsAt: Joi.date().allow(null),
  isActive: Joi.boolean(),
}).min(1);