const ApiError = require('./ApiError');

const DAY = 24 * 60 * 60 * 1000;

// A date without a time (2026-11-26) means the whole day
exports.endOfDay = (d) => {
  const end = new Date(d);
  if (!(end.getUTCHours() + end.getUTCMinutes() + end.getUTCSeconds() + end.getUTCMilliseconds())) {
    end.setUTCHours(23, 59, 59, 999);
  }
  return end;
};

// Report ranges: defaults to the last 30 days and is capped
exports.range = ({ from, to } = {}, { defaultDays = 30, maxDays = 366 } = {}) => {
  const end = to ? exports.endOfDay(to) : new Date();
  const start = from ? new Date(from) : new Date(end.getTime() - defaultDays * DAY);
  if (start > end) throw new ApiError(400, 'from must be before to');
  if (end - start > maxDays * DAY) throw new ApiError(400, `Date range cannot exceed ${maxDays} days`);
  return { from: start, to: end };
};

// { $gte, $lte } for optional filters, or undefined when no dates are given
exports.between = ({ from, to } = {}) => {
  if (!from && !to) return undefined;
  const q = {};
  if (from) q.$gte = new Date(from);
  if (to) q.$lte = exports.endOfDay(to);
  return q;
};