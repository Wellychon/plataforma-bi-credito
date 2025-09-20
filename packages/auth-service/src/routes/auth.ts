import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import passport from 'passport';
import { getDatabase } from '../config/database';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Helper function to get database connection
const getDB = () => getDatabase();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token:
 *                   type: string
 *                 user:
 *                   type: object
 */
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError('Invalid input data', 400));
    }

    const { email, password } = req.body;

    // Find user with company info
    const db = getDB();
    const user = await db('usuarios')
      .select(
        'usuarios.*',
        'empresas.nome as empresa_nome',
        'empresas.ativo as empresa_ativa'
      )
      .leftJoin('empresas', 'usuarios.empresa_id', 'empresas.id')
      .where('usuarios.email', email)
      .where('usuarios.ativo', true)
      .first();

    if (!user || !user.password_hash) {
      return next(createError('Invalid credentials', 401));
    }

    if (!user.empresa_ativa) {
      return next(createError('Company account is inactive', 403));
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return next(createError('Invalid credentials', 401));
    }

    // Update last login
    await db('usuarios')
      .where({ id: user.id })
      .update({ ultimo_login: new Date() });

    // Generate JWT token
    const token = jwt.sign(
      { 
        sub: user.id, 
        email: user.email,
        perfil: user.perfil,
        empresa_id: user.empresa_id
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Remove sensitive data
    delete user.password_hash;

    res.json({
      success: true,
      token,
      user
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nome:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *               empresa_nome:
 *                 type: string
 *               cnpj:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 */
router.post('/register', [
  body('nome').isLength({ min: 2, max: 255 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('empresa_nome').isLength({ min: 2, max: 255 }),
  body('cnpj').optional().isLength({ min: 14, max: 14 })
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError('Invalid input data', 400));
    }

    const { nome, email, password, empresa_nome, cnpj } = req.body;

    // Check if user already exists
    const existingUser = await db('usuarios')
      .where({ email })
      .first();

    if (existingUser) {
      return next(createError('User already exists', 409));
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // Start transaction
    const result = await db.transaction(async (trx) => {
      // Create company
      const [empresa] = await trx('empresas')
        .insert({
          nome: empresa_nome,
          cnpj: cnpj,
          email: email,
          ativo: true
        })
        .returning('*');

      // Create user
      const [user] = await trx('usuarios')
        .insert({
          empresa_id: empresa.id,
          nome,
          email,
          password_hash,
          perfil: 'admin', // First user is always admin
          ativo: true
        })
        .returning('*');

      // Create default white label config
      await trx('configuracoes_whitelabel')
        .insert({
          empresa_id: empresa.id,
          cor_primaria: '#007bff',
          cor_secundaria: '#6c757d',
          modulos_ativos: {
            crm: true,
            risk: true,
            bi: true
          }
        });

      return { user, empresa };
    });

    // Remove sensitive data
    delete result.user.password_hash;

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: result.user,
      empresa: result.empresa
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/auth/google:
 *   get:
 *     summary: Initiate Google OAuth login
 *     tags: [Authentication]
 */
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

/**
 * @swagger
 * /api/auth/google/callback:
 *   get:
 *     summary: Google OAuth callback
 *     tags: [Authentication]
 */
router.get('/google/callback',
  passport.authenticate('google', { session: false }),
  async (req, res, next) => {
    try {
      const user = req.user as any;
      
      if (!user) {
        return next(createError('Authentication failed', 401));
      }

      // Generate JWT token
      const token = jwt.sign(
        { 
          sub: user.id, 
          email: user.email,
          perfil: user.perfil,
          empresa_id: user.empresa_id
        },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );

      // Redirect to frontend with token
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3100';
      res.redirect(`${frontendUrl}/auth/callback?token=${token}`);
      
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 */
router.get('/me', 
  passport.authenticate('jwt', { session: false }),
  async (req, res, next) => {
    try {
      const userId = (req.user as any)?.id;
      
      const user = await db('usuarios')
        .select(
          'usuarios.*',
          'empresas.nome as empresa_nome',
          'empresas.dominio_customizado'
        )
        .leftJoin('empresas', 'usuarios.empresa_id', 'empresas.id')
        .where('usuarios.id', userId)
        .first();

      if (!user) {
        return next(createError('User not found', 404));
      }

      delete user.password_hash;

      res.json({
        success: true,
        user
      });

    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Refresh JWT token
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 */
router.post('/refresh',
  passport.authenticate('jwt', { session: false }),
  (req, res) => {
    const user = req.user as any;
    
    const token = jwt.sign(
      { 
        sub: user.id, 
        email: user.email,
        perfil: user.perfil,
        empresa_id: user.empresa_id
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token
    });
  }
);

export default router;