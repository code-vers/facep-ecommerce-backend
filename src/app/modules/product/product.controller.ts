import type { RequestHandler } from 'express';
import AppError from '../../errors/AppError';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { ProductService } from './product.service';
import { ProductBulkImportService } from './productBulkImport.service';

const createProduct: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.createProduct(req.user!.userId, req.body);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Product created successfully',
    data: result
  });
});

const getPublicProducts: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.getPublicProducts(req.query);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Products retrieved successfully',
    meta: result.meta,
    data: result.data
  });
});

const getPublicFacets: RequestHandler = catchAsync(async (_req, res) => {
  const result = await ProductService.getPublicFacets();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product filters retrieved successfully',
    data: result
  });
});

const getTopCategoriesShowcase: RequestHandler = catchAsync(async (_req, res) => {
  const result = await ProductService.getTopCategoriesShowcase();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Top categories showcase retrieved successfully',
    data: result
  });
});

const getPublicProductBySlug: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.getPublicProductBySlug(req.params.slug as string);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product retrieved successfully',
    data: result
  });
});

const getRelatedProducts: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.getRelatedProducts(req.params.slug as string);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Related products retrieved successfully',
    data: result
  });
});

const getVendorProducts: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.getVendorProducts(req.user!.userId, req.query);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Vendor products retrieved successfully',
    meta: result.meta,
    data: result.data
  });
});

const getAdminProducts: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.getAdminProducts(req.query);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Admin products retrieved successfully',
    meta: result.meta,
    data: result.data
  });
});

const getVendorStats: RequestHandler = catchAsync(async (req, res) => {
  const isAdmin = req.user!.role === 'ADMIN';
  const result = await ProductService.getVendorStats(isAdmin ? undefined : req.user!.userId);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product statistics retrieved successfully',
    data: result
  });
});

const getVendorProductById: RequestHandler = catchAsync(async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN';
  const result = await ProductService.getVendorProductById(
    req.user!.userId,
    req.params.id as string,
    isAdmin
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product retrieved successfully',
    data: result
  });
});

const updateProduct: RequestHandler = catchAsync(async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN';
  const result = await ProductService.updateProduct(
    req.user!.userId,
    req.params.id as string,
    req.body,
    isAdmin
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product updated successfully',
    data: result
  });
});

const updateProductStatus: RequestHandler = catchAsync(async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN';
  const result = await ProductService.updateProductStatus(
    req.user!.userId,
    req.params.id as string,
    req.body.isActive,
    isAdmin
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: `Product ${req.body.isActive ? 'activated' : 'deactivated'} successfully`,
    data: result
  });
});

const updateProductPromotion: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.updateProductPromotion(
    req.user!.userId,
    req.params.id as string,
    req.body
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product promotion updated successfully',
    data: result
  });
});

const removeProductPromotion: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.removeProductPromotion(
    req.user!.userId,
    req.params.id as string
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product promotion removed successfully',
    data: result
  });
});

const deleteProduct: RequestHandler = catchAsync(async (req, res) => {
  const isAdmin = req.user?.role === 'ADMIN';
  const result = await ProductService.deleteProduct(
    req.user!.userId,
    req.params.id as string,
    isAdmin
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product deleted successfully',
    data: result
  });
});

const updateProductEarlyDeal: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.updateProductEarlyDeal(
    req.params.id as string,
    req.body.isEarlyDeal
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: `Product early deal status updated successfully`,
    data: result
  });
});

const batchUpdateEarlyDeals: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.batchUpdateEarlyDeals(
    req.body.productIds,
    req.body.isEarlyDeal
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Early deals updated successfully',
    data: result
  });
});

const updateProductSpecialStatus: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.updateProductSpecialStatus(
    req.params.id as string,
    req.body.isSpecialProduct
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product special status updated successfully',
    data: result
  });
});

const batchUpdateSpecialProducts: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.batchUpdateSpecialProducts(
    req.body.productIds,
    req.body.isSpecialProduct
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Special products updated successfully',
    data: result
  });
});

const updateProductHolidayDealStatus: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.updateProductHolidayDealStatus(
    req.params.id as string,
    req.body.isHolidayDeal
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Product holiday deal status updated successfully',
    data: result
  });
});

const batchUpdateHolidayDeals: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.batchUpdateHolidayDeals(
    req.body.productIds,
    req.body.isHolidayDeal
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Holiday deals updated successfully',
    data: result
  });
});

const updateProductToysAndGamesStatus: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.updateProductToysAndGamesStatus(
    req.params.id as string,
    req.body.isToysAndGames
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Toys & games status updated successfully',
    data: result
  });
});

const batchUpdateToysAndGames: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.batchUpdateToysAndGames(
    req.body.productIds,
    req.body.isToysAndGames
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Toys & games products updated successfully',
    data: result
  });
});

const updateProductGroceryStatus: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.updateProductGroceryStatus(
    req.params.id as string,
    req.body.isGrocery
  );
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Grocery status updated successfully',
    data: result
  });
});

const batchUpdateGroceries: RequestHandler = catchAsync(async (req, res) => {
  const result = await ProductService.batchUpdateGroceries(req.body.productIds, req.body.isGrocery);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Grocery products updated successfully',
    data: result
  });
});

const parseImageMap = (raw: unknown): Record<string, string> | undefined => {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    throw new AppError(400, 'Invalid imageMap JSON payload');
  }
  return undefined;
};

const getBulkImportReference: RequestHandler = catchAsync(async (_req, res) => {
  const result = await ProductBulkImportService.getBulkImportReference();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Bulk import reference catalog retrieved successfully',
    data: result
  });
});

const previewBulkProductCsv: RequestHandler = catchAsync(async (req, res) => {
  if (!req.file?.buffer) {
    throw new AppError(400, 'CSV file is required');
  }
  const imageMap = parseImageMap(req.body?.imageMap);
  const result = await ProductBulkImportService.previewBulkProductCsv(req.file.buffer, imageMap);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'CSV parsed and validated successfully',
    data: result
  });
});

const commitBulkProductCsv: RequestHandler = catchAsync(async (req, res) => {
  if (!req.file?.buffer) {
    throw new AppError(400, 'CSV file is required');
  }
  const imageMap = parseImageMap(req.body?.imageMap);
  const skipInvalidRows = req.body?.skipInvalidRows !== 'false';
  const result = await ProductBulkImportService.commitBulkProductCsv(
    req.user!.userId,
    req.file.buffer,
    { imageMap, skipInvalidRows }
  );
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: `Imported ${result.summary.createdCount} product(s) successfully`,
    data: result
  });
});

export const ProductController = {
  createProduct,
  getPublicProducts,
  getPublicFacets,
  getTopCategoriesShowcase,
  getPublicProductBySlug,
  getRelatedProducts,
  getAdminProducts,
  getVendorProducts,
  getVendorStats,
  getVendorProductById,
  updateProduct,
  updateProductStatus,
  updateProductPromotion,
  removeProductPromotion,
  deleteProduct,
  updateProductEarlyDeal,
  batchUpdateEarlyDeals,
  updateProductSpecialStatus,
  batchUpdateSpecialProducts,
  updateProductHolidayDealStatus,
  batchUpdateHolidayDeals,
  updateProductToysAndGamesStatus,
  batchUpdateToysAndGames,
  updateProductGroceryStatus,
  batchUpdateGroceries,
  getBulkImportReference,
  previewBulkProductCsv,
  commitBulkProductCsv
};
