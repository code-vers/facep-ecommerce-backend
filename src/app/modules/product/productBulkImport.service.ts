import { Condition, DiscountType, ShippingFeeType, StockStatus } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import AppError from '../../errors/AppError';
import prisma from '../../utils/prisma';
import { ProductService } from './product.service';
import { productBodySchema } from './product.validation';

const MAX_CSV_ROWS = 1000;

export type RawCsvRow = Record<string, string>;

export interface ReferenceCatalogData {
  categories: Array<{
    id: string;
    name: string;
    subcategories: Array<{ id: string; name: string; categoryId: string }>;
  }>;
  shippingZones: Array<{
    id: string;
    zoneName: string;
    countries: string;
    isFreeShipping: boolean;
  }>;
  couriers: Array<{ id: string; name: string; deliveryTime: string }>;
}

export interface BulkFieldError {
  field: string;
  message: string;
}

export interface ParsedProductCandidate {
  groupKey: string;
  rowNumbers: number[];
  rawRows: RawCsvRow[];
  sku: string;
  name: string;
  categoryName: string;
  subcategoryName?: string;
  thumbnail: string;
  basePrice: number;
  stockQuantity: number;
  variantCount: number;
  payload: Record<string, unknown>;
}

export interface BulkRowError {
  rowNumbers: number[];
  sku: string;
  name: string;
  fieldErrors: BulkFieldError[];
  rawRows: RawCsvRow[];
}

export interface BulkImportPreviewResult {
  summary: {
    totalRows: number;
    totalProducts: number;
    validCount: number;
    errorCount: number;
  };
  validProducts: Array<{
    rowNumbers: number[];
    sku: string;
    name: string;
    categoryName: string;
    subcategoryName?: string;
    thumbnail: string;
    basePrice: number;
    stockQuantity: number;
    hasVariants: boolean;
    variantCount: number;
    shippingFeeType: string;
  }>;
  errors: BulkRowError[];
}

export interface BulkImportCommitResult {
  summary: {
    totalRows: number;
    totalProducts: number;
    createdCount: number;
    skippedErrorCount: number;
    failedDuringSaveCount: number;
  };
  createdProducts: Array<{
    id: string;
    name: string;
    sku: string;
    slug: string;
    rowNumbers: number[];
  }>;
  errors: BulkRowError[];
}

const CANONICAL_HEADER_MAP: Record<string, string> = {
  name: 'name',
  productname: 'name',
  title: 'name',
  sku: 'sku',
  productsku: 'sku',
  parentsku: 'sku',
  brand: 'brand',
  storebrand: 'brand',
  producttype: 'productType',
  type: 'productType',
  shortdescription: 'shortDescription',
  shortsummary: 'shortDescription',
  summary: 'shortDescription',
  category: 'category',
  categoryname: 'category',
  maincategory: 'category',
  categoryid: 'categoryId',
  subcategory: 'subcategory',
  subcategoryname: 'subcategory',
  subcategoryid: 'subcategoryId',
  tags: 'tags',
  condition: 'condition',
  availablecolors: 'availableColors',
  colors: 'availableColors',
  colorfilters: 'availableColors',
  thumbnail: 'thumbnail',
  mainimage: 'thumbnail',
  image: 'thumbnail',
  previewimages: 'previewImages',
  gallery: 'previewImages',
  additionalimages: 'previewImages',
  previewvideos: 'previewVideos',
  videos: 'previewVideos',
  videourl: 'previewVideos',
  hasvariants: 'hasVariants',
  variantsku: 'variantSku',
  variantcolor: 'variantColor',
  variantcolour: 'variantColor',
  variantsize: 'variantSize',
  variantmaterial: 'variantMaterial',
  variantstorage: 'variantStorage',
  variantprice: 'variantPrice',
  variantstock: 'variantStock',
  variantimage: 'variantImage',
  baseprice: 'basePrice',
  price: 'basePrice',
  oldprice: 'oldPrice',
  compareatprice: 'oldPrice',
  discounttype: 'discountType',
  discountvalue: 'discountValue',
  dealbadgetext: 'dealBadgeText',
  badge: 'dealBadgeText',
  dealstartdate: 'dealStartDate',
  dealenddate: 'dealEndDate',
  taxamount: 'taxAmount',
  vatgst: 'vatGst',
  vat: 'vatGst',
  importcharges: 'importCharges',
  handlingfee: 'handlingFee',
  shipsfrom: 'shipsFrom',
  shippingorigin: 'shipsFrom',
  mindeliverydays: 'minDeliveryDays',
  maxdeliverydays: 'maxDeliveryDays',
  shippingfeetype: 'shippingFeeType',
  shippingcost: 'shippingCost',
  shippingzone: 'shippingZone',
  shippingzoneid: 'shippingZoneId',
  courier: 'courier',
  courierid: 'courierId',
  deliverystandard: 'deliveryStandard',
  deliverycod: 'deliveryCod',
  cashondelivery: 'deliveryCod',
  deliveryexpress: 'deliveryExpress',
  deliveryreturnpickup: 'deliveryReturnPickup',
  specifications: 'specifications',
  specs: 'specifications',
  keyfeatures: 'keyFeatures',
  aboutthisitem: 'keyFeatures',
  detaileddescription: 'detailedDescription',
  description: 'detailedDescription',
  returnpolicy: 'returnPolicy',
  returnterms: 'returnTerms',
  stockquantity: 'stockQuantity',
  stock: 'stockQuantity',
  quantity: 'stockQuantity',
  stockstatus: 'stockStatus',
  lowstockalertquantity: 'lowStockAlertQuantity',
  lowstockalert: 'lowStockAlertQuantity',
  minorderquantity: 'minOrderQuantity',
  minorder: 'minOrderQuantity',
  maxorderquantity: 'maxOrderQuantity',
  maxorder: 'maxOrderQuantity',
  inventorymanagedby: 'inventoryManagedBy',
  warehouselocation: 'warehouseLocation',
  warehouse: 'warehouseLocation',
  isactive: 'isActive',
  active: 'isActive'
};

