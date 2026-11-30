import { Router } from 'express';
import { InventoryController } from './inventory.controller';
import { requireAuth } from '../../middleware/auth';
import { requireTenant } from '../../middleware/tenant';
import { BusinessPermission } from '@techytally/contracts';

export const inventoryRouter = Router();

// ==========================================
// Products Endpoints
// ==========================================

inventoryRouter.get(
  '/businesses/:businessId/products',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.listProducts
);

inventoryRouter.post(
  '/businesses/:businessId/products',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_MANAGE),
  InventoryController.createProduct
);

inventoryRouter.get(
  '/businesses/:businessId/products/:productId',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.getProduct
);

inventoryRouter.patch(
  '/businesses/:businessId/products/:productId',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_MANAGE),
  InventoryController.updateProduct
);

inventoryRouter.post(
  '/businesses/:businessId/products/:productId/archive',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_MANAGE),
  InventoryController.archiveProduct
);

inventoryRouter.delete(
  '/businesses/:businessId/products/:productId',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_MANAGE),
  InventoryController.deleteProduct
);

// ==========================================
// Product Categories Endpoints
// ==========================================

inventoryRouter.get(
  '/businesses/:businessId/product-categories',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.listCategories
);

inventoryRouter.post(
  '/businesses/:businessId/product-categories',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_MANAGE),
  InventoryController.createCategory
);

// ==========================================
// Stock Locations
// ==========================================

inventoryRouter.get(
  '/businesses/:businessId/inventory/locations',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.listLocations
);

// ==========================================
// Inventory Reporting & Valuation
// ==========================================

inventoryRouter.get(
  '/businesses/:businessId/inventory/summary',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.getSummary
);

inventoryRouter.get(
  '/businesses/:businessId/inventory/stock',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.getStockList
);

inventoryRouter.get(
  '/businesses/:businessId/inventory/low-stock',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.getLowStockList
);

inventoryRouter.get(
  '/businesses/:businessId/inventory/valuation',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_VALUATION),
  InventoryController.getValuation
);

inventoryRouter.get(
  '/businesses/:businessId/inventory/movements',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_READ),
  InventoryController.listMovements
);

// ==========================================
// Stock Operations & Adjustments
// ==========================================

inventoryRouter.post(
  '/businesses/:businessId/inventory/opening-stock',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_ADJUST),
  InventoryController.recordOpeningStock
);

inventoryRouter.post(
  '/businesses/:businessId/inventory/adjustments',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_ADJUST),
  InventoryController.recordAdjustment
);

inventoryRouter.post(
  '/businesses/:businessId/inventory/movements/:movementId/reverse',
  requireAuth,
  requireTenant(BusinessPermission.INVENTORY_ADJUST),
  InventoryController.reverseMovement
);
