import { z } from 'zod';

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, 'Color must be a valid hex code (e.g. #1F2937)');

const heroCardItemSchema = z.object({
  imageUrl: z.string().trim().min(1, 'Image is required').max(2000),
  subcategoryId: z.string().trim().min(1, 'Subcategory is required')
});

const createHeroCardValidationSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(120),
      subtitle: z.string().trim().max(200).nullable().optional(),
      imageUrl: z.string().trim().min(1).max(2000).nullable().optional(),
      backgroundColor: hexColorSchema.nullable().optional(),
      textColor: hexColorSchema.optional().default('#FFFFFF'),
      categoryId: z.string().trim().min(1, 'Redirect category is required'),
      sortOrder: z.number().int().min(0).optional().default(0),
      isActive: z.boolean().optional().default(true),
      items: z
        .array(heroCardItemSchema)
        .max(4, 'At most 4 subcategory images are allowed')
        .optional()
        .default([])
    })
    .superRefine((data, ctx) => {
      if (!data.imageUrl && !data.backgroundColor) {
        ctx.addIssue({
          code: 'custom',
          path: ['imageUrl'],
          message: 'Either media (image/video) or a background color is required'
        });
      }
      if (data.items.length > 0 && (!data.backgroundColor || Boolean(data.imageUrl))) {
        ctx.addIssue({
          code: 'custom',
          path: ['items'],
          message: 'Subcategory showcase images are only allowed when using a background color'
        });
      }
    })
});

const updateHeroCardValidationSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1, 'Title is required').max(120).optional(),
    subtitle: z.string().trim().max(200).nullable().optional(),
    imageUrl: z.string().trim().min(1).max(2000).nullable().optional(),
    backgroundColor: hexColorSchema.nullable().optional(),
    textColor: hexColorSchema.optional(),
    categoryId: z.string().trim().min(1).optional(),
    sortOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
    items: z.array(heroCardItemSchema).max(4, 'At most 4 subcategory images are allowed').optional()
  })
});

const updateHeroSettingsValidationSchema = z.object({
  body: z.object({
    heroBgColor: hexColorSchema.nullable().optional(),
    heroBgAngle: z.number().int().min(0).max(360).optional(),
    topNavColor1: hexColorSchema.nullable().optional(),
    topNavColor2: hexColorSchema.nullable().optional(),
    topNavStartSlot: z.number().int().min(0).max(1).optional(),
    subNavColor1: hexColorSchema.nullable().optional(),
    subNavColor2: hexColorSchema.nullable().optional(),
    subNavStartSlot: z.number().int().min(0).max(1).optional()
  })
});

export const HeroCardValidation = {
  createHeroCardValidationSchema,
  updateHeroCardValidationSchema,
  updateHeroSettingsValidationSchema
};
