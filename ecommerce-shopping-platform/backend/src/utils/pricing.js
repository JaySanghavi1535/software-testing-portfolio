// Price a customer pays for a product, optionally for a specific variant
exports.unitPrice = (product, variant) => {
  const ownPrice = variant && variant.price != null;
  const base = ownPrice ? variant.price : product.price;
  let discount = null;
  if (variant && variant.discountPrice != null) discount = variant.discountPrice;
  else if (!ownPrice && product.discountPrice != null) discount = product.discountPrice;
  return discount != null ? discount : base;
};