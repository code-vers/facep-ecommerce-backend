import { z } from 'zod';

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#(?:[0-9a-fA-F]{3}){1,2}$/, 'Color must be a valid hex code (e.g. #1F2937)');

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
      isActive: z.boolean().optional().default(true)
    })
    .superRefine((data, ctx) => {
      if (!data.imageUrl && !data.backgroundColor) {
        ctx.addIssue({
          code: 'custom',
          path: ['imageUrl'],
          message: 'Either media (image/video) or a background color is required'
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
    isActive: z.boolean().optional()
  })
});

export const HeroCardValidation = {
  createHeroCardValidationSchema,
  updateHeroCardValidationSchema
};
