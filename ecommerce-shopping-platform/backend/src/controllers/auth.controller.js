const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const accountService = require('../services/account.service');


const meta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') });

exports.register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body, meta(req));
  await accountService
    .sendVerification(data.user)
    .catch((e) => console.error('Verification email failed:', e.message));
  res.status(201).json({
    success: true,
    message: 'Registered. Please check your email to verify your account',
    data,
  });
});

exports.login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  res.json({ success: true, message: 'Login successful', data });
});

exports.refresh = asyncHandler(async (req, res) => {
  const data = await authService.refresh(req.body.refreshToken, meta(req));
  res.json({ success: true, message: 'Token refreshed', data });
});

exports.logout = asyncHandler(async (req, res) => {
  await authService.logout(req.body.refreshToken);
  res.json({ success: true, message: 'Logged out' });
});

exports.logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAll(req.user._id);
  res.json({ success: true, message: 'Logged out from all devices' });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
});

exports.updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user._id, req.body);
  res.json({ success: true, message: 'Profile updated', data: user });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user._id, req.body);
  res.json({ success: true, message: 'Password changed. Other sessions were logged out', data });
});

exports.verifyEmail = asyncHandler(async (req, res) => {
  await accountService.verifyEmail(req.body.token);
  res.json({ success: true, message: 'Email verified' });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  await accountService.resendVerification(req.user);
  res.json({ success: true, message: 'Verification email sent' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  await accountService.forgotPassword(req.body.email);
  res.json({ success: true, message: 'If an account exists for this email, a reset link has been sent' });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  await accountService.resetPassword(req.body.token, req.body.newPassword);
  res.json({ success: true, message: 'Password reset. Please log in with your new password' });
});

