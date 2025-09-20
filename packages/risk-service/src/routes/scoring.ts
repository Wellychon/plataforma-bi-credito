import { Router } from 'express';
import { body, validationResult, param } from 'express-validator';
import { getDatabase } from '../config/database';
import { createError } from '../middleware/errorHandler';
import { ScoreCalculator } from '@plataforma-bi/shared';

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
 * /api/scoring/calculate/{cliente_id}:
 *   post:
 *     summary: Calculate credit score for client
 *     tags: [Scoring]
 */
router.post('/calculate/:cliente_id', [
  param('cliente_id').isUUID(),
  body('force_recalculate').optional().isBoolean()
], async (req: any, res: any, next: any) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError('Invalid input data', 400));
    }

    const { cliente_id } = req.params;
    const { force_recalculate = false } = req.body;

    // Get client data
    const cliente = await db('clientes')
      .where({ 
        id: cliente_id, 
        empresa_id: req.user.empresa_id 
      })
      .first();

    if (!cliente) {
      return next(createError('Cliente não encontrado', 404));
    }

    // Check if we already have a recent score (less than 7 days old)
    const recentScore = await db('scores_risco')
      .where({ cliente_id, ativo: true })
      .where('created_at', '>', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .first();

    if (recentScore && !force_recalculate) {
      return res.json({
        success: true,
        message: 'Score recente encontrado',
        data: recentScore
      });
    }

    // Get bureau data (mock for now)
    const bureauData = await getBureauData(cliente.cpf_cnpj);
    
    // Get payment history
    const paymentHistory = await getPaymentHistory(cliente_id);
    
    // Calculate credit score
    const scoreData = {
      historicoPagamento: calculatePaymentScore(paymentHistory),
      utilizacaoCredito: bureauData.credit_utilization || 30,
      tempoHistorico: bureauData.credit_history_years || 2,
      tiposCredito: bureauData.credit_types_count || 3,
      consultasRecentes: bureauData.recent_inquiries || 2,
      faturamentoAnual: cliente.faturamento_anual || 0,
      setor: cliente.setor
    };

    const creditScore = ScoreCalculator.calculateCreditScore(scoreData);
    const riskClassification = ScoreCalculator.getClassificacaoRisco(creditScore);
    const suggestedRate = ScoreCalculator.calculateTaxaJuros(creditScore, cliente.setor);
    const creditLimit = ScoreCalculator.calculateLimiteCredito(creditScore, cliente.faturamento_anual);

    // Deactivate old scores
    await db('scores_risco')
      .where({ cliente_id })
      .update({ ativo: false });

    // Save new score
    const [newScore] = await db('scores_risco')
      .insert({
        cliente_id,
        score_credito: creditScore,
        classificacao_risco: riskClassification,
        limite_credito_sugerido: creditLimit,
        taxa_juros_sugerida: suggestedRate,
        fatores_risco: scoreData,
        dados_bureau: bureauData,
        ativo: true
      })
      .returning('*');

    res.json({
      success: true,
      message: 'Score calculado com sucesso',
      data: newScore
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/scoring/history/{cliente_id}:
 *   get:
 *     summary: Get score history for client
 *     tags: [Scoring]
 */
router.get('/history/:cliente_id', [
  param('cliente_id').isUUID()
], async (req: any, res: any, next: any) => {
  try {
    const { cliente_id } = req.params;

    const scores = await db('scores_risco')
      .where({ cliente_id })
      .orderBy('created_at', 'desc')
      .limit(10);

    res.json({
      success: true,
      data: scores
    });

  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/scoring/bulk-calculate:
 *   post:
 *     summary: Calculate scores for multiple clients
 *     tags: [Scoring]
 */
router.post('/bulk-calculate', async (req: any, res: any, next: any) => {
  try {
    // Get all active clients without recent scores
    const clientsToAnalyze = await db('clientes')
      .leftJoin('scores_risco', function() {
        this.on('clientes.id', '=', 'scores_risco.cliente_id')
          .andOn('scores_risco.ativo', '=', db.raw('true'))
          .andOn('scores_risco.created_at', '>', db.raw('NOW() - INTERVAL \'30 days\''));
      })
      .where('clientes.empresa_id', req.user.empresa_id)
      .where('clientes.status', 'ativo')
      .whereNull('scores_risco.id')
      .select('clientes.*');

    const results = [];

    for (const cliente of clientsToAnalyze) {
      try {
        // Similar calculation logic as individual scoring
        const bureauData = await getBureauData(cliente.cpf_cnpj);
        const paymentHistory = await getPaymentHistory(cliente.id);
        
        const scoreData = {
          historicoPagamento: calculatePaymentScore(paymentHistory),
          utilizacaoCredito: bureauData.credit_utilization || 30,
          tempoHistorico: bureauData.credit_history_years || 2,
          tiposCredito: bureauData.credit_types_count || 3,
          consultasRecentes: bureauData.recent_inquiries || 2,
          faturamentoAnual: cliente.faturamento_anual || 0,
          setor: cliente.setor
        };

        const creditScore = ScoreCalculator.calculateCreditScore(scoreData);
        const riskClassification = ScoreCalculator.getClassificacaoRisco(creditScore);

        const [newScore] = await db('scores_risco')
          .insert({
            cliente_id: cliente.id,
            score_credito: creditScore,
            classificacao_risco: riskClassification,
            fatores_risco: scoreData,
            dados_bureau: bureauData,
            ativo: true
          })
          .returning('*');

        results.push(newScore);
      } catch (clientError) {
        console.error(`Error calculating score for client ${cliente.id}:`, clientError);
      }
    }

    res.json({
      success: true,
      message: `Processados ${results.length} clientes`,
      data: results
    });

  } catch (error) {
    next(error);
  }
});

// Helper functions
async function getBureauData(cpf_cnpj: string) {
  // Mock bureau data - in production, integrate with Serasa/SPC APIs
  return {
    cpf_cnpj,
    score_bureau: Math.floor(Math.random() * 400) + 300, // 300-700
    credit_utilization: Math.floor(Math.random() * 80) + 10, // 10-90%
    credit_history_years: Math.floor(Math.random() * 15) + 1, // 1-15 years
    credit_types_count: Math.floor(Math.random() * 5) + 1, // 1-5 types
    recent_inquiries: Math.floor(Math.random() * 10), // 0-9 inquiries
    negative_records: Math.floor(Math.random() * 3), // 0-2 records
    last_updated: new Date()
  };
}

async function getPaymentHistory(cliente_id: string) {
  return await db('historico_inadimplencia')
    .where({ cliente_id })
    .orderBy('data_vencimento', 'desc')
    .limit(24); // Last 24 payments
}

function calculatePaymentScore(paymentHistory: any[]): number {
  if (paymentHistory.length === 0) return 50; // Neutral score for no history

  const totalPayments = paymentHistory.length;
  const onTimePayments = paymentHistory.filter(p => p.dias_atraso === 0).length;
  const latePayments = paymentHistory.filter(p => p.dias_atraso > 0 && p.dias_atraso <= 30).length;
  const severelyLatePayments = paymentHistory.filter(p => p.dias_atraso > 30).length;

  // Calculate weighted score
  let score = 100;
  score -= (latePayments / totalPayments) * 20; // -20 points for late payments
  score -= (severelyLatePayments / totalPayments) * 40; // -40 points for severely late

  return Math.max(0, Math.min(100, score));
}

export default router;