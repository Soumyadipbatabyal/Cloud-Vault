const mongoose = require('mongoose');

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    console.error('[Database Error] MONGODB_URI environment variable is not defined.');
    if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
      process.exit(1);
    }
    return null;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    })
    .then((conn) => {
      const host = conn.connection.host || 'MongoDB Atlas';
      console.log(`[Database] MongoDB Connected: ${host}`);
      return conn;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error(`[Database Error] Failed to connect to MongoDB: ${error.message}`);
      // In standalone production containers, exit so orchestrator restarts;
      // in serverless (Vercel) or non-production, return null so requests get 503 cleanly.
      if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
        process.exit(1);
      }
      return null;
    });

  return connectionPromise;
};

mongoose.connection.on('disconnected', () => {
  connectionPromise = null;
  console.warn('[Database] MongoDB connection lost. Attempting to reconnect...');
});

module.exports = connectDB;
