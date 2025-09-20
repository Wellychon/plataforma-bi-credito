-- Script de Acesso Direto ao PostgreSQL
-- Plataforma BI - Base de Dados

-- ==========================================
-- CONEXÃO DIRETA VIA PSQL
-- ==========================================

-- Para conectar via terminal:
-- psql -h localhost -p 5432 -U bi_user -d plataforma_bi

-- ==========================================
-- CONSULTAS ÚTEIS PARA EXPLORAR OS DADOS
-- ==========================================

-- 1. VISÃO GERAL DAS TABELAS E REGISTROS
SELECT 
    schemaname,
    tablename,
    attname,
    n_distinct,
    correlation
FROM pg_stats 
WHERE schemaname = 'public' 
ORDER BY tablename, attname;

-- 2. CONTAGEM DE REGISTROS POR TABELA
SELECT 
    'usuarios' as tabela, COUNT(*) as registros FROM usuarios
UNION ALL
SELECT 'empresas', COUNT(*) FROM empresas  
UNION ALL
SELECT 'clientes', COUNT(*) FROM clientes
UNION ALL
SELECT 'scores_risco', COUNT(*) FROM scores_risco
UNION ALL
SELECT 'historico_financeiro', COUNT(*) FROM historico_financeiro
UNION ALL
SELECT 'inadimplencia', COUNT(*) FROM inadimplencia
UNION ALL
SELECT 'interacoes_clientes', COUNT(*) FROM interacoes_clientes
UNION ALL
SELECT 'dados_bureaus', COUNT(*) FROM dados_bureaus
ORDER BY registros DESC;

-- 3. TOP 10 CLIENTES POR VOLUME TRANSACIONAL
SELECT 
    c.nome,
    c.email,
    c.setor,
    COUNT(hf.id) as total_transacoes,
    SUM(hf.valor) as volume_total,
    AVG(hf.valor) as ticket_medio,
    MAX(hf.data_transacao) as ultima_transacao
FROM clientes c
LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
GROUP BY c.id, c.nome, c.email, c.setor
ORDER BY volume_total DESC NULLS LAST
LIMIT 10;

-- 4. DISTRIBUIÇÃO DE RISCO
SELECT 
    classificacao_risco,
    COUNT(*) as quantidade,
    ROUND(AVG(score_credito)) as score_medio,
    SUM(limite_credito_sugerido) as limite_total,
    AVG(taxa_juros_sugerida) as taxa_media
FROM scores_risco 
GROUP BY classificacao_risco
ORDER BY 
    CASE classificacao_risco 
        WHEN 'baixo' THEN 1
        WHEN 'medio' THEN 2  
        WHEN 'alto' THEN 3
    END;

-- 5. CLIENTES COM MAIOR INADIMPLÊNCIA
SELECT 
    c.nome,
    c.email,
    COUNT(i.id) as casos_inadimplencia,
    SUM(i.valor_divida) as valor_total_divida,
    AVG(i.dias_atraso) as media_atraso,
    MAX(i.data_vencimento) as ultimo_vencimento
FROM clientes c
JOIN inadimplencia i ON c.id = i.cliente_id
WHERE i.status = 'pendente'
GROUP BY c.id, c.nome, c.email
ORDER BY valor_total_divida DESC
LIMIT 15;

-- 6. ANÁLISE DE INTERAÇÕES POR MÊS
SELECT 
    DATE_TRUNC('month', created_at) as mes,
    tipo,
    canal,
    COUNT(*) as quantidade,
    AVG(duracao) as duracao_media
FROM interacoes_clientes
WHERE created_at >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY DATE_TRUNC('month', created_at), tipo, canal
ORDER BY mes DESC, quantidade DESC;

-- 7. SCORES DOS BUREAUS POR CLIENTE
SELECT 
    c.nome,
    c.cpf_cnpj,
    db.bureau,
    db.score,
    db.status,
    db.restricoes,
    db.data_consulta
FROM clientes c
JOIN dados_bureaus db ON c.id = db.cliente_id
ORDER BY c.nome, db.bureau;

