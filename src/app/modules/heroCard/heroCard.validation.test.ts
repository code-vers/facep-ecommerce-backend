import { describe, expect, it } from '@jest/globals';
import { HeroCardValidation } from './heroCard.validation';

describe('HeroCard validation', () => {
  it('accepts a card with an uploaded image and category redirect', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Summer Lighting',
        subtitle: 'Up to 35% Off',
        imageUrl: '/uploads/hero-cards/light.jpg',
        categoryId: 'cat-1'
      }
    });
    expect(res.success).toBe(true);
  });

  it('accepts a card with an uploaded background video and category redirect', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Motion Campaign',
        subtitle: 'Looping video highlight',
        imageUrl: '/uploads/hero-cards/motion.mp4',
        categoryId: 'cat-1'
      }
    });
    expect(res.success).toBe(true);
  });

  it('accepts a card with a solid background color instead of an image', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Smart Home Hub',
        subtitle: 'Voice-ready accessories',
        backgroundColor: '#1E293B',
        textColor: '#FFFFFF',
        categoryId: 'cat-2',
        sortOrder: 2
      }
    });
    expect(res.success).toBe(true);
  });

  it('rejects a card with neither imageUrl nor backgroundColor', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Missing Visuals',
        categoryId: 'cat-1'
      }
    });
    expect(res.success).toBe(false);
  });

  it('rejects invalid hex color codes', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Invalid Color',
        backgroundColor: 'not-hex',
        categoryId: 'cat-1'
      }
    });
    expect(res.success).toBe(false);
  });

  it('accepts up to 4 subcategory showcase images on a background color card', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Kitchen Essentials',
        backgroundColor: '#1E3A8A',
        categoryId: 'cat-1',
        items: [
          { imageUrl: '/uploads/hero-cards/1.png', subcategoryId: 'sub-1' },
          { imageUrl: '/uploads/hero-cards/2.png', subcategoryId: 'sub-2' },
          { imageUrl: '/uploads/hero-cards/3.png', subcategoryId: 'sub-3' }
        ]
      }
    });
    expect(res.success).toBe(true);
  });

  it('rejects more than 4 subcategory showcase images', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Too Many',
        backgroundColor: '#1E3A8A',
        categoryId: 'cat-1',
        items: Array.from({ length: 5 }, (_, i) => ({
          imageUrl: `/uploads/hero-cards/${i}.png`,
          subcategoryId: `sub-${i}`
        }))
      }
    });
    expect(res.success).toBe(false);
  });

  it('rejects subcategory showcase images when background color is not used', () => {
    const res = HeroCardValidation.createHeroCardValidationSchema.safeParse({
      body: {
        title: 'Image With Items',
        imageUrl: '/uploads/hero-cards/bg.jpg',
        categoryId: 'cat-1',
        items: [{ imageUrl: '/uploads/hero-cards/1.png', subcategoryId: 'sub-1' }]
      }
    });
    expect(res.success).toBe(false);
  });

  it('validates hero section background settings color and angle', () => {
    expect(
      HeroCardValidation.updateHeroSettingsValidationSchema.safeParse({
        body: {
          heroBgColor: '#FFF3E0',
          heroBgAngle: 90,
          topNavColor1: '#1D4ED8',
          topNavColor2: '#FB923C',
          topNavStartSlot: 1,
          subNavColor1: '#1E3A8A',
          subNavColor2: '#C2410C',
          subNavStartSlot: 0
        }
      }).success
    ).toBe(true);

    expect(
      HeroCardValidation.updateHeroSettingsValidationSchema.safeParse({
        body: { topNavStartSlot: 2 }
      }).success
    ).toBe(false);

    expect(
      HeroCardValidation.updateHeroSettingsValidationSchema.safeParse({
        body: { heroBgColor: null, topNavColor1: null, subNavColor2: null }
      }).success
    ).toBe(true);

    expect(
      HeroCardValidation.updateHeroSettingsValidationSchema.safeParse({
        body: { topNavColor1: 'invalid-color' }
      }).success
    ).toBe(false);
  });
});
