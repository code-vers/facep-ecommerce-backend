import { OrderStatus } from '@prisma/client';
import { z } from 'zod';

const getMyOrdersQuerySchema = z.object({
  query: z.object({
    page: z.string().optional(),
    limit: z.string().optional(),
    search: z.string().optional(),
    status: z
      .enum(['All Orders', 'Ordered', 'Packed', 'Shipped', 'Delivered', 'Returned'])
      .optional()
  })
});

const cancelOrderSchema = z.object({
  body: z.object({
    reason: z.string().max(500, 'Reason must not exceed 500 characters').optional()
  })
});

const confirmPaymentSchema = z.object({
  body: z.object({
    orderNumber: z.string().trim().min(1, 'Order number is required')
  })
});

const updateOrderStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(OrderStatus)
  })
});

export const OrderValidation = {
  getMyOrdersQuerySchema,
  cancelOrderSchema,
  confirmPaymentSchema,
  updateOrderStatusSchema
};
