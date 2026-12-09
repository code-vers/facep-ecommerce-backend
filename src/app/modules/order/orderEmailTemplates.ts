import { COMPANY_LOGO_CID } from '../../utils/email';

export interface EmailOrderItemSummary {
  productName: string;
  sku?: string | null;
  quantity: number;
  price: number;
  color?: string | null;
  size?: string | null;
  storage?: string | null;
  material?: string | null;
  vendorName?: string | null;
}

export interface BuyerOrderConfirmationData {
  orderNumber: string;
  createdAt: Date | string;
  fullName: string;
  email: string;
  contactNumber: string;
  address: string;
  city: string;
  location: string;
  country: string;
  note?: string | null;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  vatGst: number;
  importCharges: number;
  handlingFee: number;
  couponCode?: string | null;
  couponDiscount: number;
  total: number;
  items: EmailOrderItemSummary[];
  ordersUrl: string;
  supportEmail: string;
}

export interface VendorNewOrderData {
  vendorName: string;
  storeName: string;
  orderNumber: string;
  createdAt: Date | string;
  customerName: string;
  contactNumber: string;
  address: string;
  city: string;
  location: string;
  country: string;
  note?: string | null;
  items: EmailOrderItemSummary[];
  vendorGrossTotal: number;
  platformCommission: number;
  vendorNetEarnings: number;
  dashboardOrdersUrl: string;
  supportEmail: string;
}

export interface OrderStatusUpdateData {
  orderNumber: string;
  updatedAt: Date | string;
  fullName: string;
  previousStatus?: string;
  newStatus: string;
  address: string;
  city: string;
  location: string;
  country: string;
  total: number;
  items: EmailOrderItemSummary[];
  ordersUrl: string;
  supportEmail: string;
}

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
    Number(amount) || 0
  );

const formatDate = (value: Date | string): string =>
  new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

const formatVariantDetails = (item: EmailOrderItemSummary, includeSeller = true): string => {
  const parts: string[] = [];
  if (item.color) parts.push(`Color: ${escapeHtml(item.color)}`);
  if (item.size) parts.push(`Size: ${escapeHtml(item.size)}`);
  if (item.storage) parts.push(`Storage: ${escapeHtml(item.storage)}`);
  if (item.material) parts.push(`Material: ${escapeHtml(item.material)}`);
  if (includeSeller && item.vendorName) parts.push(`Seller: ${escapeHtml(item.vendorName)}`);
  return parts.join(' &middot; ');
};

