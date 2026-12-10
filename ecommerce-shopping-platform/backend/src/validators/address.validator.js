const Joi = require('joi');

const fields = {
  label: Joi.string().valid('home', 'work', 'other'),
  fullName: Joi.string().min(2).max(80),
  phone: Joi.string().pattern(/^[0-9+\-\s]{7,15}$/),
  line1: Joi.string().max(120),
  line2: Joi.string().max(120).allow(''),
  city: Joi.string().max(60),
  state: Joi.string().max(60),
  postalCode: Joi.string().min(3).max(12),
  country: Joi.string().max(60),
};

exports.create = Joi.object({
  ...fields,
  fullName: fields.fullName.required(),
  phone: fields.phone.required(),
  line1: fields.line1.required(),
  city: fields.city.required(),
  state: fields.state.required(),
  postalCode: fields.postalCode.required(),
  country: fields.country.required(),
  isDefault: Joi.boolean(),
});

exports.update = Joi.object({
  ...fields,
  isDefault: Joi.boolean().valid(true),
}).min(1);