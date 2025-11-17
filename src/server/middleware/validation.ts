import { Request, Response, NextFunction } from 'express';
import { Brand } from '../models/inventory.model';

export const validateRequest = (req: Request, res: Response, next: NextFunction) => {
  // Add any request validation logic here
  // For now, we'll just ensure content-type is correct for POST requests
  if (req.method === 'POST' && !req.is('application/json')) {
    return res.status(400).json({
      error: 'Content-Type must be application/json'
    });
  }
  
  next();
};

export const validateBrand = (brand: string): boolean => {
  return Object.values(Brand).includes(brand as Brand);
};

export const validateStoreId = (storeId: string): boolean => {
  // Basic validation - should be a non-empty string
  return typeof storeId === 'string' && storeId.length > 0;
};
