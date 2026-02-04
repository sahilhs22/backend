const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const { BMIRecord } = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// BMI calculation function
function calculateBMI(weight, height) {
  const bmi = weight / (height * height);
  let category;
  
  if (bmi < 18.5) {
    category = 'Underweight';
  } else if (bmi < 25) {
    category = 'Normal weight';
  } else if (bmi < 30) {
    category = 'Overweight';
  } else {
    category = 'Obesity';
  }
  
  return {
    bmi: Math.round(bmi * 100) / 100,
    category
  };
}

// Routes
app.get('/', (req, res) => {
  res.json({
    message: 'BMI Calculator API is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'BMI Calculator API is healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Calculate and store BMI
app.post('/api/bmi/calculate', async (req, res) => {
  try {
    const { name, age, height, weight } = req.body;
    
    // Validation
    if (!name || !age || !height || !weight) {
      return res.status(400).json({
        error: 'Name, age, height, and weight are required'
      });
    }
    
    if (age < 1 || age > 120) {
      return res.status(400).json({
        error: 'Age must be between 1 and 120'
      });
    }
    
    if (height <= 0 || weight <= 0) {
      return res.status(400).json({
        error: 'Height and weight must be positive numbers'
      });
    }
    
    // Calculate BMI
    const { bmi, category } = calculateBMI(weight, height);
    
    // Create new record
    const newRecord = new BMIRecord({
      uuid: uuidv4(),
      name: name.trim(),
      age: parseInt(age),
      height: parseFloat(height),
      weight: parseFloat(weight),
      bmi,
      category
    });
    
    await newRecord.save();
    
    res.status(201).json({
      message: 'BMI calculated and saved successfully',
      data: {
        id: newRecord.uuid,
        name: newRecord.name,
        age: newRecord.age,
        height: newRecord.height,
        weight: newRecord.weight,
        bmi: newRecord.bmi,
        category: newRecord.category,
        createdAt: newRecord.createdAt
      }
    });
  } catch (error) {
    console.error('Error calculating BMI:', error);
    res.status(500).json({
      error: 'Failed to calculate and save BMI',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal Server Error'
    });
  }
});

// Get all BMI records
app.get('/api/bmi/records', async (req, res) => {
  try {
    const records = await BMIRecord.find()
      .sort({ createdAt: -1 })
      .limit(50);
    
    res.json({
      message: 'BMI records retrieved successfully',
      count: records.length,
      data: records.map(record => ({
        id: record.uuid,
        name: record.name,
        age: record.age,
        height: record.height,
        weight: record.weight,
        bmi: record.bmi,
        category: record.category,
        createdAt: record.createdAt
      }))
    });
  } catch (error) {
    console.error('Error fetching BMI records:', error);
    res.status(500).json({
      error: 'Failed to fetch BMI records',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal Server Error'
    });
  }
});

// Get BMI record by ID
app.get('/api/bmi/records/:id', async (req, res) => {
  try {
    const record = await BMIRecord.findOne({ uuid: req.params.id });
    
    if (!record) {
      return res.status(404).json({
        error: 'BMI record not found'
      });
    }
    
    res.json({
      message: 'BMI record retrieved successfully',
      data: {
        id: record.uuid,
        name: record.name,
        age: record.age,
        height: record.height,
        weight: record.weight,
        bmi: record.bmi,
        category: record.category,
        createdAt: record.createdAt
      }
    });
  } catch (error) {
    console.error('Error fetching BMI record:', error);
    res.status(500).json({
      error: 'Failed to fetch BMI record',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal Server Error'
    });
  }
});

// Delete BMI record
app.delete('/api/bmi/records/:id', async (req, res) => {
  try {
    const record = await BMIRecord.findOneAndDelete({ uuid: req.params.id });
    
    if (!record) {
      return res.status(404).json({
        error: 'BMI record not found'
      });
    }
    
    res.json({
      message: 'BMI record deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting BMI record:', error);
    res.status(500).json({
      error: 'Failed to delete BMI record',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal Server Error'
    });
  }
});

// Get BMI statistics
app.get('/api/bmi/stats', async (req, res) => {
  try {
    const totalRecords = await BMIRecord.countDocuments();
    const underweight = await BMIRecord.countDocuments({ category: 'Underweight' });
    const normal = await BMIRecord.countDocuments({ category: 'Normal weight' });
    const overweight = await BMIRecord.countDocuments({ category: 'Overweight' });
    const obesity = await BMIRecord.countDocuments({ category: 'Obesity' });
    
    res.json({
      message: 'BMI statistics retrieved successfully',
      data: {
        totalRecords,
        categoryBreakdown: {
          underweight,
          normal,
          overweight,
          obesity
        },
        serverInfo: {
          nodeVersion: process.version,
          platform: process.platform,
          architecture: process.arch,
          memoryUsage: process.memoryUsage()
        }
      }
    });
  } catch (error) {
    console.error('Error fetching BMI statistics:', error);
    res.status(500).json({
      error: 'Failed to fetch BMI statistics',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Internal Server Error'
    });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 BMI Calculator API running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📊 BMI Calculator: http://localhost:${PORT}/api/bmi/calculate`);
});

module.exports = app;