/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema
    // Tabela de Empresas (Multi-tenant)
    .createTable('empresas', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.string('nome').notNullable();
      table.string('cnpj').unique();
      table.string('email').notNullable();
      table.string('telefone');
      table.string('endereco');
      table.string('dominio_customizado');
      table.jsonb('configuracoes_white_label').defaultTo('{}');
      table.boolean('ativo').defaultTo(true);
      table.timestamps(true, true);
    })
    
    // Tabela de Usuários
    .createTable('usuarios', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('empresa_id').references('id').inTable('empresas').onDelete('CASCADE');
      table.string('nome').notNullable();
      table.string('email').unique().notNullable();
      table.string('password_hash');
      table.string('telefone');
      table.enum('perfil', ['admin', 'analista', 'operador', 'cliente']).notNullable();
      table.jsonb('permissoes').defaultTo('{}');
      table.string('avatar_url');
      table.timestamp('ultimo_login');
      table.boolean('ativo').defaultTo(true);
      table.timestamps(true, true);
    })

    // Tabela de Clientes
    .createTable('clientes', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('empresa_id').references('id').inTable('empresas').onDelete('CASCADE');
      table.uuid('analista_responsavel_id').references('id').inTable('usuarios');
      table.string('nome').notNullable();
      table.string('email');
      table.string('telefone');
      table.string('cpf_cnpj').notNullable();
      table.string('tipo_pessoa').notNullable(); // 'fisica' ou 'juridica'
      table.string('setor');
      table.string('segmento');
      table.decimal('faturamento_anual', 15, 2);
      table.jsonb('endereco').defaultTo('{}');
      table.jsonb('dados_complementares').defaultTo('{}');
      table.enum('status', ['ativo', 'inativo', 'pendente', 'bloqueado']).defaultTo('pendente');
      table.timestamps(true, true);
    })

    // Tabela de Scores de Risco
    .createTable('scores_risco', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('cliente_id').references('id').inTable('clientes').onDelete('CASCADE');
      table.integer('score_credito').notNullable();
      table.enum('classificacao_risco', ['baixo', 'medio', 'alto']).notNullable();
      table.decimal('limite_credito_sugerido', 15, 2);
      table.decimal('taxa_juros_sugerida', 5, 4);
      table.jsonb('fatores_risco').defaultTo('{}');
      table.jsonb('dados_bureau').defaultTo('{}');
      table.timestamp('data_calculo').defaultTo(knex.fn.now());
      table.boolean('ativo').defaultTo(true);
      table.timestamps(true, true);
    })

    // Tabela de Tarefas
    .createTable('tarefas', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('cliente_id').references('id').inTable('clientes').onDelete('CASCADE');
      table.uuid('criado_por_id').references('id').inTable('usuarios');
      table.uuid('atribuido_para_id').references('id').inTable('usuarios');
      table.string('titulo').notNullable();
      table.text('descricao');
      table.enum('tipo', ['coleta_documentos', 'analise_credito', 'validacao', 'follow_up', 'customizada']).notNullable();
      table.enum('prioridade', ['baixa', 'media', 'alta', 'urgente']).defaultTo('media');
      table.enum('status', ['pendente', 'em_andamento', 'concluida', 'cancelada']).defaultTo('pendente');
      table.timestamp('data_vencimento');
      table.timestamp('data_conclusao');
      table.jsonb('metadados').defaultTo('{}');
      table.timestamps(true, true);
    })

    // Tabela de Interações (Chat, Ligações, Anotações)
    .createTable('interacoes', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('cliente_id').references('id').inTable('clientes').onDelete('CASCADE');
      table.uuid('usuario_id').references('id').inTable('usuarios');
      table.enum('tipo', ['mensagem', 'ligacao', 'email', 'anotacao']).notNullable();
      table.enum('direcao', ['entrada', 'saida']).notNullable();
      table.text('conteudo').notNullable();
      table.jsonb('anexos').defaultTo('[]');
      table.jsonb('metadados').defaultTo('{}');
      table.boolean('lida').defaultTo(false);
      table.timestamps(true, true);
    })

    // Tabela de Histórico de Inadimplência
    .createTable('historico_inadimplencia', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('cliente_id').references('id').inTable('clientes').onDelete('CASCADE');
      table.decimal('valor_devido', 15, 2).notNullable();
      table.decimal('valor_pago', 15, 2).defaultTo(0);
      table.timestamp('data_vencimento').notNullable();
      table.timestamp('data_pagamento');
      table.integer('dias_atraso').defaultTo(0);
      table.enum('status', ['em_dia', 'atrasado', 'inadimplente', 'quitado']).defaultTo('em_dia');
      table.text('observacoes');
      table.timestamps(true, true);
    })

    // Tabela de Alertas
    .createTable('alertas', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('empresa_id').references('id').inTable('empresas').onDelete('CASCADE');
      table.uuid('cliente_id').references('id').inTable('clientes').onDelete('CASCADE');
      table.string('titulo').notNullable();
      table.text('descricao').notNullable();
      table.enum('tipo', ['risco', 'inadimplencia', 'tarefa_vencida', 'oportunidade']).notNullable();
      table.enum('prioridade', ['baixa', 'media', 'alta', 'critica']).defaultTo('media');
      table.boolean('lido').defaultTo(false);
      table.timestamp('data_resolucao');
      table.timestamps(true, true);
    })

    // Tabela de Configurações White Label
    .createTable('configuracoes_whitelabel', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('empresa_id').references('id').inTable('empresas').onDelete('CASCADE');
      table.string('logo_url');
      table.string('favicon_url');
      table.string('cor_primaria').defaultTo('#007bff');
      table.string('cor_secundaria').defaultTo('#6c757d');
      table.jsonb('textos_customizados').defaultTo('{}');
      table.jsonb('modulos_ativos').defaultTo('{"crm": true, "risk": true, "bi": true}');
      table.timestamps(true, true);
    })

    // Índices para performance
    .then(() => {
      return Promise.all([
        knex.raw('CREATE INDEX IF NOT EXISTS idx_usuarios_empresa_id ON usuarios(empresa_id)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_clientes_empresa_id ON clientes(empresa_id)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_clientes_cpf_cnpj ON clientes(cpf_cnpj)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_scores_cliente_id ON scores_risco(cliente_id)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_tarefas_cliente_id ON tarefas(cliente_id)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_interacoes_cliente_id ON interacoes(cliente_id)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_historico_cliente_id ON historico_inadimplencia(cliente_id)'),
        knex.raw('CREATE INDEX IF NOT EXISTS idx_alertas_empresa_id ON alertas(empresa_id)')
      ]);
    });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('configuracoes_whitelabel')
    .dropTableIfExists('alertas')
    .dropTableIfExists('historico_inadimplencia')
    .dropTableIfExists('interacoes')
    .dropTableIfExists('tarefas')
    .dropTableIfExists('scores_risco')
    .dropTableIfExists('clientes')
    .dropTableIfExists('usuarios')
    .dropTableIfExists('empresas');
};