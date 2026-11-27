const mongoose = require('mongoose');

async function connectDB(mongoUri) {
  mongoose.set('strictQuery', true);
  mongoose.set('sanitizeFilter', true);

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
}

module.exports = { connectDB };
