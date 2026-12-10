const fs = require('fs/promises');
const path = require('path');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const { IMAGE_DIR } = require('../middleware/upload.middleware');

const MAX_IMAGES = 10;

const removeFiles = (files) => Promise.all((files || []).map((f) => fs.unlink(f.path).catch(() => {})));
exports.removeFiles = removeFiles;

// Checks the file signature, not just the declared type
const isRealImage = async (file) => {
  const fh = await fs.open(file.path, 'r');
  const b = Buffer.alloc(12);
  await fh.read(b, 0, 12, 0);
  await fh.close();
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG';
  const webp = b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
  return jpeg || png || webp;
};

const deleteLocalFile = async (url) => {
  try {
    const { pathname } = new URL(url);
    if (!pathname.startsWith('/uploads/products/')) return; // external URL, nothing to delete
    await fs.unlink(path.join(IMAGE_DIR, path.basename(pathname)));
  } catch (e) {
    /* file already gone */
  }
};

const findTarget = async (id, variantId) => {
  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, 'Product not found');
  let target = product;
  if (variantId) {
    target = product.variants.id(variantId);
    if (!target) throw new ApiError(404, 'Variant not found');
  }
  return { product, target };
};

exports.addImages = async (id, files, variantId, baseUrl) => {
  try {
    if (!files || !files.length) {
      throw new ApiError(400, 'At least one image is required (form field name: images)');
    }
    const { product, target } = await findTarget(id, variantId);
    if (target.images.length + files.length > MAX_IMAGES) {
      throw new ApiError(400, `Maximum ${MAX_IMAGES} images allowed (currently ${target.images.length})`);
    }
    for (const f of files) {
      if (!(await isRealImage(f))) {
        throw new ApiError(400, `${f.originalname} is not a valid JPG, PNG or WebP image`);
      }
    }
    const uploaded = files.map((f) => `${baseUrl}/uploads/products/${f.filename}`);
    target.images.push(...uploaded);
    await product.save();
    return { product, uploaded };
  } catch (err) {
    await removeFiles(files);
    throw err;
  }
};

exports.removeImage = async (id, url, variantId) => {
  const { product, target } = await findTarget(id, variantId);
  if (!target.images.includes(url)) throw new ApiError(404, 'Image not found on this product');
  target.images.pull(url);
  await product.save();
  await deleteLocalFile(url);
  return product;
};