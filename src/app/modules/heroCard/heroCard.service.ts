import AppError from '../../errors/AppError';
import prisma from '../../utils/prisma';

export interface CreateHeroCardPayload {
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  backgroundColor?: string | null;
  textColor?: string;
  categoryId: string;
  sortOrder?: number;
  isActive?: boolean;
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

const createHeroCard = async (payload: CreateHeroCardPayload) => {
  await assertActiveCategory(payload.categoryId);

  return prisma.heroCard.create({
    data: {
      title: payload.title.trim(),
      subtitle: payload.subtitle?.trim() || null,
      imageUrl: payload.imageUrl?.trim() || null,
      backgroundColor: payload.backgroundColor?.trim() || null,
      textColor: payload.textColor || '#FFFFFF',
      categoryId: payload.categoryId,
      sortOrder: payload.sortOrder ?? 0,
      isActive: payload.isActive ?? true
    },
    include: heroCardInclude
  });
};

const updateHeroCard = async (id: string, payload: UpdateHeroCardPayload) => {
  const existing = await prisma.heroCard.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'Hero card not found');
  }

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

  return prisma.heroCard.update({
    where: { id },
    data: {
      ...(payload.title !== undefined ? { title: payload.title.trim() } : {}),
      ...(payload.subtitle !== undefined ? { subtitle: payload.subtitle?.trim() || null } : {}),
      ...(payload.imageUrl !== undefined ? { imageUrl: nextImageUrl } : {}),
      ...(payload.backgroundColor !== undefined ? { backgroundColor: nextBgColor } : {}),
      ...(payload.textColor !== undefined ? { textColor: payload.textColor } : {}),
      ...(payload.categoryId !== undefined ? { categoryId: payload.categoryId } : {}),
      ...(payload.sortOrder !== undefined ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {})
    },
    include: heroCardInclude
  });
};

const deleteHeroCard = async (id: string) => {
  const existing = await prisma.heroCard.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'Hero card not found');
  }

  return prisma.heroCard.delete({ where: { id } });
};

export const HeroCardService = {
  getPublicHeroCards,
  getAdminHeroCards,
  createHeroCard,
  updateHeroCard,
  deleteHeroCard
};
