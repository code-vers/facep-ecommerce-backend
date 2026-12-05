import { describe, expect, it } from '@jest/globals';
import {
  buildBulkProductCandidates,
  parseCsvBuffer,
  type ReferenceCatalogData
} from './productBulkImport.service';

const mockRefs: ReferenceCatalogData = {
  categories: [
    {
      id: 'cat-elec',
      name: 'Electronics',
      subcategories: [
        { id: 'sub-audio', name: 'Headphones', categoryId: 'cat-elec' },
        { id: 'sub-cable', name: 'Cables', categoryId: 'cat-elec' }
      ]
    },
    {
      id: 'cat-home',
      name: 'Lighting Solutions',
      subcategories: [{ id: 'sub-chand', name: 'Chandeliers', categoryId: 'cat-home' }]
    }
  ],
  shippingZones: [
    { id: 'zone-na', zoneName: 'North America', countries: 'US,CA', isFreeShipping: false }
  ],
  couriers: [{ id: 'cour-dhl', name: 'DHL Express', deliveryTime: '2-3 days' }]
};

describe('Product Bulk CSV Import parser & validator', () => {
  it('parses a simple product using https image URLs, category names, specs, and defaults', () => {
    const csv = [
      'name,sku,category,subcategory,thumbnail,previewImages,basePrice,oldPrice,discountType,discountValue,shipsFrom,stockQuantity,specifications,tags,availableColors,keyFeatures',
      '"Wireless ANC Headphones",SKU-AUDIO-01,"Electronics","Headphones","https://cdn.example.com/hp.jpg","https://cdn.example.com/hp1.jpg | https://cdn.example.com/hp2.jpg",99.99,129.99,FIXED,30,"Newark, NJ",25,"Battery: 30 Hours | Weight: 250g","audio, wireless","#000000 | #FFFFFF","Active Noise Cancelling | Fast USB-C Charging"'
    ].join('\n');

    const rows = parseCsvBuffer(Buffer.from(csv, 'utf8'));
    const result = buildBulkProductCandidates(rows, mockRefs);

    expect(result.errors).toHaveLength(0);
    expect(result.candidates).toHaveLength(1);
    const product = result.candidates[0];
    expect(product.sku).toBe('SKU-AUDIO-01');
    expect(product.payload.categoryId).toBe('cat-elec');
    expect(product.payload.subcategoryId).toBe('sub-audio');
    expect(product.payload.thumbnail).toBe('https://cdn.example.com/hp.jpg');
    expect(product.payload.previewImages).toEqual([
      'https://cdn.example.com/hp1.jpg',
      'https://cdn.example.com/hp2.jpg'
    ]);
    expect(product.payload.specifications).toEqual([
      { name: 'Battery', value: '30 Hours' },
      { name: 'Weight', value: '250g' }
    ]);
    expect(product.payload.keyFeatures).toBe(
      '<ul><li>Active Noise Cancelling</li><li>Fast USB-C Charging</li></ul>'
    );
    expect(product.payload.shippingFeeType).toBe('FREE');
  });

  it('groups multiple rows with matching SKU into a single multi-variant product and auto-sums stock', () => {
    const csv = [
      'name,sku,category,thumbnail,basePrice,shipsFrom,variantSku,variantColor,variantSize,variantPrice,variantStock,variantImage',
      '"Cotton T-Shirt",TSHIRT-100,Electronics,https://cdn.example.com/shirt.jpg,24.99,Dallas TX,TSHIRT-100-BLK-M,#000000,M,24.99,10,https://cdn.example.com/shirt-blk.jpg',
      ',TSHIRT-100,,,,,TSHIRT-100-WHT-L,#FFFFFF,L,26.99,15,https://cdn.example.com/shirt-wht.jpg'
    ].join('\n');

    const rows = parseCsvBuffer(Buffer.from(csv, 'utf8'));
    const result = buildBulkProductCandidates(rows, mockRefs);

    expect(result.errors).toHaveLength(0);
    expect(result.candidates).toHaveLength(1);
    const candidate = result.candidates[0];
    expect(candidate.variantCount).toBe(2);
    expect(candidate.stockQuantity).toBe(25);
    expect(candidate.payload.hasVariants).toBe(true);
    expect(candidate.payload.variants).toHaveLength(2);
  });

  it('resolves pre-uploaded image filenames via imageMap alongside shippingZone/courier names', () => {
    const csv = [
      'name,sku,category,thumbnail,basePrice,shipsFrom,shippingFeeType,shippingZone,courier,stockQuantity',
      '"Nordic Lamp",LAMP-01,Lighting Solutions,lamp-main.png,75,NY,PREDEFINED,North America,DHL Express,12'
    ].join('\n');

    const rows = parseCsvBuffer(Buffer.from(csv, 'utf8'));
    const result = buildBulkProductCandidates(rows, mockRefs, {
      imageMap: { 'lamp-main.png': '/uploads/products/12345-lamp-main.png' }
    });

    expect(result.errors).toHaveLength(0);
    expect(result.candidates[0].thumbnail).toBe('/uploads/products/12345-lamp-main.png');
    expect(result.candidates[0].payload.shippingZoneId).toBe('zone-na');
    expect(result.candidates[0].payload.courierId).toBe('cour-dhl');
  });

  it('reports row-level validation errors for unknown categories, invalid image URLs, and duplicate variantSkus', () => {
    const csv = [
      'name,sku,category,thumbnail,basePrice,shipsFrom,variantSku,variantColor,variantSize,variantPrice,variantStock',
      '"Bad Item 1",BAD-01,NonExistentCat,not-a-valid-image.png,50,NJ',
      '"Good Variant A",VAR-A,Electronics,https://cdn.example.com/a.jpg,30,NJ,DUP-VAR,#000000,S,30,5',
      '"Good Variant B",VAR-B,Electronics,https://cdn.example.com/b.jpg,30,NJ,DUP-VAR,#FFFFFF,M,30,5'
    ].join('\n');

    const rows = parseCsvBuffer(Buffer.from(csv, 'utf8'));
    const result = buildBulkProductCandidates(rows, mockRefs);

    expect(result.candidates).toHaveLength(1); // VAR-A succeeds first
    expect(result.errors).toHaveLength(2); // BAD-01 & VAR-B (duplicate variantSku)
    expect(result.errors[0].sku).toBe('BAD-01');
    expect(result.errors[0].fieldErrors.map((e) => e.field)).toContain('category');
    expect(result.errors[0].fieldErrors.map((e) => e.field)).toContain('thumbnail');
    expect(result.errors[1].sku).toBe('VAR-B');
    expect(result.errors[1].fieldErrors.some((e) => e.message.includes('DUP-VAR'))).toBe(true);
  });
});
