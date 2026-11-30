import { api, type ApiResponse } from '../../../core/api';
import { CacheRepository } from '../../../core/offline/cacheRepository';
import { ConnectivityService } from '../../../core/offline/connectivityService';
import { FinancialGuard } from '../../../core/offline/financialGuard';
import { OfflineAccessPolicy } from '../../../core/offline/offlineAccessPolicy';
import type {
  ProductPublic,
  ProductCategoryPublic,
  StockLocationPublic,
  StockMovementPublic,
  StockItemPublic,
  InventorySummaryPublic,
  CreateProductInput,
  UpdateProductInput,
  CreateCategoryInput,
  OpeningStockInput,
  StockAdjustmentInput
} from '../types/inventory.types';

function generateIdempotencyKey(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export const inventoryService = {
  async getSummary(businessId: string) {
    return api.request<InventorySummaryPublic>(
      `/api/v1/businesses/${businessId}/inventory/summary`
    );
  },

  async listProducts(
    businessId: string,
    params: {
      search?: string;
      categoryId?: string;
      status?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<ApiResponse<{ products: ProductPublic[]; total: number; page: number; limit: number }>> {
    const cache = CacheRepository.getInstance();
    const connectivity = ConnectivityService.getInstance();
    const isFiltered = Boolean(params.search || params.categoryId || params.status);

    if (connectivity.isOnline()) {
      const q = new URLSearchParams();
      if (params.search) q.set('search', params.search);
      if (params.categoryId) q.set('categoryId', params.categoryId);
      if (params.status) q.set('status', params.status);
      if (params.page) q.set('page', params.page.toString());
      if (params.limit) q.set('limit', params.limit.toString());
      if (params.sortBy) q.set('sortBy', params.sortBy);
      if (params.sortOrder) q.set('sortOrder', params.sortOrder);

      const queryString = q.toString() ? `?${q.toString()}` : '';
      const res = await api.request<{ products: ProductPublic[]; total: number; page: number; limit: number }>(
        `/api/v1/businesses/${businessId}/products${queryString}`
      );

      if (res.success && res.data && !isFiltered) {
        await cache.saveSnapshot({
          userId: 'web_user',
          businessId,
          dataType: OfflineAccessPolicy.typeProductCatalog,
          recordKey: 'products_list',
          data: res.data,
        });
      }
      if (res.success) {
        return res;
      }
    }

    // Offline / fallback to cached catalog
    const cached = await cache.getSnapshot<{ products: ProductPublic[]; total: number; page: number; limit: number }>({
      userId: 'web_user',
      businessId,
      dataType: OfflineAccessPolicy.typeProductCatalog,
      recordKey: 'products_list',
    });

    if (cached) {
      let filtered = cached.products;
      if (params.search) {
        const s = params.search.toLowerCase();
        filtered = filtered.filter((p) => p.name.toLowerCase().includes(s) || (p.nameBn && p.nameBn.includes(s)) || p.sku.toLowerCase().includes(s));
      }
      if (params.categoryId) {
        filtered = filtered.filter((p) => p.categoryId === params.categoryId);
      }
      return {
        success: true,
        data: {
          products: filtered,
          total: filtered.length,
          page: 1,
          limit: 100,
        },
      };
    }

    return {
      success: false,
      error: {
        code: 'OFFLINE_NO_CACHE',
        message: 'No cached product data available offline.',
      },
    };
  },

  async getProduct(businessId: string, productId: string) {
    return api.request<ProductPublic>(
      `/api/v1/businesses/${businessId}/products/${productId}`
    );
  },

  async createProduct(businessId: string, input: CreateProductInput) {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      return {
        success: false,
        error: { code: 'OFFLINE_BLOCKED', message: guard.messageBn }
      };
    }
    return api.request<ProductPublic>(
      `/api/v1/businesses/${businessId}/products`,
      {
        method: 'POST',
        body: JSON.stringify(input)
      }
    );
  },

  async updateProduct(businessId: string, productId: string, input: UpdateProductInput) {
    return api.request<ProductPublic>(
      `/api/v1/businesses/${businessId}/products/${productId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(input)
      }
    );
  },

  async archiveProduct(businessId: string, productId: string) {
    return api.request<ProductPublic>(
      `/api/v1/businesses/${businessId}/products/${productId}/archive`,
      {
        method: 'POST'
      }
    );
  },

  async deleteProduct(businessId: string, productId: string) {
    return api.request<{ message: string }>(
      `/api/v1/businesses/${businessId}/products/${productId}`,
      {
        method: 'DELETE'
      }
    );
  },

  async listCategories(businessId: string) {
    return api.request<ProductCategoryPublic[]>(
      `/api/v1/businesses/${businessId}/product-categories`
    );
  },

  async createCategory(businessId: string, input: CreateCategoryInput) {
    return api.request<ProductCategoryPublic>(
      `/api/v1/businesses/${businessId}/product-categories`,
      {
        method: 'POST',
        body: JSON.stringify(input)
      }
    );
  },

  async listLocations(businessId: string) {
    return api.request<StockLocationPublic[]>(
      `/api/v1/businesses/${businessId}/inventory/locations`
    );
  },

  async listStockItems(
    businessId: string,
    params: {
      locationId?: string;
      lowStockOnly?: boolean;
      outOfStockOnly?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ) {
    const q = new URLSearchParams();
    if (params.locationId) q.set('locationId', params.locationId);
    if (params.lowStockOnly) q.set('lowStock', 'true');
    if (params.outOfStockOnly) q.set('outOfStock', 'true');
    if (params.page) q.set('page', params.page.toString());
    if (params.limit) q.set('limit', params.limit.toString());

    const queryString = q.toString() ? `?${q.toString()}` : '';
    return api.request<{ items: StockItemPublic[]; total: number; page: number; limit: number }>(
      `/api/v1/businesses/${businessId}/inventory/stock${queryString}`
    );
  },

  async listMovements(
    businessId: string,
    params: {
      productId?: string;
      locationId?: string;
      movementType?: string;
      page?: number;
      limit?: number;
    } = {}
  ) {
    const q = new URLSearchParams();
    if (params.productId) q.set('productId', params.productId);
    if (params.locationId) q.set('locationId', params.locationId);
    if (params.movementType) q.set('movementType', params.movementType);
    if (params.page) q.set('page', params.page.toString());
    if (params.limit) q.set('limit', params.limit.toString());

    const queryString = q.toString() ? `?${q.toString()}` : '';
    return api.request<{ movements: StockMovementPublic[]; total: number; page: number; limit: number }>(
      `/api/v1/businesses/${businessId}/inventory/movements${queryString}`
    );
  },

  async recordOpeningStock(businessId: string, input: OpeningStockInput) {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      return {
        success: false,
        error: { code: 'OFFLINE_BLOCKED', message: guard.messageBn }
      };
    }
    const idempotencyKey = generateIdempotencyKey('opn');
    return api.request<{ movement: StockMovementPublic; stockItem: StockItemPublic }>(
      `/api/v1/businesses/${businessId}/inventory/opening-stock`,
      {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey
        },
        body: JSON.stringify(input)
      }
    );
  },

  async recordAdjustment(businessId: string, input: StockAdjustmentInput) {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      return {
        success: false,
        error: { code: 'OFFLINE_BLOCKED', message: guard.messageBn }
      };
    }
    const idempotencyKey = generateIdempotencyKey('adj');
    return api.request<{ movement: StockMovementPublic; stockItem: StockItemPublic }>(
      `/api/v1/businesses/${businessId}/inventory/adjustments`,
      {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey
        },
        body: JSON.stringify(input)
      }
    );
  },

  async reverseMovement(businessId: string, movementId: string, reversalReason: string) {
    const guard = FinancialGuard.canMutate();
    if (!guard.allowed) {
      return {
        success: false,
        error: { code: 'OFFLINE_BLOCKED', message: guard.messageBn }
      };
    }
    const idempotencyKey = generateIdempotencyKey('rev');
    return api.request<{ reversalMovement: StockMovementPublic; stockItem: StockItemPublic }>(
      `/api/v1/businesses/${businessId}/inventory/movements/${movementId}/reverse`,
      {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey
        },
        body: JSON.stringify({ reversalReason })
      }
    );
  }
};
