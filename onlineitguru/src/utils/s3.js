const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const multer = require('multer');
const path = require('path');
const { env } = require('../config/env');

// Initialize S3 Client
const s3 = new S3Client({
  region: env.AWS_REGION,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  },
});

// Configure Multer to store uploaded files in memory temporarily
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only allow common image formats
    const filetypes = /jpeg|jpg|png|gif|webp|svg/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files (jpeg, jpg, png, gif, webp, svg) are allowed!'));
  },
});

/**
 * Uploads a file from memory to AWS S3 bucket.
 * @param {Object} file - The file object provided by multer (req.file)
 * @param {string} folder - Folder path inside the bucket (e.g. 'courses', 'avatars')
 * @returns {Promise<string>} - The public URL of the uploaded file
 */
async function uploadToS3(file, folder = 'general') {
  const fileExtension = path.extname(file.originalname).toLowerCase();
  const fileName = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e9)}${fileExtension}`;

  const uploadParams = {
    Bucket: env.AWS_S3_BUCKET_NAME,
    Key: fileName,
    Body: file.buffer,
    ContentType: file.mimetype,
  };

  await s3.send(new PutObjectCommand(uploadParams));

  // Construct the public URL of the uploaded image
  return `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${fileName}`;
}

/**
 * Generates a presigned URL for direct upload from the client.
 * @param {string} originalName - The original name of the file
 * @param {string} mimeType - The mimetype of the file (e.g. image/png)
 * @param {string} folder - Folder inside the S3 bucket
 * @returns {Promise<{ uploadUrl: string, key: string, fileUrl: string }>}
 */
async function generatePresignedUrl(originalName, mimeType, folder = 'general') {
  const fileExtension = path.extname(originalName).toLowerCase();
  const key = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e9)}${fileExtension}`;

  const command = new PutObjectCommand({
    Bucket: env.AWS_S3_BUCKET_NAME,
    Key: key,
    ContentType: mimeType,
  });

  // URL valid for 15 minutes (900 seconds)
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 });

  return {
    uploadUrl,
    key,
    fileUrl: `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${key}`,
  };
}

/**
 * Uploads a raw Buffer to AWS S3 bucket.
 * @param {Buffer} buffer - File buffer
 * @param {string} mimetype - Content-Type header
 * @param {string} folder - Destination folder in bucket
 * @param {string} extension - File extension
 * @returns {Promise<string>} - Public S3 URL
 */
async function uploadBufferToS3(buffer, mimetype = 'image/jpeg', folder = 'avatars', extension = '.jpg') {
  const fileName = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;
  const uploadParams = {
    Bucket: env.AWS_S3_BUCKET_NAME,
    Key: fileName,
    Body: buffer,
    ContentType: mimetype,
  };

  await s3.send(new PutObjectCommand(uploadParams));
  return `https://${env.AWS_S3_BUCKET_NAME}.s3.${env.AWS_REGION}.amazonaws.com/${fileName}`;
}

module.exports = {
  upload,
  uploadToS3,
  uploadBufferToS3,
  generatePresignedUrl,
  s3,
};