const normalizeHeaderKey = (rawHeader: string): string => {
  const normalized = rawHeader
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return CANONICAL_HEADER_MAP[normalized] ?? rawHeader.trim();
};

export const parseCsvBuffer = (csvBuffer: Buffer): Array<{ rowNumber: number; row: RawCsvRow }> => {
  const text = csvBuffer.toString('utf8').trim();
  if (!text) {
    throw new AppError(400, 'Uploaded CSV file is empty');
  }

  let rawRecords: Array<Record<string, unknown>>;
  try {
    rawRecords = parse(csvBuffer, {
      columns: (headers: string[]) => headers.map(normalizeHeaderKey),
      bom: true,
      trim: true,
      skip_empty_lines: true,
      relax_column_count: true
    }) as Array<Record<string, unknown>>;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid CSV format';
    throw new AppError(400, `Failed to parse CSV: ${message}`);
  }

  if (!rawRecords.length) {
    throw new AppError(400, 'CSV file does not contain any product rows');
  }
  if (rawRecords.length > MAX_CSV_ROWS) {
    throw new AppError(400, `CSV exceeds the maximum limit of ${MAX_CSV_ROWS} rows per upload`);
  }

  return rawRecords.map((record, index) => {
    const cleanRow: RawCsvRow = {};
    for (const [key, val] of Object.entries(record)) {
      if (key) {
        cleanRow[key] = val === undefined || val === null ? '' : String(val).trim();
      }
    }
    return { rowNumber: index + 2, row: cleanRow };
  });
};

const parseBoolean = (value: string | undefined, fallback?: boolean): boolean | undefined => {
  if (value === undefined || value.trim() === '') return fallback;
  const lower = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(lower)) return true;
  if (['false', '0', 'no', 'n'].includes(lower)) return false;
  return undefined;
};

const parseOptionalNumber = (
  value: string | undefined,
  field: string,
  errors: BulkFieldError[],
  opts?: { integer?: boolean }
): number | undefined => {
  if (value === undefined || value.trim() === '') return undefined;
  const cleaned = value.trim().replace(/[$,]/g, '');
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    errors.push({ field, message: `Must be a valid number (received "${value}")` });
    return undefined;
  }
  if (opts?.integer && !Number.isInteger(num)) {
    errors.push({ field, message: `Must be a whole number (received "${value}")` });
    return undefined;
  }
  return num;
};

const parseDelimitedList = (value: string | undefined, separators = /[|,;]/): string[] => {
  if (!value || !value.trim()) return [];
  return [
    ...new Set(
      value
        .split(separators)
        .map((item) => item.trim())
        .filter(Boolean)
    )
  ];
};

