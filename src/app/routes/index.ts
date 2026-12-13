import { Router } from 'express';

import { AuthRoutes } from '../modules/auth/auth.routes';
import { UserRoutes } from '../modules/user/user.routes';

import { CategoryRoutes } from '../modules/category/category.route';
import { UploadRoutes } from '../modules/upload/upload.route';
import { CourierRoutes } from '../modules/courier/courier.route';
import { InquiryRoutes } from '../modules/inquiry/inquiry.route';
import { ProductRoutes } from '../modules/product/product.route';
import { ShippingZoneRoutes } from '../modules/shippingZone/shippingZone.route';
import { DealRoutes } from '../modules/deal/deal.route';
import { OrderRoutes } from '../modules/order/order.route';
import { PayoutRoutes } from '../modules/payout/payout.route';
import { WishlistRoutes } from '../modules/wishlist/wishlist.route';
import { DashboardRoutes } from '../modules/dashboard/dashboard.routes';
import { ReviewRoutes } from '../modules/review/review.routes';
import { StorefrontRoutes } from '../modules/storefront/storefront.routes';
import { CouponRoutes } from '../modules/coupon/coupon.route';
import { HeroCardRoutes } from '../modules/heroCard/heroCard.route';

const router = Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: AuthRoutes
  },
  {
    path: '/users',
    route: UserRoutes
  },
  {
    path: '/couriers',
    route: CourierRoutes
  },
  {
    path: '/shipping-zones',
    route: ShippingZoneRoutes
  },
  {
    path: '/inquiries',
    route: InquiryRoutes
  },
  {
    path: '/categories',
    route: CategoryRoutes
  },
  {
    path: '/products',
    route: ProductRoutes
  },
  {
    path: '/deals',
    route: DealRoutes
  },
  {
    path: '/checkout',
    route: OrderRoutes
  },
  {
    path: '/orders',
    route: OrderRoutes
  },
  {
    path: '/uploads',
    route: UploadRoutes
  },
  {
    path: '/payouts',
    route: PayoutRoutes
  },
  {
    path: '/wishlist',
    route: WishlistRoutes
  },
  {
    path: '/dashboard',
    route: DashboardRoutes
  },
  {
    path: '/reviews',
    route: ReviewRoutes
  },
  {
    path: '/storefront',
    route: StorefrontRoutes
  },
  {
    path: '/coupons',
    route: CouponRoutes
  },
  {
    path: '/hero-cards',
    route: HeroCardRoutes
  }
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
