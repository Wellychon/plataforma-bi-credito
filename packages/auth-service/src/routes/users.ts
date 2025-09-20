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
 * /api/users:
 *   get:
 *     summary: Get users in company
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.get('/', authorize(['admin', 'analista']), async (req: AuthenticatedRequest, res, next) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = db('usuarios')
      .select('id', 'nome', 'email', 'telefone', 'perfil', 'ativo', 'ultimo_login', 'created_at')
      .where('empresa_id', req.user.empresa_id)
      .orderBy('created_at', 'desc');

    if (search) {
      query = query.where(function() {
        this.where('nome', 'ilike', `%${search}%`)
          .orWhere('email', 'ilike', `%${search}%`);
      });
    }

    const [users, total] = await Promise.all([
      query.offset(offset).limit(Number(limit)),
      query.clone().count('* as count').first()
    ]);

    res.json({
      success: true,
      data: users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: Number(total?.count || 0),
        pages: Math.ceil(Number(total?.count || 0) / Number(limit))
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/users:
 *   post:
 *     summary: Create new user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', 
  authorize(['admin']),
  [
    body('nome').isLength({ min: 2, max: 255 }),
    body('email').isEmail().normalizeEmail(),
    body('perfil').isIn(['admin', 'analista', 'operador', 'cliente']),
    body('telefone').optional().isLength({ min: 10, max: 15 })
  ],
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return next(createError('Invalid input data', 400));
      }

      const { nome, email, perfil, telefone } = req.body;

      // Check if user already exists
      const existingUser = await db('usuarios')
        .where({ email })
        .first();

      if (existingUser) {
        return next(createError('User already exists', 409));
      }

      const [newUser] = await db('usuarios')
        .insert({
          empresa_id: req.user.empresa_id,
          nome,
          email,
          telefone,
          perfil,
          ativo: true
        })
        .returning(['id', 'nome', 'email', 'telefone', 'perfil', 'ativo', 'created_at']);

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: newUser
      });

    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Update user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id',
  authorize(['admin']),
  [
    body('nome').optional().isLength({ min: 2, max: 255 }),
    body('email').optional().isEmail().normalizeEmail(),
    body('perfil').optional().isIn(['admin', 'analista', 'operador', 'cliente']),
    body('telefone').optional().isLength({ min: 10, max: 15 }),
    body('ativo').optional().isBoolean()
  ],
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return next(createError('Invalid input data', 400));
      }

      const { id } = req.params;
      const updates = req.body;

      // Remove undefined fields
      Object.keys(updates).forEach(key => 
        updates[key] === undefined && delete updates[key]
      );

      const [updatedUser] = await db('usuarios')
        .where({ 
          id, 
          empresa_id: req.user.empresa_id 
        })
        .update(updates)
        .returning(['id', 'nome', 'email', 'telefone', 'perfil', 'ativo', 'updated_at']);

      if (!updatedUser) {
        return next(createError('User not found', 404));
      }

      res.json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser
      });

    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     summary: Deactivate user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', authorize(['admin']), async (req: AuthenticatedRequest, res, next) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return next(createError('Cannot deactivate your own account', 400));
    }

    const [deactivatedUser] = await db('usuarios')
      .where({ 
        id, 
        empresa_id: req.user.empresa_id 
      })
      .update({ ativo: false })
      .returning(['id', 'nome', 'email']);

    if (!deactivatedUser) {
      return next(createError('User not found', 404));
    }

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });

  } catch (error) {
    next(error);
  }
});

export default router;