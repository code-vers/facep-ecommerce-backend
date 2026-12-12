import { Role } from '@prisma/client';
import express from 'express';
import multer from 'multer';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { ProductController } from './product.controller';
import { ProductValidation } from './product.validation';

const router = express.Router();

const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB CSV max
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    const lower = file.originalname.toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (
      lower.endsWith('.csv') ||
      mime === 'text/csv' ||
      mime === 'application/csv' ||
      mime === 'application/vnd.ms-excel' ||
      mime === 'text/plain'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only .csv files are allowed'));
    }
  }
});

router.get('/', ProductController.getPublicProducts);
router.get('/facets', ProductController.getPublicFacets);
router.get('/top-categories-showcase', ProductController.getTopCategoriesShowcase);
router.get(
  '/bulk-import/reference',
  auth(Role.VENDOR, Role.ADMIN),
  ProductController.getBulkImportReference
);
router.post(
  '/bulk-import/preview',
  auth(Role.VENDOR, Role.ADMIN),
  csvUpload.single('file'),
  ProductController.previewBulkProductCsv
);
router.post(
  '/bulk-import/commit',
  auth(Role.VENDOR, Role.ADMIN),
  csvUpload.single('file'),
  ProductController.commitBulkProductCsv
);
router.get('/admin', auth(Role.ADMIN), ProductController.getAdminProducts);
router.get('/vendor/mine', auth(Role.VENDOR), ProductController.getVendorProducts);
router.get('/vendor/stats', auth(Role.VENDOR, Role.ADMIN), ProductController.getVendorStats);
router.get('/vendor/:id', auth(Role.VENDOR, Role.ADMIN), ProductController.getVendorProductById);

router.post(
  '/',
  auth(Role.VENDOR, Role.ADMIN),
  validateRequest(ProductValidation.createProductValidationSchema),
  ProductController.createProduct
);
router.patch(
  '/early-deal/batch',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.batchUpdateEarlyDealsValidationSchema),
  ProductController.batchUpdateEarlyDeals
);
router.patch(
  '/special-product/batch',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.batchUpdateSpecialProductsValidationSchema),
  ProductController.batchUpdateSpecialProducts
);
router.patch(
  '/holiday-deal/batch',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.batchUpdateHolidayDealsValidationSchema),
  ProductController.batchUpdateHolidayDeals
);
router.patch(
  '/toys-and-games/batch',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.batchUpdateToysAndGamesValidationSchema),
  ProductController.batchUpdateToysAndGames
);
router.patch(
  '/grocery/batch',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.batchUpdateGroceryValidationSchema),
  ProductController.batchUpdateGroceries
);
router.patch(
  '/groceries/batch',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.batchUpdateGroceryValidationSchema),
  ProductController.batchUpdateGroceries
);
router.patch(
  '/:id/early-deal',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.updateProductEarlyDealValidationSchema),
  ProductController.updateProductEarlyDeal
);
router.patch(
  '/:id/special-product',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.updateProductSpecialValidationSchema),
  ProductController.updateProductSpecialStatus
);
router.patch(
  '/:id/holiday-deal',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.updateProductHolidayDealValidationSchema),
  ProductController.updateProductHolidayDealStatus
);
router.patch(
  '/:id/toys-and-games',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.updateProductToysAndGamesValidationSchema),
  ProductController.updateProductToysAndGamesStatus
);
router.patch(
  '/:id/grocery',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.updateProductGroceryValidationSchema),
  ProductController.updateProductGroceryStatus
);
router.patch(
  '/:id/groceries',
  auth(Role.ADMIN),
  validateRequest(ProductValidation.updateProductGroceryValidationSchema),
  ProductController.updateProductGroceryStatus
);
router.patch(
  '/:id',
  auth(Role.VENDOR, Role.ADMIN),
  validateRequest(ProductValidation.updateProductValidationSchema),
  ProductController.updateProduct
);
router.patch(
  '/:id/status',
  auth(Role.VENDOR, Role.ADMIN),
  validateRequest(ProductValidation.updateStatusValidationSchema),
  ProductController.updateProductStatus
);
router.patch(
  '/:id/promotion',
  auth(Role.VENDOR),
  validateRequest(ProductValidation.updateProductPromotionValidationSchema),
  ProductController.updateProductPromotion
);
router.delete('/:id/promotion', auth(Role.VENDOR), ProductController.removeProductPromotion);
router.delete('/:id', auth(Role.VENDOR, Role.ADMIN), ProductController.deleteProduct);
router.get('/:slug', ProductController.getPublicProductBySlug);
router.get('/:slug/related', ProductController.getRelatedProducts);

export const ProductRoutes = router;
