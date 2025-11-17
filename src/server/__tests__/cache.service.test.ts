import { CacheService } from '../services/cache.service';

describe('CacheService', () => {
  let cacheService: CacheService;

  beforeEach(() => {
    // Create cache with 1 second TTL for testing
    cacheService = new CacheService(1);
  });

  afterEach(() => {
    cacheService.clear();
  });

  describe('get and set', () => {
    it('should store and retrieve values', () => {
      const key = 'test-key';
      const value = { data: 'test-data' };

      cacheService.set(key, value);
      const retrieved = cacheService.get(key);

      expect(retrieved).toEqual(value);
    });

    it('should return null for non-existent keys', () => {
      const retrieved = cacheService.get('non-existent');
      expect(retrieved).toBeNull();
    });

    it('should overwrite existing values', () => {
      const key = 'test-key';
      const value1 = { data: 'value1' };
      const value2 = { data: 'value2' };

      cacheService.set(key, value1);
      cacheService.set(key, value2);
      const retrieved = cacheService.get(key);

      expect(retrieved).toEqual(value2);
    });
  });

  describe('TTL expiration', () => {
    it('should expire entries after TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };

      cacheService.set(key, value);
      expect(cacheService.get(key)).toEqual(value);

      // Wait for TTL to expire (1 second + buffer)
      await new Promise(resolve => setTimeout(resolve, 1100));

      expect(cacheService.get(key)).toBeNull();
    });

    it('should not expire entries before TTL', async () => {
      const key = 'test-key';
      const value = { data: 'test-data' };

      cacheService.set(key, value);
      
      // Wait for half the TTL
      await new Promise(resolve => setTimeout(resolve, 500));

      expect(cacheService.get(key)).toEqual(value);
    });
  });

  describe('delete', () => {
    it('should delete existing keys', () => {
      const key = 'test-key';
      const value = { data: 'test-data' };

      cacheService.set(key, value);
      const deleted = cacheService.delete(key);

      expect(deleted).toBe(true);
      expect(cacheService.get(key)).toBeNull();
    });

    it('should return false when deleting non-existent keys', () => {
      const deleted = cacheService.delete('non-existent');
      expect(deleted).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all entries', () => {
      cacheService.set('key1', 'value1');
      cacheService.set('key2', 'value2');
      cacheService.set('key3', 'value3');

      expect(cacheService.size()).toBe(3);

      cacheService.clear();

      expect(cacheService.size()).toBe(0);
      expect(cacheService.get('key1')).toBeNull();
      expect(cacheService.get('key2')).toBeNull();
      expect(cacheService.get('key3')).toBeNull();
    });
  });

  describe('has', () => {
    it('should return true for existing keys', () => {
      const key = 'test-key';
      cacheService.set(key, 'value');

      expect(cacheService.has(key)).toBe(true);
    });

    it('should return false for non-existent keys', () => {
      expect(cacheService.has('non-existent')).toBe(false);
    });

    it('should return false for expired keys', async () => {
      const key = 'test-key';
      cacheService.set(key, 'value');

      await new Promise(resolve => setTimeout(resolve, 1100));

      expect(cacheService.has(key)).toBe(false);
    });
  });

  describe('keys', () => {
    it('should return all cache keys', () => {
      cacheService.set('key1', 'value1');
      cacheService.set('key2', 'value2');
      cacheService.set('key3', 'value3');

      const keys = cacheService.keys();

      expect(keys).toContain('key1');
      expect(keys).toContain('key2');
      expect(keys).toContain('key3');
      expect(keys.length).toBe(3);
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      cacheService.set('key1', 'value1');
      cacheService.set('key2', 'value2');

      const stats = cacheService.getStats();

      expect(stats.size).toBe(2);
      expect(stats.ttl).toBe(1);
      expect(stats.entries).toHaveLength(2);
      expect(stats.entries[0]).toHaveProperty('key');
      expect(stats.entries[0]).toHaveProperty('age');
    });
  });
});
