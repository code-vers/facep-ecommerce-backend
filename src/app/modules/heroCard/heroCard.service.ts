import AppError from '../../errors/AppError';
import prisma from '../../utils/prisma';

export interface HeroCardItemPayload {
  imageUrl: string;
  subcategoryId: string;
}

export interface CreateHeroCardPayload {
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  backgroundColor?: string | null;
  textColor?: string;
  categoryId: string;
  sortOrder?: number;
  isActive?: boolean;
  items?: HeroCardItemPayload[];
}

export type UpdateHeroCardPayload = Partial<CreateHeroCardPayload>;

const heroCardInclude = {
  category: {
    select: {
      id: true,
      name: true,
      imageUrl: true,
      isActive: true
    }
  },
  items: {
    include: {
      subcategory: {
        select: {
          id: true,
          name: true,
          categoryId: true
        }
      }
    },
    orderBy: { sortOrder: 'asc' as const }
  }
};

const getPublicHeroCards = async () => {
  return prisma.heroCard.findMany({
    where: {
      isActive: true,
      category: { isActive: true }
    },
    include: heroCardInclude,
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }]
  });
};

const getAdminHeroCards = async () => {
  return prisma.heroCard.findMany({
    include: heroCardInclude,
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }]
  });
};

const assertActiveCategory = async (categoryId: string) => {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, isActive: true },
    select: { id: true }
  });
  if (!category) {
    throw new AppError(400, 'Selected redirect category is unavailable');
  }
};

const assertValidSubcategoryItems = async (categoryId: string, items: HeroCardItemPayload[]) => {
  if (!items.length) return;
  const subIds = Array.from(new Set(items.map((item) => item.subcategoryId)));
  const validSubs = await prisma.subcategory.findMany({
    where: { id: { in: subIds }, categoryId },
    select: { id: true }
  });
  const validSet = new Set(validSubs.map((s) => s.id));
  if (subIds.some((id) => !validSet.has(id))) {
    throw new AppError(
      400,
      'Each showcase image must reference a subcategory belonging to the selected category'
    );
  }
};

const createHeroCard = async (payload: CreateHeroCardPayload) => {
  await assertActiveCategory(payload.categoryId);

  const items = payload.items ?? [];
  if (items.length > 0) {
    if (payload.imageUrl || !payload.backgroundColor) {
      throw new AppError(
        400,
        'Subcategory showcase images are only allowed when using a background color'
      );
    }
    await assertValidSubcategoryItems(payload.categoryId, items);
  }

  return prisma.heroCard.create({
    data: {
      title: payload.title.trim(),
      subtitle: payload.subtitle?.trim() || null,
      imageUrl: payload.imageUrl?.trim() || null,
      backgroundColor: payload.backgroundColor?.trim() || null,
      textColor: payload.textColor || '#FFFFFF',
      categoryId: payload.categoryId,
      sortOrder: payload.sortOrder ?? 0,
      isActive: payload.isActive ?? true,
      ...(items.length > 0
        ? {
            items: {
              create: items.map((item, idx) => ({
                imageUrl: item.imageUrl.trim(),
                subcategoryId: item.subcategoryId,
                sortOrder: idx
              }))
            }
          }
        : {})
    },
    include: heroCardInclude
  });
};

const updateHeroCard = async (id: string, payload: UpdateHeroCardPayload) => {
  const existing = await prisma.heroCard.findUnique({
    where: { id },
    include: { items: true }
  });
  if (!existing) {
    throw new AppError(404, 'Hero card not found');
  }

  const nextCategoryId = payload.categoryId ?? existing.categoryId;
  if (payload.categoryId) {
    await assertActiveCategory(payload.categoryId);
  }

  const nextImageUrl =
    payload.imageUrl === undefined ? existing.imageUrl : payload.imageUrl?.trim() || null;
  const nextBgColor =
    payload.backgroundColor === undefined
      ? existing.backgroundColor
      : payload.backgroundColor?.trim() || null;

  if (!nextImageUrl && !nextBgColor) {
    throw new AppError(400, 'Either media (image/video) or a background color is required');
  }

  const hasExplicitItems = payload.items !== undefined;
  const effectiveItems: HeroCardItemPayload[] = hasExplicitItems
    ? (payload.items ?? [])
    : existing.items.map((i) => ({ imageUrl: i.imageUrl, subcategoryId: i.subcategoryId }));

  // Switching to image/video background clears color-card showcase tiles automatically
  const shouldClearForMediaMode = Boolean(nextImageUrl || !nextBgColor);
  const finalItems = shouldClearForMediaMode ? [] : effectiveItems;

  if (hasExplicitItems && finalItems.length > 0 && shouldClearForMediaMode) {
    throw new AppError(
      400,
      'Subcategory showcase images are only allowed when using a background color'
    );
  }

  if (finalItems.length > 0) {
    await assertValidSubcategoryItems(nextCategoryId, finalItems);
  }

  const shouldSyncItems = hasExplicitItems || shouldClearForMediaMode;

  return prisma.$transaction(async (tx) => {
    if (shouldSyncItems) {
      await tx.heroCardItem.deleteMany({ where: { heroCardId: id } });
    }

    return tx.heroCard.update({
      where: { id },
      data: {
        ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
        ...(payload.subtitle !== undefined ? { subtitle: payload.subtitle?.trim() || null } : {}),
        ...(payload.imageUrl !== undefined ? { imageUrl: nextImageUrl } : {}),
        ...(payload.backgroundColor !== undefined ? { backgroundColor: nextBgColor } : {}),
        ...(payload.textColor !== undefined ? { textColor: payload.textColor } : {}),
        ...(payload.categoryId !== undefined ? { categoryId: payload.categoryId } : {}),
        ...(payload.sortOrder !== undefined ? { sortOrder: payload.sortOrder } : {}),
        ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
        ...(shouldSyncItems && finalItems.length > 0
          ? {
              items: {
                create: finalItems.map((item, idx) => ({
                  imageUrl: item.imageUrl.trim(),
                  subcategoryId: item.subcategoryId,
                  sortOrder: idx
                }))
              }
            }
          : {})
      },
      include: heroCardInclude
    });
  });
};

