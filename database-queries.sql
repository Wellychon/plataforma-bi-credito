-- Script de Acesso e Consultas para Base de Dados - Plataforma BI
-- Execute este arquivo com: psql -h localhost -U bi_user -d plataforma_bi -f database-queries.sql

-- ========================================
-- ESTATÍSTICAS GERAIS DA BASE
-- ========================================

\echo '📊 ========================================'
\echo '   ESTATÍSTICAS GERAIS DA BASE DE DADOS'
\echo '📊 ========================================'

SELECT 
    '🏢 Empresas' as categoria,
    COUNT(*) as total,
    '100%' as percentual
FROM empresas
UNION ALL
SELECT 
    '👥 Clientes' as categoria,
    COUNT(*) as total,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM clientes), 2) || '%' as percentual
FROM clientes
UNION ALL
SELECT 
    '💰 Transações' as categoria,
    COUNT(*) as total,
    TO_CHAR(SUM(valor::numeric), 'FM999,999,999.00') as percentual
FROM historico_financeiro
UNION ALL
SELECT 
    '⚠️ Inadimplências' as categoria,
    COUNT(*) as total,
    TO_CHAR(SUM(valor_divida), 'FM999,999,999.00') as percentual
FROM inadimplencia
UNION ALL
SELECT 
    '📞 Interações' as categoria,
    COUNT(*) as total,
    '---' as percentual
FROM interacoes_clientes
UNION ALL
SELECT 
    '🏦 Bureaus' as categoria,
    COUNT(*) as total,
    '---' as percentual
FROM dados_bureaus;

-- ========================================
-- TOP 10 CLIENTES POR VOLUME TRANSACIONAL
-- ========================================

\echo '\n📈 TOP 10 CLIENTES POR VOLUME TRANSACIONAL'
\echo '=============================================='

SELECT 
    c.nome as cliente,
    c.setor,
    COUNT(hf.id) as transacoes,
    TO_CHAR(SUM(hf.valor), 'FM999,999,999.00') as volume_total,
    TO_CHAR(AVG(hf.valor), 'FM999,999.00') as ticket_medio
FROM clientes c
LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
WHERE hf.tipo_transacao = 'receita'
GROUP BY c.id, c.nome, c.setor
ORDER BY SUM(hf.valor) DESC
LIMIT 10;

-- ========================================
-- CLIENTES COM MAIOR RISCO (INADIMPLÊNCIA)
-- ========================================

\echo '\n⚠️ TOP 10 CLIENTES COM MAIOR INADIMPLÊNCIA'
\echo '=============================================='

SELECT 
    c.nome as cliente,
    c.setor,
    c.telefone,
    COUNT(i.id) as casos_inadimplencia,
    TO_CHAR(SUM(i.valor_divida), 'FM999,999.00') as valor_total_divida,
    ROUND(AVG(i.dias_atraso), 0) as media_dias_atraso
FROM clientes c
INNER JOIN inadimplencia i ON c.id = i.cliente_id
WHERE i.status = 'pendente'
GROUP BY c.id, c.nome, c.setor, c.telefone
ORDER BY SUM(i.valor_divida) DESC
LIMIT 10;

-- ========================================
-- DISTRIBUIÇÃO POR SETORES
-- ========================================

\echo '\n🏭 DISTRIBUIÇÃO DE CLIENTES POR SETOR'
\echo '======================================'

SELECT 
    setor,
    COUNT(*) as quantidade_clientes,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM clientes), 2) as percentual,
    TO_CHAR(AVG((
        SELECT SUM(hf.valor) 
        FROM historico_financeiro hf 
        WHERE hf.cliente_id = c.id AND hf.tipo_transacao = 'receita'
    )), 'FM999,999.00') as volume_medio_setor
FROM clientes c
GROUP BY setor
ORDER BY COUNT(*) DESC;

-- ========================================
-- SCORES DOS BUREAUS - ANÁLISE
-- ========================================

\echo '\n🏦 ANÁLISE DE SCORES DOS BUREAUS'
\echo '================================='

SELECT 
    bureau,
    COUNT(*) as consultas_realizadas,
    ROUND(AVG(score), 0) as score_medio,
    MIN(score) as score_minimo,
    MAX(score) as score_maximo,
    COUNT(CASE WHEN status = 'positivo' THEN 1 END) as status_positivo,
    COUNT(CASE WHEN status = 'negativo' THEN 1 END) as status_negativo
