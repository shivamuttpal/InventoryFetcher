import mongoose, { Schema, Document } from 'mongoose';

// Enums
export enum Brand {
  HM = 'H&M',
  UNIQLO = 'UNIQLO',
  ZARA = 'ZARA'
}

export enum Size {
  XS = 'XS',
  S = 'S',
  M = 'M',
  L = 'L',
  XL = 'XL',
  XXL = 'XXL'
}

// Interfaces
export interface IProduct {
  sku: string;
  name: string;
  brand: Brand;
  price: number;
  currency: string;
  imageUrl?: string;
  productUrl?: string;
}

export interface IInventoryItem {
  sku: string;
  name: string;
  size: string;
  color?: string;
  quantity: number;
  available: boolean;
  pickupEligible: boolean;
  price?: number;
}

export interface IInventorySnapshot extends Document {
  brand: Brand;
  storeId: string;
  storeName: string;
  storeAddress?: string;
  items: IInventoryItem[];
  fetchedAt: Date;
  lastRefreshedAt: Date;
  metadata?: {
    totalItems: number;
    availableItems: number;
    fetchDuration?: number;
  };
}

// Schema
const InventoryItemSchema = new Schema<IInventoryItem>({
  sku: { type: String, required: true },
  name: { type: String, required: true },
  size: { type: String, required: true },
  color: { type: String },
  quantity: { type: Number, required: true, min: 0 },
  available: { type: Boolean, required: true },
  pickupEligible: { type: Boolean, required: true },
  price: { type: Number }
});

const InventorySnapshotSchema = new Schema<IInventorySnapshot>({
  brand: {
    type: String,
    required: true,
    enum: Object.values(Brand)
  },
  storeId: {
    type: String,
    required: true,
    index: true
  },
  storeName: {
    type: String,
    required: true
  },
  storeAddress: String,
  items: [InventoryItemSchema],
  fetchedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  lastRefreshedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  metadata: {
    totalItems: Number,
    availableItems: Number,
    fetchDuration: Number
  }
}, {
  timestamps: true
});

// Indexes for performance
InventorySnapshotSchema.index({ brand: 1, storeId: 1, fetchedAt: -1 });
InventorySnapshotSchema.index({ lastRefreshedAt: -1 });

// Model
export const InventorySnapshot = mongoose.model<IInventorySnapshot>('InventorySnapshot', InventorySnapshotSchema);

// DTOs
export interface FetchInventoryRequest {  
  brand: Brand;
  storeId: string;
}

export interface InventoryResponse {
  brand: Brand;
  storeId: string;
  storeName: string;
  items: IInventoryItem[];
  lastRefreshedAt: Date;
  metadata?: {
    totalItems: number;
    availableItems: number;
    cacheHit?: boolean;
  };
}