const parseDateIso = (
  value: string | undefined,
  field: string,
  errors: BulkFieldError[]
): string | undefined => {
  if (!value || !value.trim()) return undefined;
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) {
    errors.push({
      field,
      message: `Invalid date "${value}". Use YYYY-MM-DD or ISO format.`
    });
    return undefined;
  }
  return parsed.toISOString();
};

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const formatRichText = (value: string | undefined, asList = false): string | undefined => {
  if (!value || !value.trim()) return undefined;
  const trimmed = value.trim();
  if (/<[a-z][\s\S]*>/i.test(trimmed)) {
    return trimmed;
  }
  if (asList) {
    const items = trimmed
      .split(/\r?\n|\|/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (items.length > 0) {
      return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    }
  }
  return trimmed
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
};

const parseSpecifications = (
  value: string | undefined,
  errors: BulkFieldError[]
): Array<{ name: string; value: string }> => {
  if (!value || !value.trim()) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        errors.push({ field: 'specifications', message: 'JSON specifications must be an array' });
        return [];
      }
      return parsed
        .map((item) => ({
          name: String(item?.name ?? '').trim(),
          value: String(item?.value ?? '').trim()
        }))
        .filter((item) => item.name && item.value);
    } catch {
      errors.push({ field: 'specifications', message: 'Invalid JSON in specifications column' });
      return [];
    }
  }

  const pairs = trimmed
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
  const specs: Array<{ name: string; value: string }> = [];
  for (const pair of pairs) {
    const colonIdx = pair.indexOf(':');
    if (colonIdx <= 0 || colonIdx === pair.length - 1) {
      errors.push({
        field: 'specifications',
        message: `Invalid specification "${pair}". Expected format "Name: Value | Name2: Value2".`
      });
      continue;
    }
    specs.push({
      name: pair.slice(0, colonIdx).trim(),
      value: pair.slice(colonIdx + 1).trim()
    });
  }
  return specs;
};

const resolveImageValue = (
  rawValue: string | undefined,
  field: string,
  errors: BulkFieldError[],
  imageMap?: Record<string, string>
): string => {
  if (!rawValue || !rawValue.trim()) return '';
  const val = rawValue.trim();

  if (imageMap) {
    if (imageMap[val]) return imageMap[val];
    const lowerVal = val.toLowerCase();
    const matchedKey = Object.keys(imageMap).find((k) => k.toLowerCase() === lowerVal);
    if (matchedKey) return imageMap[matchedKey];
  }

  if (val.startsWith('/')) {
    return val;
  }

  try {
    const parsedUrl = new URL(val);
    if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
      return val;
    }
  } catch {
    // Fall through to error
  }

  errors.push({
    field,
    message: `Invalid image URL "${val}". Use an https:// image link or pre-uploaded filename.`
  });
  return '';
};

const resolveLookupMaps = (refs: ReferenceCatalogData) => {
  const categoryById = new Map<string, ReferenceCatalogData['categories'][number]>();
  const categoryByName = new Map<string, ReferenceCatalogData['categories'][number]>();
  for (const cat of refs.categories) {
    categoryById.set(cat.id, cat);
    categoryByName.set(cat.name.trim().toLowerCase(), cat);
  }

  const zoneById = new Map(refs.shippingZones.map((z) => [z.id, z]));
  const zoneByName = new Map(refs.shippingZones.map((z) => [z.zoneName.trim().toLowerCase(), z]));

  const courierById = new Map(refs.couriers.map((c) => [c.id, c]));
  const courierByName = new Map(refs.couriers.map((c) => [c.name.trim().toLowerCase(), c]));

  return { categoryById, categoryByName, zoneById, zoneByName, courierById, courierByName };
};

