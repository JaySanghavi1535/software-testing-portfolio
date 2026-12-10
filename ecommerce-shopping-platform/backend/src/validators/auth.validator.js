const Joi = require('joi');

exports.register = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(6).max(64).required(),
  phone: Joi.string().pattern(/^[0-9+\-\s]{7,15}$/),
});

exports.login = Joi.object({
   email: Joi.string().email().lowercase().required(),
  password: Joi.string().max(64).required(),
});

exports.refresh = Joi.object({
  refreshToken: Joi.string().max(200).required(),
});

exports.updateProfile = Joi.object({
  name: Joi.string().min(2).max(50),
  phone: Joi.string().pattern(/^[0-9+\-\s]{7,15}$/),
}).min(1);

exports.changePassword = Joi.object({
  currentPassword: Joi.string().max(64).required(),
  newPassword: Joi.string()
    .min(6)
    .max(64)
    .invalid(Joi.ref('currentPassword'))
    .required()
    .messages({ 'any.invalid': 'newPassword must be different from currentPassword' }),
  refreshToken: Joi.string().max(200),
});

const tokenField = Joi.string().max(200).required();

exports.verifyEmail = Joi.object({ token: tokenField });

exports.forgotPassword = Joi.object({
  email: Joi.string().email().lowercase().required(),
});

exports.resetPassword = Joi.object({
  token: tokenField,
  newPassword: Joi.string().min(6).max(64).required(),
});