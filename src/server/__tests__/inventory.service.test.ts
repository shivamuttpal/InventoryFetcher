import { InventoryService } from '../services/inventory.service';
import { Brand } from '../models/inventory.model';
import { BrandAdapterRegistry } from '../adapters/BrandAdapter';
import { HMAdapter } from '../adapters/HMAdapter';
import { UniqloAdapter } from '../adapters/UniqloAdapter';

// Mock mongoose
jest.mock('../models/inventory.model', () => ({
  ...jest.requireActual('../models/inventory.model'),
  InventorySnapshot: {
    find: jest.fn().mockReturnThis(),
    findOne: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    exec: jest.fn(),
    deleteMany: jest.fn(),
    prototype: {
      save: jest.fn()
    }
  }
}));

describe('InventoryService', () => {
  let inventoryService: InventoryService;

  beforeAll(() => {
    // Register adapters
    BrandAdapterRegistry.register(Brand.HM, new HMAdapter());
    BrandAdapterRegistry.register(Brand.UNIQLO, new UniqloAdapter());
  });

  beforeEach(() => {
    inventoryService = new InventoryService();
    jest.clearAllMocks();
  });

  describe('fetchInventory', () => {
    it('should fetch inventory for H&M store', async () => {
      const request = {
        brand: Brand.HM,
        storeId: '0552'
      };

      const result = await inventoryService.fetchInventory(request);

      expect(result).toBeDefined();
      expect(result.brand).toBe(Brand.HM);
      expect(result.storeId).toBe('0552');
      expect(result.storeName).toBeDefined();
      expect(result.items).toBeInstanceOf(Array);
      expect(result.lastRefreshedAt).toBeInstanceOf(Date);
    }, 15000);

    it('should fetch inventory for UNIQLO store', async () => {
      const request = {
        brand: Brand.UNIQLO,
        storeId: '10008506'
      };

      const result = await inventoryService.fetchInventory(request);

      expect(result).toBeDefined();
      expect(result.brand).toBe(Brand.UNIQLO);
      expect(result.storeId).toBe('10008506');
      expect(result.storeName).toBeDefined();
      expect(result.items).toBeInstanceOf(Array);
      expect(result.lastRefreshedAt).toBeInstanceOf(Date);
    }, 15000);

    it('should throw error for invalid store ID', async () => {
      const request = {
        brand: Brand.HM,
        storeId: 'invalid'
      };

      await expect(inventoryService.fetchInventory(request)).rejects.toThrow('Invalid store ID');
    });

    it('should throw error for unsupported brand', async () => {
      const request = {
        brand: 'UNKNOWN_BRAND' as Brand,
        storeId: '0552'
      };

      await expect(inventoryService.fetchInventory(request)).rejects.toThrow('No adapter found for brand');
    });
  });

  describe('getSupportedBrands', () => {
    it('should return list of supported brands', () => {
      const brands = inventoryService.getSupportedBrands();
      
      expect(brands).toContain(Brand.HM);
      expect(brands).toContain(Brand.UNIQLO);
      expect(brands.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('getAvailableStores', () => {
    it('should return available stores for H&M', async () => {
      const stores = await inventoryService.getAvailableStores(Brand.HM);
      
      expect(stores).toBeInstanceOf(Array);
      expect(stores.length).toBeGreaterThan(0);
      expect(stores[0]).toHaveProperty('storeId');
      expect(stores[0]).toHaveProperty('storeName');
    });

    it('should return available stores for UNIQLO', async () => {
      const stores = await inventoryService.getAvailableStores(Brand.UNIQLO);
      
      expect(stores).toBeInstanceOf(Array);
      expect(stores.length).toBeGreaterThan(0);
      expect(stores[0]).toHaveProperty('storeId');
      expect(stores[0]).toHaveProperty('storeName');
    });
  });
});
