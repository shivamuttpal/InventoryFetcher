import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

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

interface InventoryData {
  brand: string;
  storeId: string;
  storeName: string;
  items: InventoryItem[];
  lastRefreshedAt: string;
  metadata?: {
    totalItems: number;
    availableItems: number;
    cacheHit?: boolean;
  };
}

interface StoreInfo {
  storeId: string;
  storeName: string;
  storeAddress?: string;
}

function App() {
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedStore, setSelectedStore] = useState<string>('');
  const [brands, setBrands] = useState<string[]>([]);
  const [stores, setStores] = useState<StoreInfo[]>([]);
  const [inventory, setInventory] = useState<InventoryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);
  const [filterSize, setFilterSize] = useState<string>('');
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);

  // Load supported brands on mount
  useEffect(() => {
    loadBrands();
  }, []);

  // Load stores when brand changes
  useEffect(() => {
    if (selectedBrand) {
      loadStores(selectedBrand);
    }
  }, [selectedBrand]);

  const loadBrands = async () => {
    try {
      const response = await axios.get('/api/inventory/brands');
      setBrands(response.data.data);
      if (response.data.data.length > 0) {
        setSelectedBrand(response.data.data[0]);
      }
    } catch (err) {
      console.error('Failed to load brands:', err);
      setError('Failed to load brands');
    }
  };

  const loadStores = async (brand: string) => {
    try {
      const response = await axios.get(`/api/inventory/stores?brand=${brand}`);
      setStores(response.data.data);
      if (response.data.data.length > 0) {
        setSelectedStore(response.data.data[0].storeId);
      }
    } catch (err) {
      console.error('Failed to load stores:', err);
      setError('Failed to load stores');
    }
  };

  const fetchInventory = async () => {
    if (!selectedBrand || !selectedStore) {
      setError('Please select a brand and store');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await axios.post('/api/inventory/fetch', {
        brand: selectedBrand,
        storeId: selectedStore
      });

      setInventory(response.data.data);
      setLastFetchTime(new Date());
    } catch (err: any) {
      console.error('Failed to fetch inventory:', err);
      setError(err.response?.data?.error || 'Failed to fetch inventory');
    } finally {
      setLoading(false);
    }
  };

  const getTimeSinceLastRefresh = () => {
    if (!lastFetchTime) return null;
    const seconds = Math.floor((new Date().getTime() - lastFetchTime.getTime()) / 1000);
    if (seconds < 60) return `${seconds} seconds ago`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  };

  const filteredItems = inventory?.items.filter(item => {
    if (showOnlyAvailable && !item.available) return false;
    if (filterSize && item.size !== filterSize) return false;
    return true;
  }) || [];

  const uniqueSizes = Array.from(new Set(inventory?.items.map(item => item.size) || [])).sort();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
            Real-Time Store Inventory Fetcher
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Select a brand and store to fetch live inventory data
          </p>
        </header>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Brand
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                disabled={loading}
              >
                <option value="">Select a brand</option>
                {brands.map(brand => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Store
              </label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                disabled={loading || !selectedBrand}
              >
                <option value="">Select a store</option>
                {stores.map(store => (
                  <option key={store.storeId} value={store.storeId}>
                    {store.storeName} ({store.storeId})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={fetchInventory}
                disabled={loading || !selectedBrand || !selectedStore}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Fetching...
                  </span>
                ) : (
                  'Fetch Now'
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
              <span className="block sm:inline">{error}</span>
            </div>
          )}
        </div>

        {inventory && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                  {inventory.storeName}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {inventory.metadata?.totalItems} items • {inventory.metadata?.availableItems} available
                  {inventory.metadata?.cacheHit && ' (cached)'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Last refreshed: {new Date(inventory.lastRefreshedAt).toLocaleTimeString()}
                </p>
                {getTimeSinceLastRefresh() && (
                  <p className="text-xs text-gray-500">{getTimeSinceLastRefresh()}</p>
                )}
              </div>
            </div>

            <div className="flex gap-4 mb-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="showAvailable"
                  checked={showOnlyAvailable}
                  onChange={(e) => setShowOnlyAvailable(e.target.checked)}
                  className="mr-2"
                />
                <label htmlFor="showAvailable" className="text-sm text-gray-700 dark:text-gray-300">
                  Show only available
                </label>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-700 dark:text-gray-300">
                  Filter by size:
                </label>
                <select
                  className="px-2 py-1 text-sm border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  value={filterSize}
                  onChange={(e) => setFilterSize(e.target.value)}
                >
                  <option value="">All sizes</option>
                  {uniqueSizes.map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      SKU
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Product Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Size
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Color
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Pickup
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredItems.map((item, index) => (
                    <tr key={`${item.sku}-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                        {item.sku}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.size}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.color || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.quantity}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.price ? `$${item.price.toFixed(2)}` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          item.available 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {item.available ? 'Available' : 'Out of Stock'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          item.pickupEligible 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {item.pickupEligible ? 'Eligible' : 'Not Eligible'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {filteredItems.length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No items found matching your filters
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
