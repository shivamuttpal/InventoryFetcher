import { Router, Request, Response, NextFunction } from 'express';
import { InventoryService } from '../services/inventory.service';
import { Brand, FetchInventoryRequest } from '../models/inventory.model';
import { validateRequest } from '../middleware/validation';
import { logger } from '../utils/logger';

const router = Router();
const inventoryService = new InventoryService();

/**
 * POST /api/inventory/fetch
 * Trigger a real-time inventory fetch for a specific brand and store
 */
router.post('/fetch', validateRequest, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { brand, storeId } = req.body as FetchInventoryRequest;

    if (!brand || !storeId) {
      return res.status(400).json({
        error: 'Missing required fields: brand and storeId'
      });
    }

    if (!Object.values(Brand).includes(brand)) {
      return res.status(400).json({
        error: `Invalid brand. Supported brands: ${Object.values(Brand).join(', ')}`
      });
    }

    const inventory = await inventoryService.fetchInventory({ brand, storeId });
    
    res.json({
      success: true,
      data: inventory
    });
  } catch (error: any) {
    logger.error('Error in /fetch endpoint:', error);
    next(error);
  }
});

/**
 * GET /api/inventory
 * Get the latest inventory snapshot for a brand and store
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { brand, storeId } = req.query;

    if (!brand || !storeId) {
      return res.status(400).json({
        error: 'Missing required query parameters: brand and storeId'
      });
    }

    if (!Object.values(Brand).includes(brand as Brand)) {
      return res.status(400).json({
        error: `Invalid brand. Supported brands: ${Object.values(Brand).join(', ')}`
      });
    }

    const inventory = await inventoryService.getLatestInventory(
      brand as Brand,
      storeId as string
    );

    if (!inventory) {
      return res.status(404).json({
        error: 'No inventory data found for the specified brand and store'
      });
    }

    res.json({
      success: true,
      data: inventory
    });
  } catch (error: any) {
    logger.error('Error in GET /inventory endpoint:', error);
    next(error);
  }
});

/**
 * GET /api/inventory/history
 * Get inventory history for analytics
 */
router.get('/history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { brand, storeId, days } = req.query;

    if (!brand || !storeId) {
      return res.status(400).json({
        error: 'Missing required query parameters: brand and storeId'
      });
    }

    const history = await inventoryService.getInventoryHistory(
      brand as Brand,
      storeId as string,
      days ? parseInt(days as string, 10) : 7
    );

    res.json({
      success: true,
      data: history
    });
  } catch (error: any) {
    logger.error('Error in /history endpoint:', error);
    next(error);
  }
});

/**
 * GET /api/inventory/brands
 * Get list of supported brands
 */
router.get('/brands', (req: Request, res: Response) => {
  const brands = inventoryService.getSupportedBrands();
  
  res.json({
    success: true,
    data: brands
  });
});

/**
 * GET /api/inventory/stores
 * Get available stores for a brand
 */
router.get('/stores', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { brand } = req.query;

    if (!brand) {
      return res.status(400).json({
        error: 'Missing required query parameter: brand'
      });
    }

    if (!Object.values(Brand).includes(brand as Brand)) {
      return res.status(400).json({
        error: `Invalid brand. Supported brands: ${Object.values(Brand).join(', ')}`
      });
    }

    const stores = await inventoryService.getAvailableStores(brand as Brand);
    
    res.json({
      success: true,
      data: stores
    });
  } catch (error: any) {
    logger.error('Error in /stores endpoint:', error);
    next(error);
  }
});

/**
 * POST /api/inventory/cleanup
 * Cleanup old inventory snapshots
 */
router.post('/cleanup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await inventoryService.cleanupOldSnapshots();
    
    res.json({
      success: true,
      message: 'Old inventory snapshots cleaned up successfully'
    });
  } catch (error: any) {
    logger.error('Error in /cleanup endpoint:', error);
    next(error);
  }
});

export default router;