export const buildBulkProductCandidates = (
  parsedRows: Array<{ rowNumber: number; row: RawCsvRow }>,
  refs: ReferenceCatalogData,
  options?: { imageMap?: Record<string, string> }
): { candidates: ParsedProductCandidate[]; errors: BulkRowError[] } => {
  const errors: BulkRowError[] = [];
  const candidates: ParsedProductCandidate[] = [];
  const maps = resolveLookupMaps(refs);

  // Group rows by Product SKU (normalized lowercase key for grouping)
  const groupOrder: string[] = [];
  const groups = new Map<string, Array<{ rowNumber: number; row: RawCsvRow }>>();

  for (const entry of parsedRows) {
    const sku = entry.row.sku?.trim() || '';
    if (!sku) {
      errors.push({
        rowNumbers: [entry.rowNumber],
        sku: '',
        name: entry.row.name || '',
        fieldErrors: [{ field: 'sku', message: 'Product SKU is required on every row' }],
        rawRows: [entry.row]
      });
      continue;
    }
    const groupKey = sku.toLowerCase();
    if (!groups.has(groupKey)) {
      groupOrder.push(groupKey);
      groups.set(groupKey, []);
    }
    groups.get(groupKey)!.push(entry);
  }

  // Track variant SKUs globally across the CSV to catch cross-product collisions
  const seenVariantSkus = new Map<string, number>();

  for (const groupKey of groupOrder) {
    const groupEntries = groups.get(groupKey)!;
    const rowNumbers = groupEntries.map((g) => g.rowNumber);
    const rawRows = groupEntries.map((g) => g.row);
    const baseRow = groupEntries[0].row;
    const sku = baseRow.sku.trim();
    const fieldErrors: BulkFieldError[] = [];

    // Resolve Category
    let resolvedCategory: ReferenceCatalogData['categories'][number] | undefined;
    if (baseRow.categoryId) {
      resolvedCategory = maps.categoryById.get(baseRow.categoryId.trim());
    } else if (baseRow.category) {
      resolvedCategory = maps.categoryByName.get(baseRow.category.trim().toLowerCase());
    }
    if (!resolvedCategory) {
      fieldErrors.push({
        field: 'category',
        message:
          baseRow.category || baseRow.categoryId
            ? `Active category "${baseRow.category || baseRow.categoryId}" not found`
            : 'Category name or categoryId is required'
      });
    }

    // Resolve Subcategory
    let subcategoryId: string | undefined;
    let subcategoryName: string | undefined;
    if (resolvedCategory && (baseRow.subcategoryId || baseRow.subcategory)) {
      const subIdInput = baseRow.subcategoryId?.trim();
      const subNameInput = baseRow.subcategory?.trim().toLowerCase();
      const foundSub = resolvedCategory.subcategories.find((sub) =>
        subIdInput ? sub.id === subIdInput : sub.name.trim().toLowerCase() === subNameInput
      );
      if (!foundSub) {
        fieldErrors.push({
          field: 'subcategory',
          message: `Subcategory "${baseRow.subcategory || baseRow.subcategoryId}" does not belong to category "${resolvedCategory.name}"`
        });
      } else {
        subcategoryId = foundSub.id;
        subcategoryName = foundSub.name;
      }
    }

    // Resolve Shipping Zone & Courier
    let shippingZoneId: string | undefined;
    if (baseRow.shippingZoneId || baseRow.shippingZone) {
      const zone = baseRow.shippingZoneId
        ? maps.zoneById.get(baseRow.shippingZoneId.trim())
        : maps.zoneByName.get(baseRow.shippingZone.trim().toLowerCase());
      if (!zone) {
        fieldErrors.push({
          field: 'shippingZone',
          message: `Active shipping zone "${baseRow.shippingZone || baseRow.shippingZoneId}" not found`
        });
      } else {
        shippingZoneId = zone.id;
      }
    }

    let courierId: string | undefined;
    if (baseRow.courierId || baseRow.courier) {
      const courier = baseRow.courierId
        ? maps.courierById.get(baseRow.courierId.trim())
        : maps.courierByName.get(baseRow.courier.trim().toLowerCase());
      if (!courier) {
        fieldErrors.push({
          field: 'courier',
          message: `Active courier "${baseRow.courier || baseRow.courierId}" not found`
        });
      } else {
        courierId = courier.id;
      }
    }

    // Variant & Grouping Logic
    const hasExplicitVariantsFlag = parseBoolean(baseRow.hasVariants);
    if (baseRow.hasVariants && hasExplicitVariantsFlag === undefined) {
      fieldErrors.push({
        field: 'hasVariants',
        message: `Invalid boolean "${baseRow.hasVariants}". Use TRUE or FALSE.`
      });
    }
    const anyVariantSkuPresent = groupEntries.some((g) => Boolean(g.row.variantSku?.trim()));
    const hasVariants =
      groupEntries.length > 1 || Boolean(hasExplicitVariantsFlag) || anyVariantSkuPresent;

    if (groupEntries.length > 1 && hasExplicitVariantsFlag === false) {
      fieldErrors.push({
        field: 'sku',
        message: `Duplicate SKU "${sku}" across rows ${rowNumbers.join(', ')} with hasVariants=FALSE.`
      });
    }

    const variants: Array<Record<string, unknown>> = [];
    if (hasVariants) {
      for (const entry of groupEntries) {
        const vSku = entry.row.variantSku?.trim();
        if (!vSku) {
          fieldErrors.push({
            field: 'variantSku',
            message: `Row ${entry.rowNumber}: variantSku is required when product has variants`
          });
          continue;
        }
        const vSkuKey = vSku.toLowerCase();
        if (seenVariantSkus.has(vSkuKey)) {
          fieldErrors.push({
            field: 'variantSku',
            message: `Row ${entry.rowNumber}: Duplicate variantSku "${vSku}" (also seen on row ${seenVariantSkus.get(vSkuKey)})`
          });
        } else {
          seenVariantSkus.set(vSkuKey, entry.rowNumber);
        }

        const vPrice = entry.row.variantPrice
          ? parseOptionalNumber(entry.row.variantPrice, 'variantPrice', fieldErrors)
          : parseOptionalNumber(baseRow.basePrice, 'variantPrice', fieldErrors);
        const vStock = entry.row.variantStock
          ? parseOptionalNumber(entry.row.variantStock, 'variantStock', fieldErrors, {
              integer: true
            })
          : 0;
        const vImage = entry.row.variantImage
          ? resolveImageValue(
              entry.row.variantImage,
              'variantImage',
              fieldErrors,
              options?.imageMap
            )
          : undefined;

        variants.push({
          sku: vSku,
          image: vImage || undefined,
          color: entry.row.variantColor?.trim() || undefined,
          size: entry.row.variantSize?.trim() || undefined,
          material: entry.row.variantMaterial?.trim() || undefined,
          storage: entry.row.variantStorage?.trim() || undefined,
          price: vPrice ?? 0,
          stock: vStock ?? 0
        });
      }
    }

    // Images
    const thumbnail = resolveImageValue(
      baseRow.thumbnail,
      'thumbnail',
      fieldErrors,
      options?.imageMap
    );
    const previewRawList = parseDelimitedList(baseRow.previewImages, /[|;]/);
    const previewImages = previewRawList
      .map((item) => resolveImageValue(item, 'previewImages', fieldErrors, options?.imageMap))
      .filter(Boolean);

    const previewVideosRawList = parseDelimitedList(baseRow.previewVideos, /[|;]/);
    const previewVideos = previewVideosRawList
      .map((item) => resolveImageValue(item, 'previewVideos', fieldErrors, options?.imageMap))
      .filter(Boolean);

    // Condition & Enums
    const rawCondition = (baseRow.condition || Condition.NEW).trim().toUpperCase();
    if (!Object.values(Condition).includes(rawCondition as Condition)) {
      fieldErrors.push({
        field: 'condition',
        message: `Invalid condition "${baseRow.condition}". Use NEW, RENEWED, or USED.`
      });
    }

    const rawShippingFeeType = (baseRow.shippingFeeType || ShippingFeeType.FREE)
      .trim()
      .toUpperCase();
    if (!Object.values(ShippingFeeType).includes(rawShippingFeeType as ShippingFeeType)) {
      fieldErrors.push({
        field: 'shippingFeeType',
        message: `Invalid shippingFeeType "${baseRow.shippingFeeType}". Use FREE, STANDARD, or PREDEFINED.`
      });
    }

    let discountType: DiscountType | undefined;
    if (baseRow.discountType) {
      const upperDiscount = baseRow.discountType.trim().toUpperCase();
      if (!Object.values(DiscountType).includes(upperDiscount as DiscountType)) {
        fieldErrors.push({
          field: 'discountType',
          message: `Invalid discountType "${baseRow.discountType}". Use PERCENTAGE or FIXED.`
        });
      } else {
        discountType = upperDiscount as DiscountType;
      }
    }

    // Numeric Fields with Safe Defaults
    const basePrice = parseOptionalNumber(baseRow.basePrice, 'basePrice', fieldErrors);
    if (basePrice === undefined) {
      fieldErrors.push({ field: 'basePrice', message: 'Base price is required' });
    }
    const oldPrice = parseOptionalNumber(baseRow.oldPrice, 'oldPrice', fieldErrors);
    const discountValue = parseOptionalNumber(baseRow.discountValue, 'discountValue', fieldErrors);
    const taxAmount = parseOptionalNumber(baseRow.taxAmount, 'taxAmount', fieldErrors);
    const vatGst = parseOptionalNumber(baseRow.vatGst, 'vatGst', fieldErrors);
    const importCharges = parseOptionalNumber(baseRow.importCharges, 'importCharges', fieldErrors);
    const handlingFee = parseOptionalNumber(baseRow.handlingFee, 'handlingFee', fieldErrors);
    const shippingCost = parseOptionalNumber(baseRow.shippingCost, 'shippingCost', fieldErrors);

    const minDeliveryDays =
      parseOptionalNumber(baseRow.minDeliveryDays, 'minDeliveryDays', fieldErrors, {
        integer: true
      }) ?? 2;
    const maxDeliveryDays =
      parseOptionalNumber(baseRow.maxDeliveryDays, 'maxDeliveryDays', fieldErrors, {
        integer: true
      }) ?? Math.max(5, minDeliveryDays);

    const variantStockSum = variants.reduce(
      (sum, variant) => sum + (Number(variant.stock) || 0),
      0
    );
    const parsedStock = parseOptionalNumber(baseRow.stockQuantity, 'stockQuantity', fieldErrors, {
      integer: true
    });
    const stockQuantity =
      parsedStock !== undefined ? parsedStock : hasVariants ? variantStockSum : 0;

    let stockStatus: StockStatus =
      stockQuantity > 0 ? StockStatus.AVAILABLE : StockStatus.OUT_OF_STOCK;
    if (baseRow.stockStatus) {
      const upperStatus = baseRow.stockStatus.trim().toUpperCase();
      if (!Object.values(StockStatus).includes(upperStatus as StockStatus)) {
        fieldErrors.push({
          field: 'stockStatus',
          message: `Invalid stockStatus "${baseRow.stockStatus}". Use AVAILABLE or OUT_OF_STOCK.`
        });
      } else {
        stockStatus = upperStatus as StockStatus;
      }
    }

    const lowStockAlertQuantity =
      parseOptionalNumber(baseRow.lowStockAlertQuantity, 'lowStockAlertQuantity', fieldErrors, {
        integer: true
      }) ?? 5;
    const minOrderQuantity =
      parseOptionalNumber(baseRow.minOrderQuantity, 'minOrderQuantity', fieldErrors, {
        integer: true
      }) ?? 1;
    const maxOrderQuantity =
      parseOptionalNumber(baseRow.maxOrderQuantity, 'maxOrderQuantity', fieldErrors, {
        integer: true
      }) ?? Math.max(100, minOrderQuantity);

    const dealStartDate = parseDateIso(baseRow.dealStartDate, 'dealStartDate', fieldErrors);
    const dealEndDate = parseDateIso(baseRow.dealEndDate, 'dealEndDate', fieldErrors);

    const deliveryStandardInput = parseBoolean(baseRow.deliveryStandard);
    const deliveryCod = parseBoolean(baseRow.deliveryCod, false) ?? false;
    const deliveryExpress = parseBoolean(baseRow.deliveryExpress, false) ?? false;
    const deliveryReturnPickup = parseBoolean(baseRow.deliveryReturnPickup, false) ?? false;
    const deliveryStandard =
      deliveryStandardInput !== undefined
        ? deliveryStandardInput
        : !deliveryCod && !deliveryExpress && !deliveryReturnPickup;

    const isActive = parseBoolean(baseRow.isActive, true) ?? true;
    const tags = parseDelimitedList(baseRow.tags, /[|,]/);
    const availableColors = parseDelimitedList(baseRow.availableColors, /[|,]/);
    const specifications = parseSpecifications(baseRow.specifications, fieldErrors);

    const candidatePayload = {
      name: baseRow.name?.trim() || '',
      sku,
      brand: baseRow.brand?.trim() || undefined,
      productType: baseRow.productType?.trim() || undefined,
      shortDescription: baseRow.shortDescription?.trim() || undefined,
      categoryId: resolvedCategory?.id || '',
      subcategoryId,
      tags,
      condition: rawCondition as Condition,
      availableColors,
      thumbnail,
      previewImages,
      previewVideos,
      hasVariants,
      variants,
      basePrice: basePrice ?? -1,
      oldPrice,
      discountType,
      discountValue,
      dealBadgeText: baseRow.dealBadgeText?.trim() || undefined,
      dealStartDate,
      dealEndDate,
      taxAmount,
      vatGst,
      importCharges,
      handlingFee,
      shipsFrom: baseRow.shipsFrom?.trim() || '',
      minDeliveryDays,
      maxDeliveryDays,
      shippingFeeType: rawShippingFeeType as ShippingFeeType,
      shippingCost,
      shippingZoneId,
      courierId,
      deliveryStandard,
      deliveryCod,
      deliveryExpress,
      deliveryReturnPickup,
      specifications,
      keyFeatures: formatRichText(baseRow.keyFeatures, true),
      detailedDescription: formatRichText(baseRow.detailedDescription, false),
      returnPolicy: baseRow.returnPolicy?.trim() || undefined,
      returnTerms: baseRow.returnTerms?.trim() || undefined,
      stockQuantity,
      stockStatus,
      lowStockAlertQuantity,
      minOrderQuantity,
      maxOrderQuantity,
      inventoryManagedBy: baseRow.inventoryManagedBy?.trim() || undefined,
      warehouseLocation: baseRow.warehouseLocation?.trim() || undefined,
      isActive
    };

    // Run canonical Product Zod validation if no pre-parse errors blocked construction
    const validation = productBodySchema.safeParse(candidatePayload);
    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const field = issue.path.join('.') || 'general';
        // Avoid duplicating an error already added during resolution (e.g., categoryId/thumbnail)
        const alreadyReported = fieldErrors.some(
          (err) =>
            err.field === field ||
            (err.field === 'category' && field === 'categoryId') ||
            (err.field === 'thumbnail' && field === 'thumbnail')
        );
        if (!alreadyReported) {
          fieldErrors.push({ field, message: issue.message });
        }
      }
    }

    if (fieldErrors.length > 0 || !validation.success) {
      errors.push({
        rowNumbers,
        sku,
        name: baseRow.name || '',
        fieldErrors,
        rawRows
      });
      continue;
    }

    candidates.push({
      groupKey,
      rowNumbers,
      rawRows,
      sku: validation.data.sku,
      name: validation.data.name,
      categoryName: resolvedCategory!.name,
      subcategoryName,
      thumbnail: validation.data.thumbnail,
      basePrice: validation.data.basePrice,
      stockQuantity: validation.data.stockQuantity,
      variantCount: validation.data.variants.length,
      payload: validation.data as unknown as Record<string, unknown>
    });
  }

  return { candidates, errors };
};

