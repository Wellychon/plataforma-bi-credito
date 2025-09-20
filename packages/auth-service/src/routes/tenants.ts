import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth';
import { getDatabase } from '../config/database';
import { createError } from '../middleware/errorHandler';

const router = Router();
const db = getDatabase();

// Apply authentication to all routes
router.use(authenticate);

/**
 * @swagger
 * /api/tenants/config:
 *   get:
 *     summary: Get tenant configuration
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 */
router.get('/config', async (req: AuthenticatedRequest, res, next) => {
  try {
    const empresa = await db('empresas')
      .select('id', 'nome', 'email', 'telefone', 'endereco', 'dominio_customizado')
      .where('id', req.user.empresa_id)
      .first();

    if (!empresa) {
      return next(createError('Company not found', 404));
    }

    const whitelabel = await db('configuracoes_whitelabel')
      .where('empresa_id', req.user.empresa_id)
      .first();

    res.json({
      success: true,
      data: {
        empresa,
        whitelabel
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/tenants/config:
 *   put:
 *     summary: Update tenant configuration
 *     tags: [Tenants]
 *     security:
 *       - bearerAuth: []
 */
router.put('/config',
  authorize(['admin']),
  [
    body('nome').optional().isLength({ min: 2, max: 255 }),
    body('telefone').optional().isLength({ min: 10, max: 15 }),
    body('endereco').optional().isLength({ max: 500 }),
    body('dominio_customizado').optional()
  ],
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return next(createError('Invalid input data', 400));
      }

      const updates = req.body;

      // Remove undefined fields
      Object.keys(updates).forEach(key => 
        updates[key] === undefined && delete updates[key]
      );

      const [updatedEmpresa] = await db('empresas')
        .where('id', req.user.empresa_id)
        .update(updates)
        .returning(['id', 'nome', 'email', 'telefone', 'endereco', 'dominio_customizado', 'updated_at']);

      if (!updatedEmpresa) {
        return next(createError('Company not found', 404));
      }

      res.json({
        success: true,
        message: 'Configuration updated successfully',
        data: updatedEmpresa
      });

    } catch (error) {
      next(error);
    }
  }
);

export default router;