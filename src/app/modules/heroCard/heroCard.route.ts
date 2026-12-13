import { Role } from '@prisma/client';
import express from 'express';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { HeroCardController } from './heroCard.controller';
import { HeroCardValidation } from './heroCard.validation';

const router = express.Router();

router.get('/', HeroCardController.getPublicHeroCards);
router.get('/settings', HeroCardController.getHeroSectionSettings);
router.get('/admin', auth(Role.ADMIN), HeroCardController.getAdminHeroCards);
router.patch(
  '/settings',
  auth(Role.ADMIN),
  validateRequest(HeroCardValidation.updateHeroSettingsValidationSchema),
  HeroCardController.updateHeroSectionSettings
);
router.post(
  '/',
  auth(Role.ADMIN),
  validateRequest(HeroCardValidation.createHeroCardValidationSchema),
  HeroCardController.createHeroCard
);
router.patch(
  '/:id',
  auth(Role.ADMIN),
  validateRequest(HeroCardValidation.updateHeroCardValidationSchema),
  HeroCardController.updateHeroCard
);
router.delete('/:id', auth(Role.ADMIN), HeroCardController.deleteHeroCard);

export const HeroCardRoutes = router;