-- 8. PERFORMANCE FINANCEIRA POR SETOR
SELECT 
    c.setor,
    COUNT(DISTINCT c.id) as total_clientes,
    COUNT(hf.id) as total_transacoes,
    SUM(CASE WHEN hf.valor > 0 THEN hf.valor ELSE 0 END) as receitas,
    SUM(CASE WHEN hf.valor < 0 THEN ABS(hf.valor) ELSE 0 END) as despesas,
    SUM(hf.valor) as saldo_liquido,
    AVG(hf.valor) as ticket_medio
FROM clientes c
LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
GROUP BY c.setor
ORDER BY saldo_liquido DESC;

-- 9. TIMELINE DE ATIVIDADES RECENTES
SELECT 
    'cliente_criado' as evento,
    nome as descricao,
    created_at as data_evento
FROM clientes
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'

UNION ALL

SELECT 
    'score_calculado' as evento,
    CONCAT('Score: ', score_credito, ' (', classificacao_risco, ')') as descricao,
    created_at as data_evento
FROM scores_risco
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'

UNION ALL

SELECT 
    'interacao' as evento,
    CONCAT(tipo, ' - ', LEFT(descricao, 50)) as descricao,
    created_at as data_evento
FROM interacoes_clientes
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'

ORDER BY data_evento DESC
LIMIT 50;

-- 10. RELATÓRIO EXECUTIVO COMPLETO
WITH cliente_stats AS (
    SELECT 
        c.id,
        c.nome,
        c.email,
        c.setor,
        c.status,
        -- Volume financeiro
        COALESCE(SUM(hf.valor), 0) as volume_transacional,
        COUNT(hf.id) as total_transacoes,
        -- Score de risco
        (SELECT score_credito FROM scores_risco sr WHERE sr.cliente_id = c.id ORDER BY created_at DESC LIMIT 1) as ultimo_score,
        (SELECT classificacao_risco FROM scores_risco sr WHERE sr.cliente_id = c.id ORDER BY created_at DESC LIMIT 1) as classificacao,
        -- Inadimplência
        COALESCE((SELECT SUM(valor_divida) FROM inadimplencia i WHERE i.cliente_id = c.id AND status = 'pendente'), 0) as valor_inadimplencia,
        -- Interações
        (SELECT COUNT(*) FROM interacoes_clientes ic WHERE ic.cliente_id = c.id AND created_at >= CURRENT_DATE - INTERVAL '90 days') as interacoes_recentes
    FROM clientes c
    LEFT JOIN historico_financeiro hf ON c.id = hf.cliente_id
    GROUP BY c.id, c.nome, c.email, c.setor, c.status
)
SELECT 
    nome,
    email,
    setor,
    status,
    CASE 
        WHEN volume_transacional > 50000 THEN '🟢 Alto Valor'
        WHEN volume_transacional > 10000 THEN '🟡 Médio Valor'
        ELSE '🔴 Baixo Valor'
    END as categoria_volume,
    volume_transacional,
    total_transacoes,
    ultimo_score,
    classificacao,
    valor_inadimplencia,
    interacoes_recentes,
    -- Score final combinado
    CASE
        WHEN classificacao = 'baixo' AND valor_inadimplencia = 0 THEN '🟢 Excelente'
        WHEN classificacao = 'baixo' AND valor_inadimplencia < 5000 THEN '🟡 Bom'
        WHEN classificacao = 'medio' THEN '🟠 Atenção'
        ELSE '🔴 Alto Risco'
    END as status_geral
FROM cliente_stats
ORDER BY volume_transacional DESC;

-- ==========================================
-- COMANDOS DE MANUTENÇÃO E ANÁLISE
-- ==========================================

-- Tamanho das tabelas
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Índices existentes
SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- Atividade recente no banco
SELECT 
    query,
    state,
    query_start,
    state_change
FROM pg_stat_activity 
WHERE datname = 'plataforma_bi'
  AND state = 'active'
ORDER BY query_start DESC;

-- Estatísticas de performance
SELECT 
    schemaname,
    tablename,
    seq_scan,
    seq_tup_read,
    idx_scan,
    idx_tup_fetch,
    n_tup_ins,
    n_tup_upd,
    n_tup_del
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY tablename;