import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { logger } from '../server/utils/logger';

dotenv.config();

async function setupDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventory-fetcher');
    logger.info('Connected to MongoDB');

    // Create indexes
    const db : any = mongoose.connection.db;
    
    // Create indexes for inventory snapshots
    await db.collection('inventorysnapshots').createIndexes([
      { key: { brand: 1, storeId: 1, fetchedAt: -1 } },
      { key: { lastRefreshedAt: -1 } },
      { key: { createdAt: 1 }, expireAfterSeconds: 2592000 } // TTL index: 30 days
    ]);

    logger.info('Database indexes created successfully');
    
    // Create initial test data (optional)
    const createTestData = process.argv.includes('--test-data');
    if (createTestData) {
      logger.info('Creating test data...');
      // Add test data creation logic here if needed
    }

    logger.info('Database setup completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Database setup failed:', error);
    process.exit(1);
  }
}

setupDatabase();
