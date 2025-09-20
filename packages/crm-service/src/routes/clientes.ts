import { Router } from 'express';
import { body, validationResult, param, query } from 'express-validator';
import { getDatabase } from '../config/database';
import { createError } from '../middleware/errorHandler';

const router = Router();
const db = getDatabase();

// Mock authentication middleware - replace with real auth
const authenticate = (req: any, res: any, next: any) => {
  // Mock user for development
  req.user = {
    id: 'user-1',
    empresa_id: 'empresa-1',
    perfil: 'analista'
  };
  next();
};

router.use(authenticate);

/**
 * @swagger
 * /api/clientes:
 *   get:
 *     summary: Get clients list
 *     tags: [Clientes]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ativo, inativo, pendente, bloqueado]
 */
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isString(),
  query('status').optional().isIn(['ativo', 'inativo', 'pendente', 'bloqueado'])
], async (req: any, res: any, next: any) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError('Invalid query parameters', 400));
    }

    const { 
      page = 1, 
      limit = 20, 
      search = '', 
      status = '' 
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    let query = db('clientes')
      .select([
        'clientes.*',
        'usuarios.nome as analista_nome',
        'scores_risco.score_credito',
        'scores_risco.classificacao_risco'
      ])
      .leftJoin('usuarios', 'clientes.analista_responsavel_id', 'usuarios.id')
      .leftJoin('scores_risco', function() {
        this.on('clientes.id', '=', 'scores_risco.cliente_id')
          .andOn('scores_risco.ativo', '=', db.raw('true'));
      })
      .where('clientes.empresa_id', req.user.empresa_id)
      .orderBy('clientes.created_at', 'desc');

    // Apply filters
    if (search) {
      query = query.where(function() {
        this.where('clientes.nome', 'ilike', `%${search}%`)
          .orWhere('clientes.email', 'ilike', `%${search}%`)
          .orWhere('clientes.cpf_cnpj', 'ilike', `%${search}%`);
      });
    }

    if (status) {
      query = query.where('clientes.status', status);
    }

    const [clientes, total] = await Promise.all([
      query.offset(offset).limit(Number(limit)),
      query.clone().count('* as count').first()
    ]);

    res.json({
      success: true,
      data: clientes,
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
 * /api/clientes:
 *   post:
 *     summary: Create new client
 *     tags: [Clientes]
 */
router.post('/', [
  body('nome').isLength({ min: 2, max: 255 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('cpf_cnpj').isLength({ min: 11, max: 14 }),
  body('tipo_pessoa').isIn(['fisica', 'juridica']),
  body('telefone').optional().isLength({ min: 10, max: 15 }),
  body('setor').optional().isLength({ max: 100 }),
  body('segmento').optional().isLength({ max: 100 }),
  body('faturamento_anual').optional().isNumeric()
], async (req: any, res: any, next: any) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError('Invalid input data', 400));
    }

    const clienteData = {
      ...req.body,
      empresa_id: req.user.empresa_id,
      analista_responsavel_id: req.user.id,
      status: 'pendente'
    };

    const [newCliente] = await db('clientes')
      .insert(clienteData)
      .returning('*');

    // Create initial tasks for new client
    const initialTasks = [
      {
        cliente_id: newCliente.id,
        criado_por_id: req.user.id,
        atribuido_para_id: req.user.id,
        titulo: 'Coleta de Documentos',
        descricao: 'Coletar documentos necessários para análise de crédito',
        tipo: 'coleta_documentos',
        prioridade: 'alta'
      },
      {
        cliente_id: newCliente.id,
        criado_por_id: req.user.id,
        atribuido_para_id: req.user.id,
        titulo: 'Análise Inicial de Crédito',
        descricao: 'Realizar primeira análise de crédito do cliente',
        tipo: 'analise_credito',
        prioridade: 'media'
      }
    ];

    await db('tarefas').insert(initialTasks);

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`empresa_${req.user.empresa_id}`).emit('new_client', newCliente);

    res.status(201).json({
      success: true,
      message: 'Cliente criado com sucesso',
      data: newCliente
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/clientes/{id}:
 *   get:
 *     summary: Get client details
 *     tags: [Clientes]
 */
router.get('/:id', [
  param('id').isUUID()
], async (req: any, res: any, next: any) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError('Invalid client ID', 400));
    }

    const cliente = await db('clientes')
      .select([
        'clientes.*',
        'usuarios.nome as analista_nome',
        'usuarios.email as analista_email'
      ])
      .leftJoin('usuarios', 'clientes.analista_responsavel_id', 'usuarios.id')
      .where({
        'clientes.id': req.params.id,
        'clientes.empresa_id': req.user.empresa_id
      })
      .first();

    if (!cliente) {
      return next(createError('Cliente não encontrado', 404));
    }

    // Get related data
    const [tarefas, interacoes, scoreRisco, historicoInadimplencia] = await Promise.all([
      // Active tasks
      db('tarefas')
        .select(['tarefas.*', 'usuarios.nome as atribuido_para_nome'])
        .leftJoin('usuarios', 'tarefas.atribuido_para_id', 'usuarios.id')
        .where('cliente_id', cliente.id)
        .whereNot('status', 'cancelada')
        .orderBy('created_at', 'desc'),
      
      // Recent interactions
      db('interacoes')
        .select(['interacoes.*', 'usuarios.nome as usuario_nome'])
        .leftJoin('usuarios', 'interacoes.usuario_id', 'usuarios.id')
        .where('cliente_id', cliente.id)
        .orderBy('created_at', 'desc')
        .limit(10),
      
      // Current risk score
      db('scores_risco')
        .where({ cliente_id: cliente.id, ativo: true })
        .orderBy('created_at', 'desc')
        .first(),
      
      // Payment history
      db('historico_inadimplencia')
        .where('cliente_id', cliente.id)
        .orderBy('data_vencimento', 'desc')
        .limit(5)
    ]);

    res.json({
      success: true,
      data: {
        cliente,
        tarefas,
        interacoes,
        score_risco: scoreRisco,
        historico_inadimplencia: historicoInadimplencia
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/clientes/{id}:
 *   put:
 *     summary: Update client
 *     tags: [Clientes]
 */
router.put('/:id', [
  param('id').isUUID(),
  body('nome').optional().isLength({ min: 2, max: 255 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('telefone').optional().isLength({ min: 10, max: 15 }),
  body('status').optional().isIn(['ativo', 'inativo', 'pendente', 'bloqueado']),
  body('setor').optional().isLength({ max: 100 }),
  body('segmento').optional().isLength({ max: 100 }),
  body('faturamento_anual').optional().isNumeric()
], async (req: any, res: any, next: any) => {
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

    const [updatedCliente] = await db('clientes')
      .where({
        id: req.params.id,
        empresa_id: req.user.empresa_id
      })
      .update(updates)
      .returning('*');

    if (!updatedCliente) {
      return next(createError('Cliente não encontrado', 404));
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`empresa_${req.user.empresa_id}`).emit('client_updated', updatedCliente);

    res.json({
      success: true,
      message: 'Cliente atualizado com sucesso',
      data: updatedCliente
    });

  } catch (error) {
    next(error);
  }
});

export default router;