const getBulkImportReference = async (): Promise<ReferenceCatalogData> => {
  const [categories, shippingZones, couriers] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        subcategories: {
          select: { id: true, name: true, categoryId: true },
          orderBy: { name: 'asc' }
        }
      },
      orderBy: { name: 'asc' }
    }),
    prisma.shippingZone.findMany({
      where: { isActive: true },
      select: { id: true, zoneName: true, countries: true, isFreeShipping: true },
      orderBy: { zoneName: 'asc' }
    }),
    prisma.courier.findMany({
      where: { isActive: true },
      select: { id: true, name: true, deliveryTime: true },
      orderBy: { name: 'asc' }
    })
  ]);

  return { categories, shippingZones, couriers };
};

const checkDatabaseSkuCollisions = async (
  candidates: ParsedProductCandidate[]
): Promise<{
  validCandidates: ParsedProductCandidate[];
  collisionErrors: BulkRowError[];
}> => {
  if (!candidates.length) {
    return { validCandidates: [], collisionErrors: [] };
  }

  const allProductSkus = candidates.map((c) => c.sku);
  const allVariantSkus = candidates.flatMap((c) => {
    const variants = (c.payload.variants as Array<{ sku: string }>) || [];
    return variants.map((v) => v.sku);
  });

  const [existingProducts, existingVariants] = await Promise.all([
    prisma.product.findMany({
      where: { sku: { in: allProductSkus } },
      select: { sku: true }
    }),
    allVariantSkus.length
      ? prisma.productVariant.findMany({
          where: { sku: { in: allVariantSkus } },
          select: { sku: true }
        })
      : Promise.resolve([])
  ]);

  const existingProductSkuSet = new Set(existingProducts.map((p) => p.sku));
  const existingVariantSkuSet = new Set(existingVariants.map((v) => v.sku));

  const validCandidates: ParsedProductCandidate[] = [];
  const collisionErrors: BulkRowError[] = [];

  for (const candidate of candidates) {
    const skuErrors: BulkFieldError[] = [];
    if (existingProductSkuSet.has(candidate.sku)) {
      skuErrors.push({
        field: 'sku',
        message: `Product SKU "${candidate.sku}" already exists in database`
      });
    }

    const variants = (candidate.payload.variants as Array<{ sku: string }>) || [];
    for (const variant of variants) {
      if (existingVariantSkuSet.has(variant.sku)) {
        skuErrors.push({
          field: 'variantSku',
          message: `Variant SKU "${variant.sku}" already exists in database`
        });
      }
    }

    if (skuErrors.length > 0) {
      collisionErrors.push({
        rowNumbers: candidate.rowNumbers,
        sku: candidate.sku,
        name: candidate.name,
        fieldErrors: skuErrors,
        rawRows: candidate.rawRows
      });
    } else {
      validCandidates.push(candidate);
    }
  }

  return { validCandidates, collisionErrors };
};

