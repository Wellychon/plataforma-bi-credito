-- Extensões das tabelas existentes e novas tabelas para funcionalidades avançadas

-- Tabela de histórico financeiro dos clientes
CREATE TABLE IF NOT EXISTS historico_financeiro (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    data_movimento DATE NOT NULL,
    tipo_movimento VARCHAR(50) NOT NULL, -- 'receita', 'despesa', 'investimento', 'pagamento', 'recebimento'
    valor DECIMAL(15,2) NOT NULL,
    descricao TEXT,
    categoria VARCHAR(100),
    documento VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de inadimplência
CREATE TABLE IF NOT EXISTS inadimplencia (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    valor_original DECIMAL(15,2) NOT NULL,
    valor_em_aberto DECIMAL(15,2) NOT NULL,
    data_vencimento DATE NOT NULL,
    dias_atraso INTEGER GENERATED ALWAYS AS (CURRENT_DATE - data_vencimento) STORED,
    tipo_divida VARCHAR(50) NOT NULL, -- 'emprestimo', 'financiamento', 'cartao', 'cheque_especial'
    status VARCHAR(30) DEFAULT 'em_aberto', -- 'em_aberto', 'negociado', 'pago', 'cancelado'
    observacoes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de interações/acompanhamento
CREATE TABLE IF NOT EXISTS interacoes_clientes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    tipo_interacao VARCHAR(50) NOT NULL, -- 'chamada', 'email', 'reuniao', 'visita', 'proposta', 'negociacao'
    assunto VARCHAR(255) NOT NULL,
    descricao TEXT NOT NULL,
    data_interacao TIMESTAMP WITH TIME ZONE NOT NULL,
    proxima_acao VARCHAR(255),
    data_proxima_acao DATE,
    status VARCHAR(30) DEFAULT 'concluido', -- 'agendado', 'concluido', 'cancelado'
    anexos JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de dados dos bureaus de crédito (Serasa/SPC/etc)
CREATE TABLE IF NOT EXISTS dados_bureaus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
    cpf_cnpj VARCHAR(20) NOT NULL,
    score_serasa INTEGER,
    score_spc INTEGER,
    score_sbi INTEGER,
    data_consulta TIMESTAMP WITH TIME ZONE NOT NULL,
    possui_restricoes BOOLEAN DEFAULT FALSE,
    valor_restricoes DECIMAL(15,2) DEFAULT 0,
    quantidade_consultas_3meses INTEGER DEFAULT 0,
    quantidade_consultas_6meses INTEGER DEFAULT 0,
    relacionamento_bancario JSONB DEFAULT '{}', -- informações dos bancos
    protestos JSONB DEFAULT '[]',
    acoes_judiciais JSONB DEFAULT '[]',
    participacao_falencias JSONB DEFAULT '[]',
    cheques_devolvidos JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de análises de risco estendida
ALTER TABLE scores_risco ADD COLUMN IF NOT EXISTS score_detalhado JSONB DEFAULT '{}';
ALTER TABLE scores_risco ADD COLUMN IF NOT EXISTS fatores_risco JSONB DEFAULT '[]';
ALTER TABLE scores_risco ADD COLUMN IF NOT EXISTS recomendacoes TEXT;
ALTER TABLE scores_risco ADD COLUMN IF NOT EXISTS probabilidade_inadimplencia DECIMAL(5,2);
ALTER TABLE scores_risco ADD COLUMN IF NOT EXISTS valor_risco_maximo DECIMAL(15,2);

-- Tabela de relatórios gerados
CREATE TABLE IF NOT EXISTS relatorios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuarios(id),
    tipo_relatorio VARCHAR(50) NOT NULL, -- 'geral', 'cliente', 'risco', 'inadimplencia', 'financeiro'
    nome VARCHAR(255) NOT NULL,
    parametros JSONB NOT NULL DEFAULT '{}',
    arquivo_path VARCHAR(500),
    formato VARCHAR(10) NOT NULL, -- 'pdf', 'excel', 'csv'
    status VARCHAR(30) DEFAULT 'processando', -- 'processando', 'concluido', 'erro'
    data_inicio TIMESTAMP WITH TIME ZONE,
    data_fim TIMESTAMP WITH TIME ZONE,
    total_registros INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de configurações de risco
CREATE TABLE IF NOT EXISTS configuracoes_risco (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
    nome_configuracao VARCHAR(100) NOT NULL,
    pesos JSONB NOT NULL DEFAULT '{}', -- pesos dos fatores de risco
    thresholds JSONB NOT NULL DEFAULT '{}', -- limites para classificações
    regras_negocio JSONB NOT NULL DEFAULT '{}',
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_historico_financeiro_cliente_data ON historico_financeiro(cliente_id, data_movimento);
CREATE INDEX IF NOT EXISTS idx_inadimplencia_cliente ON inadimplencia(cliente_id);
CREATE INDEX IF NOT EXISTS idx_interacoes_cliente_data ON interacoes_clientes(cliente_id, data_interacao);
CREATE INDEX IF NOT EXISTS idx_dados_bureaus_cliente ON dados_bureaus(cliente_id);
CREATE INDEX IF NOT EXISTS idx_dados_bureaus_cpf_cnpj ON dados_bureaus(cpf_cnpj);

-- Triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_inadimplencia_updated_at BEFORE UPDATE ON inadimplencia
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dados_bureaus_updated_at BEFORE UPDATE ON dados_bureaus
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_configuracoes_risco_updated_at BEFORE UPDATE ON configuracoes_risco
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();