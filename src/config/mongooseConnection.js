const mongoose = require('mongoose');

const connectMongoDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('✓ MongoDB connection established');
  } catch (error) {
    console.warn('⚠️  MongoDB not available - Event features will be limited');
    console.warn('To use MongoDB: Install it and run `mongod` in another terminal');
  }
};

connectMongoDB();

module.exports = mongoose;