const analyzeBulkProductCsv = async (csvBuffer: Buffer, imageMap?: Record<string, string>) => {
  const parsedRows = parseCsvBuffer(csvBuffer);
  const refs = await getBulkImportReference();
  const { candidates, errors: parseErrors } = buildBulkProductCandidates(parsedRows, refs, {
    imageMap
  });
  const { validCandidates, collisionErrors } = await checkDatabaseSkuCollisions(candidates);
  const allErrors = [...parseErrors, ...collisionErrors].sort(
    (a, b) => (a.rowNumbers[0] ?? 0) - (b.rowNumbers[0] ?? 0)
  );

  return {
    totalRows: parsedRows.length,
    totalProducts: validCandidates.length + allErrors.length,
    validCandidates,
    errors: allErrors
  };
};

const previewBulkProductCsv = async (
  csvBuffer: Buffer,
  imageMap?: Record<string, string>
): Promise<BulkImportPreviewResult> => {
  const analysis = await analyzeBulkProductCsv(csvBuffer, imageMap);

  return {
    summary: {
      totalRows: analysis.totalRows,
      totalProducts: analysis.totalProducts,
      validCount: analysis.validCandidates.length,
      errorCount: analysis.errors.length
    },
    validProducts: analysis.validCandidates.map((c) => ({
      rowNumbers: c.rowNumbers,
      sku: c.sku,
      name: c.name,
      categoryName: c.categoryName,
      subcategoryName: c.subcategoryName,
      thumbnail: c.thumbnail,
      basePrice: c.basePrice,
      stockQuantity: c.stockQuantity,
      hasVariants: Boolean(c.payload.hasVariants),
      variantCount: c.variantCount,
      shippingFeeType: String(c.payload.shippingFeeType || 'FREE')
    })),
    errors: analysis.errors
  };
};