const wrapEmailShell = ({
  title,
  preheader,
  headerRef,
  bodyHtml,
  supportEmail
}: {
  title: string;
  preheader: string;
  headerRef: string;
  bodyHtml: string;
  supportEmail: string;
}): string => {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f5f7;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:4px;overflow:hidden;">
          <!-- Header with Company Logo -->
          <tr>
            <td style="padding:20px 28px 18px 28px;background-color:#ffffff;border-bottom:3px solid #dec33a;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;text-align:left;">
                    <img src="cid:${COMPANY_LOGO_CID}" alt="Many Products Many Faces" width="175" style="display:block;max-width:175px;height:auto;border:0;outline:none;text-decoration:none;" />
                  </td>
                  <td style="vertical-align:middle;text-align:right;font-size:12px;color:#6b7280;line-height:1.4;">
                    ${headerRef}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px;background-color:#f9fafb;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;line-height:1.6;">
              <p style="margin:0 0 6px 0;">
                Questions about this order? Contact us at
                <a href="mailto:${escapeHtml(supportEmail)}" style="color:#165dd0;text-decoration:none;">${escapeHtml(supportEmail)}</a>.
              </p>
              <p style="margin:0;color:#9ca3af;">
                &copy; ${year} Many Products Many Faces (Face Commerce). This is an automated transaction notice.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const renderItemsTable = (items: EmailOrderItemSummary[], mode: 'buyer' | 'vendor'): string => {
  const rowsHtml = items
    .map((item) => {
      const meta = formatVariantDetails(item, mode === 'buyer');
      const skuLine = mode === 'vendor' && item.sku ? `SKU: ${escapeHtml(item.sku)}` : '';
      const subLine = [meta, skuLine].filter(Boolean).join(' &middot; ');
      const lineTotal = Number(item.price) * Number(item.quantity);

      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;">
            <div style="font-size:14px;font-weight:600;color:#111827;line-height:1.4;">
              ${escapeHtml(item.productName)}
            </div>
            ${
              subLine
                ? `<div style="font-size:12px;color:#6b7280;margin-top:3px;line-height:1.4;">${subLine}</div>`
                : ''
            }
          </td>
          <td style="padding:12px 12px;border-bottom:1px solid #e5e7eb;vertical-align:top;text-align:center;font-size:13px;color:#374151;white-space:nowrap;">
            ${item.quantity}
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;text-align:right;font-size:13px;font-weight:600;color:#111827;white-space:nowrap;font-variant-numeric:tabular-nums;">
            ${formatCurrency(lineTotal)}
          </td>
        </tr>`;
    })
    .join('');

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
      <thead>
        <tr>
          <th style="padding:0 0 8px 0;border-bottom:1px solid #d1d5db;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;">Item</th>
          <th style="padding:0 12px 8px 12px;border-bottom:1px solid #d1d5db;text-align:center;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;">Qty</th>
          <th style="padding:0 0 8px 0;border-bottom:1px solid #d1d5db;text-align:right;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>`;
};

const renderSummaryRow = (label: string, value: string, highlightColor?: string): string => `
  <tr>
    <td style="padding:4px 0;font-size:13px;color:#6b7280;">${escapeHtml(label)}</td>
    <td style="padding:4px 0;font-size:13px;color:${highlightColor || '#111827'};text-align:right;font-variant-numeric:tabular-nums;">${escapeHtml(value)}</td>
  </tr>`;

export const buildBuyerOrderConfirmationEmail = (
  data: BuyerOrderConfirmationData
): { subject: string; html: string } => {
  const subject = `Order Confirmation — ${data.orderNumber}`;
  const feesRows = [
    renderSummaryRow('Subtotal', formatCurrency(data.subtotal)),
    renderSummaryRow(
      'Shipping',
      data.shippingCost > 0 ? formatCurrency(data.shippingCost) : 'Free'
    ),
    data.taxAmount > 0 ? renderSummaryRow('Tax', formatCurrency(data.taxAmount)) : '',
    data.vatGst > 0 ? renderSummaryRow('VAT / GST', formatCurrency(data.vatGst)) : '',
    data.importCharges > 0
      ? renderSummaryRow('Import Charges', formatCurrency(data.importCharges))
      : '',
    data.handlingFee > 0 ? renderSummaryRow('Handling Fee', formatCurrency(data.handlingFee)) : '',
    data.couponDiscount > 0
      ? renderSummaryRow(
          `Discount${data.couponCode ? ` (${data.couponCode})` : ''}`,
          `-${formatCurrency(data.couponDiscount)}`,
          '#15803d'
        )
      : ''
  ]
    .filter(Boolean)
    .join('');

  const bodyHtml = `
    <h1 style="margin:0 0 8px 0;font-size:20px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
      Order confirmed
    </h1>
    <p style="margin:0 0 22px 0;font-size:14px;color:#4b5563;line-height:1.6;">
      Hi ${escapeHtml(data.fullName)}, thank you for your purchase. Your payment has been confirmed and your order has been forwarded to the seller for preparation.
    </p>

    <!-- Order Details & Shipping Address -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:4px;margin-bottom:24px;">
      <tr>
        <td width="50%" style="padding:16px;vertical-align:top;border-right:1px solid #e5e7eb;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;margin-bottom:6px;">
            Order Details
          </div>
          <div style="font-size:13px;color:#111827;line-height:1.6;">
            <div><strong>Order #:</strong> ${escapeHtml(data.orderNumber)}</div>
            <div><strong>Date:</strong> ${escapeHtml(formatDate(data.createdAt))}</div>
            <div><strong>Payment:</strong> Paid (Card)</div>
          </div>
        </td>
        <td width="50%" style="padding:16px;vertical-align:top;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;margin-bottom:6px;">
            Shipping To
          </div>
          <div style="font-size:13px;color:#111827;line-height:1.6;">
            <div>${escapeHtml(data.fullName)}</div>
            <div>${escapeHtml(data.address)}</div>
            <div>${escapeHtml(data.city)}, ${escapeHtml(data.location)}, ${escapeHtml(data.country)}</div>
            <div style="color:#6b7280;">${escapeHtml(data.contactNumber)}</div>
          </div>
        </td>
      </tr>
    </table>

    <!-- Itemized Receipt -->
    <div style="margin-bottom:18px;">
      ${renderItemsTable(data.items, 'buyer')}
    </div>

    <!-- Financial Totals -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:26px;">
      <tr>
        <td width="45%">&nbsp;</td>
        <td width="55%">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${feesRows}
            <tr>
              <td style="padding:10px 0 0 0;border-top:1px solid #d1d5db;font-size:14px;font-weight:700;color:#111827;">Total Paid</td>
              <td style="padding:10px 0 0 0;border-top:1px solid #d1d5db;font-size:16px;font-weight:700;color:#111827;text-align:right;font-variant-numeric:tabular-nums;">
                ${formatCurrency(data.total)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    ${
      data.note
        ? `<div style="margin-bottom:24px;padding:12px 14px;background-color:#fffbeb;border:1px solid #fde68a;border-radius:4px;font-size:13px;color:#78350f;">
            <strong>Delivery note:</strong> ${escapeHtml(data.note)}
          </div>`
        : ''
    }

    <table role="presentation" cellspacing="0" cellpadding="0">
      <tr>
        <td>
          <a href="${escapeHtml(data.ordersUrl)}" style="display:inline-block;background-color:#2b323b;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:11px 22px;border-radius:3px;">
            View Order Status
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapEmailShell({
    title: subject,
    preheader: `Your order ${data.orderNumber} (${formatCurrency(data.total)}) is confirmed.`,
    headerRef: `<div style="font-weight:600;color:#111827;">${escapeHtml(data.orderNumber)}</div><div>Order Receipt</div>`,
    bodyHtml,
    supportEmail: data.supportEmail
  });

  return { subject, html };
};

export const buildVendorNewOrderEmail = (
  data: VendorNewOrderData
): { subject: string; html: string } => {
  const subject = `New Order Received — ${data.orderNumber}`;
  const totalQty = data.items.reduce((sum, item) => sum + Number(item.quantity), 0);

  const bodyHtml = `
    <h1 style="margin:0 0 8px 0;font-size:20px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
      New order received for ${escapeHtml(data.storeName)}
    </h1>
    <p style="margin:0 0 22px 0;font-size:14px;color:#4b5563;line-height:1.6;">
      Hi ${escapeHtml(data.vendorName)}, a customer has placed a paid order containing ${totalQty} item${totalQty === 1 ? '' : 's'} from your catalog. Please review the shipping details below and begin fulfillment.
    </p>

    <!-- Dispatch & Customer Grid -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:4px;margin-bottom:24px;">
      <tr>
        <td width="50%" style="padding:16px;vertical-align:top;border-right:1px solid #e5e7eb;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;margin-bottom:6px;">
            Order Reference
          </div>
          <div style="font-size:13px;color:#111827;line-height:1.6;">
            <div><strong>Order #:</strong> ${escapeHtml(data.orderNumber)}</div>
            <div><strong>Order Date:</strong> ${escapeHtml(formatDate(data.createdAt))}</div>
            <div><strong>Status:</strong> Paid &mdash; Ready to Pack</div>
          </div>
        </td>
        <td width="50%" style="padding:16px;vertical-align:top;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;margin-bottom:6px;">
            Recipient &amp; Delivery Address
          </div>
          <div style="font-size:13px;color:#111827;line-height:1.6;">
            <div>${escapeHtml(data.customerName)}</div>
            <div>${escapeHtml(data.address)}</div>
            <div>${escapeHtml(data.city)}, ${escapeHtml(data.location)}, ${escapeHtml(data.country)}</div>
            <div style="color:#6b7280;">Tel: ${escapeHtml(data.contactNumber)}</div>
          </div>
        </td>
      </tr>
    </table>

    ${
      data.note
        ? `<div style="margin-bottom:20px;padding:12px 14px;background-color:#fffbeb;border:1px solid #fde68a;border-radius:4px;font-size:13px;color:#78350f;">
            <strong>Customer note:</strong> ${escapeHtml(data.note)}
          </div>`
        : ''
    }

    <!-- Vendor Items -->
    <div style="margin-bottom:18px;">
      ${renderItemsTable(data.items, 'vendor')}
    </div>

    <!-- Payout Breakdown -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:26px;">
      <tr>
        <td width="40%">&nbsp;</td>
        <td width="60%">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${renderSummaryRow('Your Item Sales', formatCurrency(data.vendorGrossTotal))}
            ${renderSummaryRow('Platform Fee (10%)', `-${formatCurrency(data.platformCommission)}`)}
            <tr>
              <td style="padding:10px 0 0 0;border-top:1px solid #d1d5db;font-size:14px;font-weight:700;color:#111827;">Estimated Net Payout</td>
              <td style="padding:10px 0 0 0;border-top:1px solid #d1d5db;font-size:15px;font-weight:700;color:#15803d;text-align:right;font-variant-numeric:tabular-nums;">
                ${formatCurrency(data.vendorNetEarnings)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <table role="presentation" cellspacing="0" cellpadding="0">
      <tr>
        <td>
          <a href="${escapeHtml(data.dashboardOrdersUrl)}" style="display:inline-block;background-color:#f09000;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:11px 22px;border-radius:3px;">
            Manage Order in Dashboard
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapEmailShell({
    title: subject,
    preheader: `New order ${data.orderNumber} from ${data.customerName} (${formatCurrency(data.vendorGrossTotal)}).`,
    headerRef: `<div style="font-weight:600;color:#111827;">${escapeHtml(data.orderNumber)}</div><div>Seller Notification</div>`,
    bodyHtml,
    supportEmail: data.supportEmail
  });

  return { subject, html };
};

interface StatusCopyConfig {
  label: string;
  headline: string;
  description: string;
  badgeBg: string;
  badgeColor: string;
  stepIndex: number; // 0: Placed/Paid, 1: Processing, 2: Shipped, 3: Delivered, -1: Cancelled
}

const getStatusConfig = (status: string, orderNumber: string): StatusCopyConfig => {
  switch (status) {
    case 'PAID':
      return {
        label: 'Paid',
        headline: `Payment confirmed for order ${orderNumber}`,
        description:
          'Payment for your order is verified. The seller will begin preparing your items shortly.',
        badgeBg: '#fef3c7',
        badgeColor: '#92400e',
        stepIndex: 0
      };
    case 'PROCESSING':
      return {
        label: 'Processing',
        headline: `Order ${orderNumber} is being packed`,
        description:
          'The seller is currently preparing and packing your items for shipment. We will notify you as soon as it dispatches.',
        badgeBg: '#e0f2fe',
        badgeColor: '#075985',
        stepIndex: 1
      };
    case 'SHIPPED':
      return {
        label: 'Shipped',
        headline: `Order ${orderNumber} has shipped`,
        description:
          'Your package has left the seller facility and is on its way to your delivery address.',
        badgeBg: '#dcfce7',
        badgeColor: '#166534',
        stepIndex: 2
      };
    case 'DELIVERED':
      return {
        label: 'Delivered',
        headline: `Order ${orderNumber} has been delivered`,
        description:
          'Your order is marked as delivered. If anything is missing or damaged, please contact our support team or initiate a return from your Orders page.',
        badgeBg: '#f3f4f6',
        badgeColor: '#111827',
        stepIndex: 3
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        headline: `Order ${orderNumber} has been cancelled`,
        description:
          'This order status has been updated to Cancelled. If payment was captured, any eligible refund will be processed to your original payment method.',
        badgeBg: '#fee2e2',
        badgeColor: '#991b1b',
        stepIndex: -1
      };
    default:
      return {
        label: status.replace(/_/g, ' '),
        headline: `Status update for order ${orderNumber}`,
        description: `Your order status has been updated to ${status.replace(/_/g, ' ')}.`,
        badgeBg: '#f3f4f6',
        badgeColor: '#111827',
        stepIndex: 0
      };
  }
};

const renderStatusProgressBar = (stepIndex: number): string => {
  if (stepIndex < 0) {
    return `
      <div style="padding:12px 16px;background-color:#fef2f2;border:1px solid #fecaca;border-radius:4px;font-size:13px;color:#991b1b;margin-bottom:24px;">
        <strong>Order Status:</strong> Cancelled
      </div>`;
  }

  const steps = ['Confirmed', 'Processing', 'Shipped', 'Delivered'];
  const cols = steps
    .map((label, idx) => {
      const completed = idx <= stepIndex;
      const barColor = completed ? '#dec33a' : '#e5e7eb';
      const textColor = completed ? '#111827' : '#9ca3af';
      const weight = idx === stepIndex ? '700' : '500';
      return `
        <td width="25%" style="padding-right:${idx < 3 ? '6px' : '0'};vertical-align:top;">
          <div style="height:4px;background-color:${barColor};border-radius:2px;margin-bottom:8px;"></div>
          <div style="font-size:11px;font-weight:${weight};color:${textColor};">${label}</div>
        </td>`;
    })
    .join('');

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px;">
      <tr>${cols}</tr>
    </table>`;
};

export const buildOrderStatusUpdateEmail = (
  data: OrderStatusUpdateData
): { subject: string; html: string } => {
  const cfg = getStatusConfig(data.newStatus, data.orderNumber);
  const subject = `${cfg.headline}`;

  const bodyHtml = `
    <div style="margin-bottom:14px;">
      <span style="display:inline-block;padding:4px 10px;border-radius:3px;background-color:${cfg.badgeBg};color:${cfg.badgeColor};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">
        ${escapeHtml(cfg.label)}
      </span>
    </div>

    <h1 style="margin:0 0 8px 0;font-size:20px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
      ${escapeHtml(cfg.headline)}
    </h1>
    <p style="margin:0 0 22px 0;font-size:14px;color:#4b5563;line-height:1.6;">
      Hi ${escapeHtml(data.fullName)}, ${escapeHtml(cfg.description)}
    </p>

    ${renderStatusProgressBar(cfg.stepIndex)}

    <!-- Shipping Summary -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:4px;margin-bottom:22px;">
      <tr>
        <td style="padding:14px 16px;font-size:13px;color:#111827;line-height:1.6;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#6b7280;margin-bottom:4px;">
            Delivery Destination
          </div>
          <div>${escapeHtml(data.address)}, ${escapeHtml(data.city)}, ${escapeHtml(data.location)}, ${escapeHtml(data.country)}</div>
          <div style="margin-top:4px;color:#6b7280;">Updated on ${escapeHtml(formatDate(data.updatedAt))} &middot; Order Total: <strong>${formatCurrency(data.total)}</strong></div>
        </td>
      </tr>
    </table>

    <div style="margin-bottom:24px;">
      ${renderItemsTable(data.items, 'buyer')}
    </div>

    <table role="presentation" cellspacing="0" cellpadding="0">
      <tr>
        <td>
          <a href="${escapeHtml(data.ordersUrl)}" style="display:inline-block;background-color:#2b323b;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;padding:11px 22px;border-radius:3px;">
            View Order Details
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapEmailShell({
    title: subject,
    preheader: `Order ${data.orderNumber} status is now ${cfg.label}.`,
    headerRef: `<div style="font-weight:600;color:#111827;">${escapeHtml(data.orderNumber)}</div><div>Status Update</div>`,
    bodyHtml,
    supportEmail: data.supportEmail
  });

  return { subject, html };
};
