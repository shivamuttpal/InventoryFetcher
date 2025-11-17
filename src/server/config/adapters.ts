import { BrandAdapterRegistry } from '../adapters/BrandAdapter';
import { HMAdapter } from '../adapters/HMAdapter';
import { UniqloAdapter } from '../adapters/UniqloAdapter';
import { Brand } from '../models/inventory.model';
import { logger } from '../utils/logger';

export const initializeAdapters = () => {
  // Register H&M adapter
  BrandAdapterRegistry.register(Brand.HM, new HMAdapter());
  logger.info('Registered H&M adapter');

  // Register UNIQLO adapter
  BrandAdapterRegistry.register(Brand.UNIQLO, new UniqloAdapter());
  logger.info('Registered UNIQLO adapter');

  // Log all registered adapters
  const brands = BrandAdapterRegistry.getSupportedBrands();
  logger.info(`Initialized ${brands.length} brand adapters: ${brands.join(', ')}`);
};

// Initialize adapters on import
initializeAdapters();
