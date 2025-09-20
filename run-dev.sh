#!/bin/bash

# Script simplificado para rodar a aplicação
# Ignora erros de TypeScript para desenvolvimento rápido

export PATH="/opt/homebrew/bin:$PATH"
cd "/Users/wellyfelix/Desktop/Projeto | Teste Inicial/imagens"

echo "🚀 Iniciando Plataforma BI em modo desenvolvimento..."
echo ""

# Verificar se bancos estão rodando
if ! docker ps | grep -q bi_postgres; then
    echo "📊 Iniciando bancos de dados..."
    docker-compose up -d postgres redis
    sleep 5
fi

echo "✅ Bancos de dados rodando"
echo ""

# Definir função para iniciar serviços
start_service() {
    local service=$1
    local port=$2
    echo "🔧 Iniciando $service na porta $port..."
    
    cd "packages/$service"
    
    # Usar ts-node diretamente com configurações mais permissivas
    TS_NODE_TRANSPILE_ONLY=true TS_NODE_IGNORE_DIAGNOSTICS=true npx nodemon --exec "npx ts-node --transpile-only --ignore-diagnostics" src/index.ts &
    
    cd ../..
    sleep 2
}

# Iniciar serviços sequencialmente
start_service "auth-service" "3001"
start_service "crm-service" "3002"  
start_service "risk-service" "3003"
start_service "bi-service" "3004"
start_service "api-gateway" "3000"

echo ""
echo "⏳ Aguardando serviços inicializarem..."
sleep 10

echo ""
echo "🎉 Plataforma BI rodando!"
echo ""
echo "🌐 URLs disponíveis:"
echo "   API Gateway: http://localhost:3000"
echo "   Auth Service: http://localhost:3001"
echo "   CRM Service: http://localhost:3002" 
echo "   Risk Service: http://localhost:3003"
echo "   BI Service: http://localhost:3004"
echo ""
echo "📊 Para acessar:"
echo "   curl http://localhost:3000/health"
echo "   curl http://localhost:3001/api/health"
echo ""
echo "⚠️  Para parar todos os serviços:"
echo "   pkill -f 'ts-node'"
echo ""

# Manter o script rodando
echo "✨ Pressione Ctrl+C para parar todos os serviços"
wait