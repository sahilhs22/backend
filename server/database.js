const mongoose = require('mongoose');
require('dotenv').config();

// MongoDB connection string - can be local or Azure Cosmos DB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bmi_calculator';

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('📁 Connected to MongoDB database');
  })
  .catch((err) => {
    console.error('Error connecting to MongoDB:', err.message);
  });

// BMI Record Schema
const bmiRecordSchema = new mongoose.Schema({
  uuid: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    required: true,
    min: 1,
    max: 120
  },
  height: {
    type: Number,
    required: true,
    min: 0.1
  },
  weight: {
    type: Number,
    required: true,
    min: 0.1
  },
  bmi: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Underweight', 'Normal weight', 'Overweight', 'Obesity']
  }
}, {
  timestamps: true
});

const BMIRecord = mongoose.model('BMIRecord', bmiRecordSchema);

module.exports = { BMIRecord, mongoose };