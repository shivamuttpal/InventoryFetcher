import { IInventoryItem, Brand } from '../models/inventory.model';

export interface StoreInfo {
  storeId: string;
  storeName: string;
  storeAddress?: string;
}

export interface FetchResult {
  items: IInventoryItem[];
  storeInfo: StoreInfo;
  fetchDuration: number;
}

export abstract class BrandAdapter {
  protected brand: Brand;
  protected baseUrl: string;

  constructor(brand: Brand, baseUrl: string) {
    this.brand = brand;
    this.baseUrl = baseUrl;
  }

  /**
   * Fetch inventory for a specific store
   */
  abstract fetchInventory(storeId: string): Promise<FetchResult>;

  /**
   * Validate if a store ID is valid for this brand
   */
  abstract validateStoreId(storeId: string): boolean;

  /**
   * Get list of available stores (optional)
   */
  async getAvailableStores(): Promise<StoreInfo[]> {
    return [];
  }

  /**
   * Parse size from various formats
   */
  protected normalizeSize(size: string): string {
    const sizeMap: { [key: string]: string } = {
      'extra small': 'XS',
      'small': 'S',
      'medium': 'M',
      'large': 'L',
      'extra large': 'XL',
      'xxl': 'XXL',
      '2xl': 'XXL'
    };

    const normalized = size.toLowerCase().trim();
    return sizeMap[normalized] || size.toUpperCase();
  }

  /**
   * Extract quantity from various formats
   */
  protected extractQuantity(text: string): number {
    const match = text.match(/\d+/);
    return match ? parseInt(match[0], 10) : 0;
  }

  /**
   * Helper to make HTTP requests with retry logic
   */
  protected async fetchWithRetry(url: string, options: any = {}, retries = 3): Promise<any> {
    for (let i = 0; i < retries; i++) {
      try {
        const axios = require('axios');
        const response = await axios({
          url,
          ...options,
          timeout: 10000,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            ...options.headers
          }
        });
        return response.data;
      } catch (error: any) {
        if (i === retries - 1) {
          throw new Error(`Failed to fetch after ${retries} attempts: ${error.message}`);
        }
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
      }
    }
  }
}

export class BrandAdapterRegistry {
  private static adapters: Map<Brand, BrandAdapter> = new Map();

  static register(brand: Brand, adapter: BrandAdapter): void {
    this.adapters.set(brand, adapter);
  }

  static get(brand: Brand): BrandAdapter | undefined {
    return this.adapters.get(brand);
  }

  static getAll(): Map<Brand, BrandAdapter> {
    return this.adapters;
  }

  static getSupportedBrands(): Brand[] {
    return Array.from(this.adapters.keys());
  }
}
