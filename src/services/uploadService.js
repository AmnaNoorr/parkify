const cloudinary = require('cloudinary').v2;

const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_URL?.split('@')[1]?.split('.')[0];
const apiKey = process.env.CLOUDINARY_API_KEY || process.env.CLOUDINARY_URL?.split(':')[1]?.split('//')[1];
const apiSecret = process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_URL?.split(':')[2]?.split('@')[0];

if (cloudName && apiKey && apiSecret) {
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
}

function uploadImage(file) {
  const options = { folder: 'parking-violations' };
  return new Promise((resolve, reject) => {
    const done = (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }));
    if (Buffer.isBuffer(file)) {
      const stream = cloudinary.uploader.upload_stream(options, done);
      stream.end(file);
    } else {
      cloudinary.uploader.upload(file, options).then((r) => done(null, r)).catch(done);
    }
  });
}

async function deleteImage(publicId) {
  const result = await cloudinary.uploader.destroy(publicId);
  return result;
}

module.exports = { uploadImage, deleteImage };
