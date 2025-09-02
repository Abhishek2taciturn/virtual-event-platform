const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/virtual-event-platform',
      {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }
    );

    console.log(`📊 MongoDB Connected: ${conn.connection.host}`);
    
    // Create indexes for better performance
    await createIndexes();
    
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

const createIndexes = async () => {
  try {
    // User indexes
    await mongoose.model('User').createIndexes({ email: 1 });
    await mongoose.model('User').createIndexes({ username: 1 });
    
    // Event indexes
    await mongoose.model('Event').createIndexes({ startDate: 1 });
    await mongoose.model('Event').createIndexes({ status: 1 });
    await mongoose.model('Event').createIndexes({ category: 1 });
    
    // Session indexes
    await mongoose.model('Session').createIndexes({ eventId: 1, startTime: 1 });
    
    // Chat indexes
    await mongoose.model('ChatMessage').createIndexes({ sessionId: 1, timestamp: 1 });
    
    console.log('✅ Database indexes created successfully');
  } catch (error) {
    console.log('⚠️ Index creation warning:', error.message);
  }
};

module.exports = connectDB;
