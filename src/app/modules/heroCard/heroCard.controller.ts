import type { RequestHandler } from 'express';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { HeroCardService } from './heroCard.service';

const getPublicHeroCards: RequestHandler = catchAsync(async (_req, res) => {
  const result = await HeroCardService.getPublicHeroCards();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Hero cards retrieved successfully',
    data: result
  });
});

const getAdminHeroCards: RequestHandler = catchAsync(async (_req, res) => {
  const result = await HeroCardService.getAdminHeroCards();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Admin hero cards retrieved successfully',
    data: result
  });
});

const createHeroCard: RequestHandler = catchAsync(async (req, res) => {
  const result = await HeroCardService.createHeroCard(req.body);
  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Hero card created successfully',
    data: result
  });
});

const updateHeroCard: RequestHandler = catchAsync(async (req, res) => {
  const result = await HeroCardService.updateHeroCard(req.params.id as string, req.body);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Hero card updated successfully',
    data: result
  });
});

const deleteHeroCard: RequestHandler = catchAsync(async (req, res) => {
  const result = await HeroCardService.deleteHeroCard(req.params.id as string);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Hero card deleted successfully',
    data: result
  });
});

const getHeroSectionSettings: RequestHandler = catchAsync(async (_req, res) => {
  const result = await HeroCardService.getHeroSectionSettings();
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Hero section settings retrieved successfully',
    data: result
  });
});

const updateHeroSectionSettings: RequestHandler = catchAsync(async (req, res) => {
  const result = await HeroCardService.updateHeroSectionSettings(req.body);
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Hero section background updated successfully',
    data: result
  });
});

export const HeroCardController = {
  getPublicHeroCards,
  getAdminHeroCards,
  createHeroCard,
  updateHeroCard,
  deleteHeroCard,
  getHeroSectionSettings,
  updateHeroSectionSettings
};
