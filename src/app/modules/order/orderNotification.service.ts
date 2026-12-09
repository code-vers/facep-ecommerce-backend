import config from '../../config';
import { getCompanyLogoAttachments, sendEmail } from '../../utils/email';
import { logger } from '../../utils/logger';
import prisma from '../../utils/prisma';
import {
  buildBuyerOrderConfirmationEmail,
  buildOrderStatusUpdateEmail,
  buildVendorNewOrderEmail,
  type EmailOrderItemSummary
} from './orderEmailTemplates';

const toNumber = (val: unknown): number => {
  const parsed = Number(val ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getSupportEmail = (): string =>
  process.env.SUPPORT_EMAIL || config.smtp.user || config.admin.email || 'support@many-faces.com';

const sendOrderPlacedNotifications = async (orderId: string): Promise<void> => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });

    if (!order) return;

    const frontendBase = config.frontendUrl.replace(/\/$/, '');
    const logoAttachments = getCompanyLogoAttachments();
    const supportEmail = getSupportEmail();

    const mappedItems: EmailOrderItemSummary[] = order.items.map((item) => ({
      productName: item.productName,
      sku: item.sku,
      quantity: item.quantity,
      price: toNumber(item.price),
      color: item.color,
      size: item.size,
      storage: item.storage,
      material: item.material,
      vendorName: item.vendorName
    }));

    // 1. Mail Buyer Confirmation
    if (order.email) {
      const buyerEmail = buildBuyerOrderConfirmationEmail({
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        fullName: order.fullName,
        email: order.email,
        contactNumber: order.contactNumber,
        address: order.address,
        city: order.city,
        location: order.location,
        country: order.country,
        note: order.note,
        subtotal: toNumber(order.subtotal),
        shippingCost: toNumber(order.shippingCost),
        taxAmount: toNumber(order.taxAmount),
        vatGst: toNumber(order.vatGst),
        importCharges: toNumber(order.importCharges),
        handlingFee: toNumber(order.handlingFee),
        couponCode: order.couponCode,
        couponDiscount: toNumber(order.couponDiscount),
        total: toNumber(order.total),
        items: mappedItems,
        ordersUrl: `${frontendBase}/orders`,
        supportEmail
      });

      await sendEmail(order.email, buyerEmail.subject, buyerEmail.html, logoAttachments);
    }

    // 2. Group items by Vendor and mail each involved Vendor
    const productIds = [...new Set(order.items.map((item) => item.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        vendorId: true,
        vendor: {
          select: {
            id: true,
            name: true,
            email: true,
            storefront: {
              select: {
                storeName: true,
                contactEmail: true
              }
            }
          }
        }
      }
    });

    const productVendorMap = new Map(products.map((p) => [p.id, p.vendor]));

    const vendorGroups = new Map<
      string,
      {
        email: string;
        vendorName: string;
        storeName: string;
        items: EmailOrderItemSummary[];
        grossTotal: number;
      }
    >();

    for (const item of order.items) {
      const vendor = productVendorMap.get(item.productId);
      if (!vendor) continue;

      const targetEmail = (vendor.storefront?.contactEmail || vendor.email || '').trim();
      if (!targetEmail) continue;

      const existing = vendorGroups.get(vendor.id);
      const mappedItem: EmailOrderItemSummary = {
        productName: item.productName,
        sku: item.sku,
        quantity: item.quantity,
        price: toNumber(item.price),
        color: item.color,
        size: item.size,
        storage: item.storage,
        material: item.material,
        vendorName: item.vendorName
      };
      const itemTotal = toNumber(item.price) * item.quantity;

      if (existing) {
        existing.items.push(mappedItem);
        existing.grossTotal += itemTotal;
      } else {
        vendorGroups.set(vendor.id, {
          email: targetEmail,
          vendorName: vendor.name || 'Seller',
          storeName: vendor.storefront?.storeName || item.vendorName || 'Your Store',
          items: [mappedItem],
          grossTotal: itemTotal
        });
      }
    }

    for (const group of vendorGroups.values()) {
      const commission = Number((group.grossTotal * 0.1).toFixed(2));
      const netEarnings = Number((group.grossTotal - commission).toFixed(2));

      const vendorMail = buildVendorNewOrderEmail({
        vendorName: group.vendorName,
        storeName: group.storeName,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        customerName: order.fullName,
        contactNumber: order.contactNumber,
        address: order.address,
        city: order.city,
        location: order.location,
        country: order.country,
        note: order.note,
        items: group.items,
        vendorGrossTotal: group.grossTotal,
        platformCommission: commission,
        vendorNetEarnings: netEarnings,
        dashboardOrdersUrl: `${frontendBase}/dashboard/orders`,
        supportEmail
      });

      await sendEmail(group.email, vendorMail.subject, vendorMail.html, logoAttachments);
    }
  } catch (error) {
    logger.error(`Failed while sending order placed notifications for ${orderId}:`, error);
  }
};

const sendOrderStatusUpdatedNotification = async (
  orderId: string,
  previousStatus: string
): Promise<void> => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });

    if (!order || !order.email) return;

    const frontendBase = config.frontendUrl.replace(/\/$/, '');
    const logoAttachments = getCompanyLogoAttachments();
    const supportEmail = getSupportEmail();

    const statusMail = buildOrderStatusUpdateEmail({
      orderNumber: order.orderNumber,
      updatedAt: order.updatedAt,
      fullName: order.fullName,
      previousStatus,
      newStatus: order.status,
      address: order.address,
      city: order.city,
      location: order.location,
      country: order.country,
      total: toNumber(order.total),
      items: order.items.map((item) => ({
        productName: item.productName,
        sku: item.sku,
        quantity: item.quantity,
        price: toNumber(item.price),
        color: item.color,
        size: item.size,
        storage: item.storage,
        material: item.material,
        vendorName: item.vendorName
      })),
      ordersUrl: `${frontendBase}/orders`,
      supportEmail
    });

    await sendEmail(order.email, statusMail.subject, statusMail.html, logoAttachments);
  } catch (error) {
    logger.error(`Failed while sending order status update email for ${orderId}:`, error);
  }
};

export const OrderNotificationService = {
  sendOrderPlacedNotifications,
  sendOrderStatusUpdatedNotification
};
