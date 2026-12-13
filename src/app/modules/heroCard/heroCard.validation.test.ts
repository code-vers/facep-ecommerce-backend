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
});
