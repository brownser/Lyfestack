import { Router } from 'express';
import { getTemplateById, getTemplates } from './template.controller';

const router = Router();

router.get('/', getTemplates);
router.get('/:id', getTemplateById);

export { router as templateRoutes };
