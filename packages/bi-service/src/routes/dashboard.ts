import { Router } from 'express';
import { query, validationResult } from 'express-validator';
import { getDatabase } from '../config/database';
import { createError } from '../middleware/errorHandler';
import moment from 'moment';

const router = Router();
const db = getDatabase();

// Mock authentication middleware
const authenticate = (req: any, res: any, next: any) => {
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
 * /api/dashboard/overview:
 *   get:
 *     summary: Get dashboard overview metrics
 *     tags: [Dashboard]
 */
router.get('/overview', async (req: any, res: any, next: any) => {
  try {
    const empresaId = req.user.empresa_id;
    
    // Get key metrics
    const [
      totalClientes,
      clientesAtivos,
      clientesRiscoAlto,
      inadimplenciaTotal,
      scoreMedio,
      tarefasPendentes
    ] = await Promise.all([
      // Total clients
      db('clientes')
        .where('empresa_id', empresaId)
        .count('* as count')
        .first(),

      // Active clients
      db('clientes')
        .where({ empresa_id: empresaId, status: 'ativo' })
        .count('* as count')
        .first(),

      // High risk clients
      db('clientes')
        .join('scores_risco', 'clientes.id', 'scores_risco.cliente_id')
        .where({ 'clientes.empresa_id': empresaId, 'scores_risco.ativo': true })
        .where('scores_risco.classificacao_risco', 'alto')
        .count('* as count')
        .first(),

      // Total overdue amount
      db('historico_inadimplencia')
        .join('clientes', 'historico_inadimplencia.cliente_id', 'clientes.id')
        .where('clientes.empresa_id', empresaId)
        .where('historico_inadimplencia.status', 'inadimplente')
        .sum('valor_devido as total')
        .first(),

      // Average credit score
      db('scores_risco')
        .join('clientes', 'scores_risco.cliente_id', 'clientes.id')
        .where({ 'clientes.empresa_id': empresaId, 'scores_risco.ativo': true })
        .avg('scores_risco.score_credito as avg_score')
        .first(),

      // Pending tasks
      db('tarefas')
        .join('clientes', 'tarefas.cliente_id', 'clientes.id')
        .where('clientes.empresa_id', empresaId)
        .whereIn('tarefas.status', ['pendente', 'em_andamento'])
        .count('* as count')
        .first()
    ]);

    // Calculate trends (30 days comparison)
    const thirtyDaysAgo = moment().subtract(30, 'days').toDate();
    
    const [
      novosClientes30d,
      inadimplencia30d
    ] = await Promise.all([
      db('clientes')
        .where('empresa_id', empresaId)
        .where('created_at', '>=', thirtyDaysAgo)
        .count('* as count')
        .first(),

      db('historico_inadimplencia')
        .join('clientes', 'historico_inadimplencia.cliente_id', 'clientes.id')
        .where('clientes.empresa_id', empresaId)
        .where('historico_inadimplencia.data_vencimento', '>=', thirtyDaysAgo)
        .where('historico_inadimplencia.status', 'inadimplente')
        .count('* as count')
        .first()
    ]);

    res.json({
      success: true,
      data: {
        totals: {
          clientes: Number(totalClientes?.count || 0),
          clientes_ativos: Number(clientesAtivos?.count || 0),
          clientes_risco_alto: Number(clientesRiscoAlto?.count || 0),
          inadimplencia_total: Number(inadimplenciaTotal?.total || 0),
          score_medio: Math.round(Number(scoreMedio?.avg_score || 0)),
          tarefas_pendentes: Number(tarefasPendentes?.count || 0)
        },
        trends: {
          novos_clientes_30d: Number(novosClientes30d?.count || 0),
          inadimplencia_30d: Number(inadimplencia30d?.count || 0)
        }
      }
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/dashboard/recent-activities:
 *   get:
 *     summary: Get recent activities feed
 *     tags: [Dashboard]
 */
router.get('/recent-activities', [
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req: any, res: any, next: any) => {
  try {
    const { limit = 20 } = req.query;
    const empresaId = req.user.empresa_id;

    // Get recent interactions, tasks, and score changes
    const activities = await db.raw(`
      (
        SELECT 
          'interacao' as type,
          i.id,
          i.created_at,
          c.nome as cliente_nome,
          u.nome as usuario_nome,
          i.tipo as subtipo,
          i.conteudo as descricao
        FROM interacoes i
        JOIN clientes c ON i.cliente_id = c.id
        LEFT JOIN usuarios u ON i.usuario_id = u.id
        WHERE c.empresa_id = ?
      )
      UNION ALL
      (
        SELECT 
          'tarefa' as type,
          t.id,
          t.created_at,
          c.nome as cliente_nome,
          u.nome as usuario_nome,
          t.status as subtipo,
          t.titulo as descricao
        FROM tarefas t
        JOIN clientes c ON t.cliente_id = c.id
        LEFT JOIN usuarios u ON t.atribuido_para_id = u.id
        WHERE c.empresa_id = ?
      )
      UNION ALL
      (
        SELECT 
          'score' as type,
          s.id,
          s.created_at,
          c.nome as cliente_nome,
          null as usuario_nome,
          s.classificacao_risco as subtipo,
          CONCAT('Score atualizado: ', s.score_credito) as descricao
        FROM scores_risco s
        JOIN clientes c ON s.cliente_id = c.id
        WHERE c.empresa_id = ? AND s.ativo = true
      )
      ORDER BY created_at DESC
      LIMIT ?
    `, [empresaId, empresaId, empresaId, limit]);

    res.json({
      success: true,
      data: activities.rows
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/dashboard/risk-distribution:
 *   get:
 *     summary: Get risk classification distribution
 *     tags: [Dashboard]
 */
router.get('/risk-distribution', async (req: any, res: any, next: any) => {
  try {
    const empresaId = req.user.empresa_id;

    const riskDistribution = await db('scores_risco')
      .join('clientes', 'scores_risco.cliente_id', 'clientes.id')
      .where({ 'clientes.empresa_id': empresaId, 'scores_risco.ativo': true })
      .select('scores_risco.classificacao_risco')
      .count('* as count')
      .groupBy('scores_risco.classificacao_risco');

    const distribution = {
      baixo: 0,
      medio: 0,
      alto: 0
    };

    riskDistribution.forEach(item => {
      distribution[item.classificacao_risco as keyof typeof distribution] = Number(item.count);
    });

    res.json({
      success: true,
      data: distribution
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/dashboard/sector-performance:
 *   get:
 *     summary: Get performance metrics by sector
 *     tags: [Dashboard]
 */
router.get('/sector-performance', async (req: any, res: any, next: any) => {
  try {
    const empresaId = req.user.empresa_id;

    const sectorData = await db('clientes')
      .leftJoin('scores_risco', function() {
        this.on('clientes.id', '=', 'scores_risco.cliente_id')
          .andOn('scores_risco.ativo', '=', db.raw('true'));
      })
      .leftJoin('historico_inadimplencia', 'clientes.id', 'historico_inadimplencia.cliente_id')
      .where('clientes.empresa_id', empresaId)
      .select('clientes.setor')
      .count('clientes.id as total_clientes')
      .avg('scores_risco.score_credito as avg_score')
      .sum('historico_inadimplencia.valor_devido as total_inadimplencia')
      .groupBy('clientes.setor')
      .havingRaw('COUNT(clientes.id) > 0');

    res.json({
      success: true,
      data: sectorData.map(item => ({
        setor: item.setor || 'Não informado',
        total_clientes: Number(item.total_clientes),
        score_medio: Math.round(Number(item.avg_score || 0)),
        inadimplencia_total: Number(item.total_inadimplencia || 0)
      }))
    });

  } catch (error) {
    next(error);
  }
});

export default router;