const commitBulkProductCsv = async (
  vendorId: string,
  csvBuffer: Buffer,
  options?: { imageMap?: Record<string, string>; skipInvalidRows?: boolean }
): Promise<BulkImportCommitResult> => {
  const analysis = await analyzeBulkProductCsv(csvBuffer, options?.imageMap);

  if (analysis.errors.length > 0 && options?.skipInvalidRows === false) {
    throw new AppError(
      400,
      `CSV contains ${analysis.errors.length} invalid product group(s). Fix errors or enable skipInvalidRows.`
    );
  }

  if (analysis.validCandidates.length === 0) {
    throw new AppError(400, 'No valid products found to import');
  }

  const createdProducts: BulkImportCommitResult['createdProducts'] = [];
  const runtimeErrors: BulkRowError[] = [...analysis.errors];
  let failedDuringSaveCount = 0;

  for (const candidate of analysis.validCandidates) {
    try {
      const created = await ProductService.createProduct(vendorId, candidate.payload);
      createdProducts.push({
        id: created.id,
        name: created.name,
        sku: created.sku,
        slug: created.slug,
        rowNumbers: candidate.rowNumbers
      });
    } catch (err) {
      failedDuringSaveCount += 1;
      const message = err instanceof Error ? err.message : 'Failed to create product';
      runtimeErrors.push({
        rowNumbers: candidate.rowNumbers,
        sku: candidate.sku,
        name: candidate.name,
        fieldErrors: [{ field: 'general', message }],
        rawRows: candidate.rawRows
      });
    }
  }

  runtimeErrors.sort((a, b) => (a.rowNumbers[0] ?? 0) - (b.rowNumbers[0] ?? 0));

  return {
    summary: {
      totalRows: analysis.totalRows,
      totalProducts: analysis.totalProducts,
      createdCount: createdProducts.length,
      skippedErrorCount: analysis.errors.length,
      failedDuringSaveCount
    },
    createdProducts,
    errors: runtimeErrors
  };
};

export const ProductBulkImportService = {
  getBulkImportReference,
  previewBulkProductCsv,
  commitBulkProductCsv
};