FROM dados_bureaus
GROUP BY bureau
ORDER BY score_medio DESC;

-- ========================================
-- RELATÓRIO DE INTERAÇÕES POR MÊS
-- ========================================

\echo '\n📞 INTERAÇÕES POR MÊS (ÚLTIMOS 6 MESES)'
\echo '========================================'

SELECT 
    TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') as mes,
    COUNT(*) as total_interacoes,
    COUNT(DISTINCT cliente_id) as clientes_atendidos,
    tipo,
    COUNT(*) as quantidade
FROM interacoes_clientes
WHERE created_at >= NOW() - INTERVAL '6 months'
GROUP BY DATE_TRUNC('month', created_at), tipo
ORDER BY mes DESC, quantidade DESC;

-- ========================================
-- CONSULTAS ÚTEIS PARA ANÁLISE
-- ========================================

\echo '\n💡 CONSULTAS ÚTEIS PARA ANÁLISE PERSONALIZADA'
\echo '=============================================='

\echo 'Para acessar o banco diretamente:'
\echo 'psql -h localhost -U bi_user -d plataforma_bi'
\echo ''
\echo 'Consultas úteis:'
\echo ''
\echo '1. Ver todos os clientes de uma empresa:'
\echo 'SELECT * FROM clientes WHERE empresa_id = 1 LIMIT 10;'
\echo ''
\echo '2. Transações de um cliente específico:'
\echo 'SELECT * FROM historico_financeiro WHERE cliente_id = 1 ORDER BY data_transacao DESC;'
\echo ''
\echo '3. Clientes com score alto:'
\echo 'SELECT c.nome, sr.score_credito FROM clientes c JOIN scores_risco sr ON c.id = sr.cliente_id WHERE sr.score_credito > 700;'
\echo ''
\echo '4. Inadimplências em aberto:'
\echo 'SELECT c.nome, i.valor_divida, i.dias_atraso FROM clientes c JOIN inadimplencia i ON c.id = i.cliente_id WHERE i.status = ''pendente'';'

-- ========================================
-- VIEWS ÚTEIS PARA ANÁLISE
-- ========================================

-- Criar view consolidada de clientes
CREATE OR REPLACE VIEW vw_clientes_completos AS
SELECT 
    c.*,
    COUNT(DISTINCT hf.id) as total_transacoes,
    COALESCE(SUM(CASE WHEN hf.tipo_transacao = 'receita' THEN hf.valor END), 0) as receitas_total,
    COUNT(DISTINCT i.id) as inadimplencias_ativas,
    COALESCE(SUM(i.valor_divida), 0) as valor_inadimplencia,
    COUNT(DISTINCT inter.id) as total_interacoes,
    AVG(db.score) as score_medio_bureaus
FROM clientes c
LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
LEFT JOIN inadimplencia i ON c.id = i.cliente_id AND i.status = 'pendente'
LEFT JOIN interacoes_clientes inter ON c.id = inter.cliente_id
LEFT JOIN dados_bureaus db ON c.id = db.cliente_id
GROUP BY c.id;

-- Criar view de riscos consolidados
CREATE OR REPLACE VIEW vw_analise_risco AS
SELECT 
    c.id,
    c.nome,
    c.setor,
    c.tipo_pessoa,
    COALESCE(sr.score_credito, 0) as ultimo_score,
    sr.classificacao_risco,
    sr.limite_credito_sugerido,
    CASE 
        WHEN COUNT(i.id) = 0 THEN 'Sem Inadimplência'
        WHEN COUNT(i.id) <= 2 THEN 'Baixa Inadimplência' 
        WHEN COUNT(i.id) <= 5 THEN 'Média Inadimplência'
        ELSE 'Alta Inadimplência'
    END as nivel_inadimplencia,
    AVG(db.score) as score_medio_bureaus
FROM clientes c
LEFT JOIN scores_risco sr ON c.id = sr.cliente_id
LEFT JOIN inadimplencia i ON c.id = i.cliente_id AND i.status = 'pendente'
LEFT JOIN dados_bureaus db ON c.id = db.cliente_id
GROUP BY c.id, c.nome, c.setor, c.tipo_pessoa, sr.score_credito, sr.classificacao_risco, sr.limite_credito_sugerido;

\echo '\n✅ Views criadas:'
\echo '- vw_clientes_completos: Dados consolidados de clientes'
\echo '- vw_analise_risco: Análise de risco consolidada'