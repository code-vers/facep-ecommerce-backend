import { describe, expect, it } from '@jest/globals';
import {
  buildBuyerOrderConfirmationEmail,
  buildOrderStatusUpdateEmail,
  buildVendorNewOrderEmail
} from './orderEmailTemplates';
import { COMPANY_LOGO_CID } from '../../utils/email';

describe('Order email templates', () => {
  it('builds buyer order confirmation email with company logo CID, itemized totals, and escaped text', () => {
    const { subject, html } = buildBuyerOrderConfirmationEmail({
      orderNumber: 'FCP-102938',
      createdAt: '2026-12-09T10:00:00.000Z',
      fullName: 'Alice <Buyer>',
      email: 'alice@example.com',
      contactNumber: '+15551234567',
      address: '123 Main St',
      city: 'Austin',
      location: 'TX 78701',
      country: 'United States',
      note: 'Leave at porch',
      subtotal: 150,
      shippingCost: 10,
      taxAmount: 12,
      vatGst: 0,
      importCharges: 0,
      handlingFee: 0,
      couponCode: 'SAVE10',
      couponDiscount: 10,
      total: 162,
      items: [
        {
          productName: 'Mechanical Keyboard',
          quantity: 1,
          price: 150,
          color: '#000000',
          vendorName: 'KeyCraft'
        }
      ],
      ordersUrl: 'http://localhost:3000/orders',
      supportEmail: 'support@facep.com'
    });

    expect(subject).toBe('Order Confirmation — FCP-102938');
    expect(html).toContain(`cid:${COMPANY_LOGO_CID}`);
    expect(html).toContain('Alice &lt;Buyer&gt;');
    expect(html).toContain('Mechanical Keyboard');
    expect(html).toContain('Discount (SAVE10)');
    expect(html).toContain('$162.00');
    expect(html).toContain('Leave at porch');
  });

  it('builds vendor new order notification email with SKU and net payout breakdown', () => {
    const { subject, html } = buildVendorNewOrderEmail({
      vendorName: 'Mark Seller',
      storeName: 'KeyCraft Studio',
      orderNumber: 'FCP-102938',
      createdAt: '2026-12-09T10:00:00.000Z',
      customerName: 'Alice',
      contactNumber: '+15551234567',
      address: '123 Main St',
      city: 'Austin',
      location: 'TX 78701',
      country: 'United States',
      items: [
        {
          productName: 'Mechanical Keyboard',
          sku: 'KB-900',
          quantity: 2,
          price: 100
        }
      ],
      vendorGrossTotal: 200,
      platformCommission: 20,
      vendorNetEarnings: 180,
      dashboardOrdersUrl: 'http://localhost:3000/dashboard/orders',
      supportEmail: 'support@facep.com'
    });

    expect(subject).toBe('New Order Received — FCP-102938');
    expect(html).toContain(`cid:${COMPANY_LOGO_CID}`);
    expect(html).toContain('KeyCraft Studio');
    expect(html).toContain('KB-900');
    expect(html).toContain('$180.00');
    expect(html).toContain('Manage Order in Dashboard');
  });

  it('builds buyer order status update email for SHIPPED and CANCELLED states', () => {
    const shipped = buildOrderStatusUpdateEmail({
      orderNumber: 'FCP-102938',
      updatedAt: '2026-12-09T12:00:00.000Z',
      fullName: 'Alice',
      previousStatus: 'PROCESSING',
      newStatus: 'SHIPPED',
      address: '123 Main St',
      city: 'Austin',
      location: 'TX 78701',
      country: 'United States',
      total: 162,
      items: [{ productName: 'Mechanical Keyboard', quantity: 1, price: 150 }],
      ordersUrl: 'http://localhost:3000/orders',
      supportEmail: 'support@facep.com'
    });

    expect(shipped.subject).toBe('Order FCP-102938 has shipped');
    expect(shipped.html).toContain('Shipped');
    expect(shipped.html).toContain(`cid:${COMPANY_LOGO_CID}`);

    const cancelled = buildOrderStatusUpdateEmail({
      orderNumber: 'FCP-102938',
      updatedAt: '2026-12-09T12:00:00.000Z',
      fullName: 'Alice',
      previousStatus: 'PAID',
      newStatus: 'CANCELLED',
      address: '123 Main St',
      city: 'Austin',
      location: 'TX 78701',
      country: 'United States',
      total: 162,
      items: [{ productName: 'Mechanical Keyboard', quantity: 1, price: 150 }],
      ordersUrl: 'http://localhost:3000/orders',
      supportEmail: 'support@facep.com'
    });

    expect(cancelled.subject).toBe('Order FCP-102938 has been cancelled');
    expect(cancelled.html).toContain('Cancelled');
  });
});