const deleteHeroCard = async (id: string) => {
  const existing = await prisma.heroCard.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'Hero card not found');
  }

  return prisma.heroCard.delete({ where: { id } });
};

export interface HeroSectionSettingsPayload {
  heroBgColor?: string | null;
  heroBgAngle?: number;
  topNavColor1?: string | null;
  topNavColor2?: string | null;
  topNavStartSlot?: number;
  subNavColor1?: string | null;
  subNavColor2?: string | null;
  subNavStartSlot?: number;
}

const settingsSelect = {
  heroBgColor: true,
  heroBgAngle: true,
  topNavColor1: true,
  topNavColor2: true,
  topNavStartSlot: true,
  topNavSwitchedAt: true,
  subNavColor1: true,
  subNavColor2: true,
  subNavStartSlot: true,
  subNavSwitchedAt: true
};

const normalizeOptionalColor = (value: string | null | undefined) =>
  value === undefined ? undefined : value?.trim() || null;

const getHeroSectionSettings = async () => {
  return prisma.platformSettings.upsert({
    where: { id: 'platform' },
    create: { id: 'platform' },
    update: {},
    select: settingsSelect
  });
};

const updateHeroSectionSettings = async (payload: HeroSectionSettingsPayload) => {
  const heroBgColor = normalizeOptionalColor(payload.heroBgColor);
  const topNavColor1 = normalizeOptionalColor(payload.topNavColor1);
  const topNavColor2 = normalizeOptionalColor(payload.topNavColor2);
  const subNavColor1 = normalizeOptionalColor(payload.subNavColor1);
  const subNavColor2 = normalizeOptionalColor(payload.subNavColor2);
  const now = new Date();

  return prisma.platformSettings.upsert({
    where: { id: 'platform' },
    create: {
      id: 'platform',
      heroBgColor: heroBgColor ?? null,
      heroBgAngle: payload.heroBgAngle ?? 90,
      topNavColor1: topNavColor1 ?? null,
      topNavColor2: topNavColor2 ?? null,
      topNavStartSlot: payload.topNavStartSlot ?? 0,
      topNavSwitchedAt: now,
      subNavColor1: subNavColor1 ?? null,
      subNavColor2: subNavColor2 ?? null,
      subNavStartSlot: payload.subNavStartSlot ?? 0,
      subNavSwitchedAt: now
    },
    update: {
      ...(heroBgColor !== undefined ? { heroBgColor } : {}),
      ...(payload.heroBgAngle !== undefined ? { heroBgAngle: payload.heroBgAngle } : {}),
      ...(topNavColor1 !== undefined ? { topNavColor1 } : {}),
      ...(topNavColor2 !== undefined ? { topNavColor2 } : {}),
      ...(payload.topNavStartSlot !== undefined
        ? { topNavStartSlot: payload.topNavStartSlot, topNavSwitchedAt: now }
        : {}),
      ...(subNavColor1 !== undefined ? { subNavColor1 } : {}),
      ...(subNavColor2 !== undefined ? { subNavColor2 } : {}),
      ...(payload.subNavStartSlot !== undefined
        ? { subNavStartSlot: payload.subNavStartSlot, subNavSwitchedAt: now }
        : {})
    },
    select: settingsSelect
  });
};

export const HeroCardService = {
  getPublicHeroCards,
  getAdminHeroCards,
  createHeroCard,
  updateHeroCard,
  deleteHeroCard,
  getHeroSectionSettings,
  updateHeroSectionSettings
};
