import { InventorySnapshot, IInventorySnapshot, Brand, FetchInventoryRequest, InventoryResponse } from '../models/inventory.model';
import { BrandAdapterRegistry } from '../adapters/BrandAdapter';
import { CacheService } from './cache.service';
import { logger } from '../utils/logger';

export class InventoryService {
  private cacheService: CacheService;

  constructor() {
    this.cacheService = new CacheService();
  }

  /**
   * Fetch inventory for a specific brand and store
   */
  async fetchInventory(request: FetchInventoryRequest): Promise<InventoryResponse> {
    const { brand, storeId } = request;
    
    logger.info(`Fetching inventory for ${brand} store ${storeId}`);

    // Check cache first
    const cacheKey = `${brand}:${storeId}`;
    const cached = this.cacheService.get<InventoryResponse>(cacheKey);
    
    if (cached) {
      logger.info(`Cache hit for ${cacheKey}`);
      return {
        ...cached,
        metadata: {
          ...cached.metadata!,
          cacheHit: true
        }
      };
    }

    // Get the appropriate adapter
    const adapter = BrandAdapterRegistry.get(brand);
    if (!adapter) {
      throw new Error(`No adapter found for brand: ${brand}`);
    }

    // Validate store ID
    if (!adapter.validateStoreId(storeId)) {
      throw new Error(`Invalid store ID ${storeId} for brand ${brand}`);
    }

    try {
      // Fetch real-time data from the adapter
      const startTime = Date.now();
      const fetchResult = await adapter.fetchInventory(storeId);
      const fetchDuration = Date.now() - startTime;

      // Calculate metadata
      const totalItems = fetchResult.items.length;
      const availableItems = fetchResult.items.filter(item => item.available).length;

      // Create inventory snapshot
      const snapshot: Partial<IInventorySnapshot> = {
        brand,
        storeId,
        storeName: fetchResult.storeInfo.storeName,
        storeAddress: fetchResult.storeInfo.storeAddress,
        items: fetchResult.items,
        fetchedAt: new Date(),
        lastRefreshedAt: new Date(),
        metadata: {
          totalItems,
          availableItems,
          fetchDuration
        }
      };

      // Save to database
      const savedSnapshot = await this.saveSnapshot(snapshot);

      // Prepare response
      const response: InventoryResponse = {
        brand,
        storeId,
        storeName: savedSnapshot.storeName,
        items: savedSnapshot.items,
        lastRefreshedAt: savedSnapshot.lastRefreshedAt,
        metadata: {
          totalItems,
          availableItems,
          cacheHit: false
        }
      };

      // Cache the response
      this.cacheService.set(cacheKey, response);

      logger.info(`Successfully fetched inventory for ${brand} store ${storeId}. Items: ${totalItems}, Available: ${availableItems}`);
      
      return response;
    } catch (error: any) {
      logger.error(`Error fetching inventory for ${brand} store ${storeId}:`, error);
      
      // Try to return the last known good snapshot from DB
      const lastSnapshot = await this.getLatestSnapshot(brand, storeId);
      if (lastSnapshot) {
        logger.info(`Returning stale data for ${brand} store ${storeId}`);
        return {
          brand,
          storeId,
          storeName: lastSnapshot.storeName,
          items: lastSnapshot.items,
          lastRefreshedAt: lastSnapshot.lastRefreshedAt,
          metadata: {
            totalItems: lastSnapshot.metadata?.totalItems || 0,
            availableItems: lastSnapshot.metadata?.availableItems || 0,
            cacheHit: false
          }
        };
      }
      
      throw error;
    }
  }

  /**
   * Get the latest inventory snapshot for a brand and store
   */
  async getLatestInventory(brand: Brand, storeId: string): Promise<InventoryResponse | null> {
    // Check cache first
    const cacheKey = `${brand}:${storeId}`;
    const cached = this.cacheService.get<InventoryResponse>(cacheKey);
    
    if (cached) {
      return {
        ...cached,
        metadata: {
          ...cached.metadata!,
          cacheHit: true
        }
      };
    }

    // Get from database
    const snapshot = await this.getLatestSnapshot(brand, storeId);
    
    if (!snapshot) {
      return null;
    }

    const response: InventoryResponse = {
      brand,
      storeId,
      storeName: snapshot.storeName,
      items: snapshot.items,
      lastRefreshedAt: snapshot.lastRefreshedAt,
      metadata: {
        totalItems: snapshot.metadata?.totalItems || 0,
        availableItems: snapshot.metadata?.availableItems || 0,
        cacheHit: false
      }
    };

    // Cache it for next time
    this.cacheService.set(cacheKey, response);

    return response;
  }

  /**
   * Get inventory history for analytics
   */
  async getInventoryHistory(brand: Brand, storeId: string, days: number = 7): Promise<IInventorySnapshot[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    return InventorySnapshot.find({
      brand,
      storeId,
      fetchedAt: { $gte: since }
    })
    .sort({ fetchedAt: -1 })
    .limit(100)
    .exec();
  }

  /**
   * Get available stores for a brand
   */
  async getAvailableStores(brand: Brand): Promise<any[]> {
    const adapter = BrandAdapterRegistry.get(brand);
    if (!adapter) {
      throw new Error(`No adapter found for brand: ${brand}`);
    }

    return adapter.getAvailableStores();
  }

  /**
   * Get all supported brands
   */
  getSupportedBrands(): Brand[] {
    return BrandAdapterRegistry.getSupportedBrands();
  }

  /**
   * Save inventory snapshot to database
   */
  private async saveSnapshot(snapshot: Partial<IInventorySnapshot>): Promise<IInventorySnapshot> {
    const newSnapshot = new InventorySnapshot(snapshot);
    return newSnapshot.save();
  }

  /**
   * Get the latest snapshot from database
   */
  private async getLatestSnapshot(brand: Brand, storeId: string): Promise<IInventorySnapshot | null> {
    return InventorySnapshot.findOne({
      brand,
      storeId
    })
    .sort({ fetchedAt: -1 })
    .exec();
  }

  /**
   * Clean up old snapshots (keep last 30 days)
   */
  async cleanupOldSnapshots(): Promise<void> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await InventorySnapshot.deleteMany({
      fetchedAt: { $lt: thirtyDaysAgo }
    });

    logger.info(`Cleaned up ${result.deletedCount} old inventory snapshots`);
  }
}
