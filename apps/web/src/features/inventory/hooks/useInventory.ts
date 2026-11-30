import { useState, useEffect, useCallback, useRef } from 'react';
import { inventoryService } from '../services/inventoryService';
import type {
  ProductPublic,
  ProductCategoryPublic,
  StockMovementPublic,
  InventorySummaryPublic,
  CreateProductInput,
  UpdateProductInput,
  CreateCategoryInput,
  OpeningStockInput,
  StockAdjustmentInput
} from '../types/inventory.types';

export function useInventory(businessId?: string) {
  const [summary, setSummary] = useState<InventorySummaryPublic | null>(null);
  const [products, setProducts] = useState<ProductPublic[]>([]);
  const [categories, setCategories] = useState<ProductCategoryPublic[]>([]);
  const [movements, setMovements] = useState<StockMovementPublic[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [search, setSearch] = useState('');
  const [categoryIdFilter, setCategoryIdFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cancellation and businessId isolation ref
  const currentBusinessIdRef = useRef<string | undefined>(businessId);
  currentBusinessIdRef.current = businessId;

  const fetchSummary = useCallback(async () => {
    if (!businessId) return;
    try {
      const res = await inventoryService.getSummary(businessId);
      if (res.success && res.data && currentBusinessIdRef.current === businessId) {
        setSummary(res.data);
      }
    } catch {
      // Non-blocking
    }
  }, [businessId]);

  const fetchCategories = useCallback(async () => {
    if (!businessId) return;
    try {
      const res = await inventoryService.listCategories(businessId);
      if (res.success && res.data && currentBusinessIdRef.current === businessId) {
        setCategories(res.data);
      }
    } catch {
      // Non-blocking
    }
  }, [businessId]);

  const fetchProducts = useCallback(async () => {
    if (!businessId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await inventoryService.listProducts(businessId, {
        page,
        limit,
        search: search.trim() || undefined,
        categoryId: categoryIdFilter || undefined,
        status: statusFilter || undefined
      });

      if (currentBusinessIdRef.current !== businessId) return;

      if (res.success && res.data) {
        setProducts(res.data.products);
        setTotalProducts(res.data.total);
      } else {
        setError(res.error?.message || 'Failed to load products');
      }
    } catch (err: any) {
      if (currentBusinessIdRef.current === businessId) {
        setError(err.message || 'Error fetching products');
      }
    } finally {
      if (currentBusinessIdRef.current === businessId) {
        setLoading(false);
      }
    }
  }, [businessId, page, limit, search, categoryIdFilter, statusFilter]);

  const fetchMovements = useCallback(async (productId?: string) => {
    if (!businessId) return;
    try {
      const res = await inventoryService.listMovements(businessId, {
        productId,
        limit: 50
      });
      if (res.success && res.data && currentBusinessIdRef.current === businessId) {
        setMovements(res.data.movements);
      }
    } catch {
      // Non-blocking
    }
  }, [businessId]);

  // Initial load & when businessId switches
  useEffect(() => {
    if (!businessId) {
      setSummary(null);
      setProducts([]);
      setCategories([]);
      setMovements([]);
      return;
    }

    setPage(1);
    fetchSummary();
    fetchCategories();
    fetchProducts();
    fetchMovements();
  }, [businessId, fetchSummary, fetchCategories, fetchProducts, fetchMovements]);

  const refresh = useCallback(async () => {
    await Promise.all([fetchSummary(), fetchCategories(), fetchProducts(), fetchMovements()]);
  }, [fetchSummary, fetchCategories, fetchProducts, fetchMovements]);

  const createProduct = async (input: CreateProductInput) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.createProduct(businessId, input);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to create product');
    }
    await refresh();
    return res.data;
  };

  const updateProduct = async (productId: string, input: UpdateProductInput) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.updateProduct(businessId, productId, input);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to update product');
    }
    await refresh();
    return res.data;
  };

  const archiveProduct = async (productId: string) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.archiveProduct(businessId, productId);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to archive product');
    }
    await refresh();
    return res.data;
  };

  const createCategory = async (input: CreateCategoryInput) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.createCategory(businessId, input);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to create category');
    }
    await fetchCategories();
    return res.data;
  };

  const recordOpeningStock = async (input: OpeningStockInput) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.recordOpeningStock(businessId, input);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to record opening stock');
    }
    await refresh();
    return res.data;
  };

  const recordAdjustment = async (input: StockAdjustmentInput) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.recordAdjustment(businessId, input);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to record stock adjustment');
    }
    await refresh();
    return res.data;
  };

  const reverseMovement = async (movementId: string, reversalReason: string) => {
    if (!businessId) throw new Error('No active business');
    const res = await inventoryService.reverseMovement(businessId, movementId, reversalReason);
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to reverse stock movement');
    }
    await refresh();
    return res.data;
  };

  return {
    summary,
    products,
    categories,
    movements,
    totalProducts,
    page,
    limit,
    search,
    categoryIdFilter,
    statusFilter,
    loading,
    error,
    setPage,
    setSearch,
    setCategoryIdFilter,
    setStatusFilter,
    refresh,
    createProduct,
    updateProduct,
    archiveProduct,
    createCategory,
    recordOpeningStock,
    recordAdjustment,
    reverseMovement,
    fetchMovements
  };
}
