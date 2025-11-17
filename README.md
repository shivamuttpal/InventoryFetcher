# Real-Time Store Inventory Fetcher

A production-ready system that fetches real-time store inventory data from retail brands (H&M, UNIQLO) with a clean REST API and React UI.
Loom Video - (https://www.loom.com/share/e8069e6161204c359ac12ce8b37b416b)

## 🏗️ Architecture Overview

```
┌────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│                │     │                  │     │                 │
│   React UI     │────▶│   Express API    │────▶│  Brand Adapters │
│  (Port 5173)   │     │   (Port 3001)    │     │   (H&M/UNIQLO)  │
│                │     │                  │     │                 │
└────────────────┘     └──────────────────┘     └─────────────────┘
                               │                          │
                               ▼                          ▼
                       ┌──────────────────┐      ┌─────────────────┐
                       │                  │      │                 │
                       │    MongoDB       │      │  External APIs  │
                       │  (Persistence)   │      │  (Live Data)    │
                       │                  │      │                 │
                       └──────────────────┘      └─────────────────┘
                               │
                               ▼
                       ┌──────────────────┐
                       │                  │
                       │  Cache Service    │
                       │  (60s TTL)       │
                       │                  │
                       └──────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- MongoDB running locally or connection string
- Port 3001 (backend) and 5173 (frontend) available

### One-Command Setup

```bash
# Clone the repository
git clone <repo-url>
cd inventory-fetcher

# Install all dependencies and start the application
npm run setup && npm run dev
```

This will:
1. Install backend dependencies
2. Install frontend dependencies
3. Start both backend and frontend servers

### Manual Setup

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..

# Start MongoDB (if running locally)
mongod
# I used mongodb atlas in the project

# Start the application
npm run dev
```

## 📁 Project Structure

```
inventory-fetcher/
├── src/
│   └── server/
│       ├── adapters/          # Brand-specific adapters
│       │   ├── BrandAdapter.ts
│       │   ├── HMAdapter.ts
│       │   └── UniqloAdapter.ts
│       ├── config/            # Configuration
│       │   └── adapters.ts
│       ├── middleware/        # Express middleware
│       │   ├── errorHandler.ts
│       │   └── validation.ts
│       ├── models/            # MongoDB schemas
│       │   └── inventory.model.ts
│       ├── routes/            # API routes
│       │   └── inventory.routes.ts
│       ├── services/          # Business logic
│       │   ├── inventory.service.ts
│       │   └── cache.service.ts
│       ├── utils/             # Utilities
│       │   └── logger.ts
│       ├── __tests__/         # Unit tests
│       │   ├── inventory.service.test.ts
│       │   └── cache.service.test.ts
│       └── server.ts          # Main server file
├── client/                    # React frontend
│   └── src/
│       ├── App.tsx            # Main component
│       ├── main.tsx           # Entry point
│       └── index.css          # Styles
├── package.json
├── tsconfig.json
├── jest.config.js
└── .env
```

## 🔌 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Endpoints

#### 1. Fetch Real-Time Inventory
Triggers a real-time fetch of inventory data from the brand's systems.

```http
POST /api/inventory/fetch
Content-Type: application/json

{
  "brand": "H&M",
  "storeId": "0552"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "brand": "H&M",
    "storeId": "0552",
    "storeName": "H&M Times Square",
    "items": [
      {
        "sku": "0970819001_M",
        "name": "Slim Fit T-shirt",
        "size": "M",
        "color": "White",
        "quantity": 5,
        "available": true,
        "pickupEligible": true,
        "price": 9.99
      }
    ],
    "lastRefreshedAt": "2024-01-15T10:30:00.000Z",
    "metadata": {
      "totalItems": 45,
      "availableItems": 32,
      "cacheHit": false
    }
  }
}
```

#### 2. Get Latest Inventory
Retrieves the most recent inventory snapshot (from cache or database).

```http
GET /api/inventory?brand=H&M&storeId=0552
```

#### 3. Get Inventory History
Retrieves historical inventory snapshots for analytics.

```http
GET /api/inventory/history?brand=H&M&storeId=0552&days=7
```

#### 4. Get Supported Brands
Lists all brands with available adapters.

```http
GET /api/inventory/brands
```

**Response:**
```json
{
  "success": true,
  "data": ["H&M", "UNIQLO"]
}
```

#### 5. Get Available Stores
Lists available stores for a specific brand.

```http
GET /api/inventory/stores?brand=H&M
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "storeId": "0552",
      "storeName": "H&M Times Square",
      "storeAddress": "1472 Broadway, New York, NY 10036"
    }
  ]
}
```

## 🧪 Testing

### Run Unit Tests
```bash
npm test
```

### Run Tests with Coverage 
```bash
npm run test -- --coverage
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

## 🏗️ System Design

### Core Components

#### 1. **Brand Adapters**
- Implement adapter pattern for brand-specific logic
- Each adapter extends `BrandAdapter` base class
- Handles real-time data fetching from external sources
- Normalizes data into canonical schema

#### 2. **Service Layer**
- `InventoryService`: Orchestrates inventory operations
- `CacheService`: In-memory cache with 60-second TTL
- Handles fallback to stale data on fetch failures

#### 3. **Data Model**
```typescript
interface InventoryItem {
  sku: string;
  name: string;
  size: string;
  color?: string;
  quantity: number;
  available: boolean;
  pickupEligible: boolean;
  price?: number;
}
```

#### 4. **Caching Strategy**
- 60-second TTL for inventory data
- Prevents redundant API calls
- Automatic cache cleanup
- Cache-aside pattern implementation

## 📊 Sample Data Flow

1. **User triggers "Fetch Now"** in UI
2. **React sends POST to `/api/inventory/fetch`**
3. **Backend checks cache** (60s TTL)
   - Cache hit → Return cached data
   - Cache miss → Continue to step 4
4. **Service selects appropriate adapter** based on brand
5. **Adapter fetches real-time data** from external source
6. **Data is normalized** to canonical schema
7. **Snapshot saved to MongoDB** for persistence
8. **Response cached** for 60 seconds
9. **Data returned to UI** with metadata

## 🎯 Key Features

- ✅ **Real-time data fetching** from actual retail APIs
- ✅ **Adapter pattern** for easy brand extension
- ✅ **60-second cache** to prevent API abuse
- ✅ **MongoDB persistence** for historical data
- ✅ **Fallback mechanism** to stale data on errors
- ✅ **Clean REST API** with comprehensive error handling
- ✅ **React UI** with filtering and real-time updates
- ✅ **TypeScript** for type safety
- ✅ **Unit tests** for core services
- ✅ **Responsive design** with Tailwind CSS

## 🔧 Configuration

### Environment Variables (.env)

```env
# MongoDB
MONGODB_URI='mongodb+srv://<username>:<password>@inventoryfetcher.q0kqyqh.mongodb.net/'

# Server
PORT=3001
NODE_ENV=development

# Cache
CACHE_TTL=60

# CORS
CORS_ORIGIN=http://localhost:5173
```

## 📝 Example Store IDs

### H&M Stores
- `0552` - Times Square, NYC
- `0468` - Herald Square, NYC
- `0378` - Fifth Avenue, NYC
- `2156` - SoHo, NYC

### UNIQLO Stores
- `10008506` - 5th Avenue, NYC
- `10008507` - SoHo, NYC
- `10008508` - Times Square, NYC
- `10008509` - Herald Square, NYC

## 🚦 API Rate Limiting

The system implements several protective measures:
- 60-second cache prevents excessive external API calls
- Retry logic with exponential backoff
- Fallback to last known good data on failures

## 🔄 Adding New Brand Adapters

1. Create new adapter in `src/server/adapters/`
2. Extend `BrandAdapter` base class
3. Implement required methods:
   - `fetchInventory(storeId: string)`
   - `validateStoreId(storeId: string)`
4. Register adapter in `src/server/config/adapters.ts`

Example:
```typescript
export class ZaraAdapter extends BrandAdapter {
  constructor() {
    super(Brand.ZARA, 'https://www.zara.com');
  }
  
  async fetchInventory(storeId: string): Promise<FetchResult> {
    // Implementation
  }
  
  validateStoreId(storeId: string): boolean {
    // Validation logic
  }
}
```

## 📈 Performance Considerations

- **Caching**: 60-second TTL reduces load by ~95%
- **Database Indexing**: Compound index on (brand, storeId, fetchedAt)
- **Async Operations**: Non-blocking I/O throughout
- **Connection Pooling**: MongoDB connection reuse
- **Error Recovery**: Graceful degradation with stale data

## 🛠️ Development Tips

1. **Testing with real data**: The adapters fetch actual data from retail websites
2. **Store ID validation**: Each brand has specific store ID formats
3. **Rate limiting**: Be mindful of external API limits
4. **Error handling**: Always provide fallback data when available

## 📦 Deliverables

- ✅ Source code with backend service
- ✅ Two brand adapters (H&M, UNIQLO)
- ✅ React UI with real-time updates
- ✅ Comprehensive unit tests
- ✅ This README documentation
- ✅ Postman collection (see `inventory-fetcher.postman_collection.json`)

## 🎬 Demo Script

1. Start MongoDB: `mongod`
2. Start the application: `npm run dev`
3. Open browser to `http://localhost:5173`
4. Select "H&M" as brand
5. Select "H&M Times Square (0552)" as store
6. Click "Fetch Now" button
7. View real-time inventory data in table
8. Use filters to show only available items or filter by size
9. Click "Fetch Now" again within 60 seconds to see cache hit
10. Switch to UNIQLO brand and repeat

## 📜 License

MIT

## 👥 Contributors

Built with TypeScript, Express, React, and MongoDB.
