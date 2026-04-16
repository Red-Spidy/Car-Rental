const mongoose = require('mongoose');

async function testConnection() {
  try {
    console.log("Attempting to connect to MongoDB Atlas...");
    await mongoose.connect('mongodb+srv://devanshgupta2122_db_user:Devanshika%402119@sepm.lpi8ujd.mongodb.net/swiftrentals?retryWrites=true&w=majority', {
      serverSelectionTimeoutMS: 5000
    });
    console.log("Success! Connected to MongoDB Atlas.");
    process.exit(0);
  } catch (err) {
    console.error("Connection failed:", err.message);
    process.exit(1);
  }
}

testConnection();
