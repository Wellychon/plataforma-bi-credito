#!/bin/bash

# Plataforma BI - Executar Aplicação
# Script para iniciar todos os serviços da aplicação

set -e

echo "🚀 Iniciando Plataforma BI..."
echo ""

# Verificar se o .env existe
if [ ! -f ".env" ]; then
    echo "❌ Arquivo .env não encontrado!"
    echo "   Execute primeiro: bash setup.sh"
    exit 1
fi

# Carregar variáveis do .env
source .env

echo "⚙️  Verificando dependências..."

# Verificar se as dependências estão instaladas
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências..."
    npm install
fi

echo "✅ Dependências ok"
echo ""

# Função para verificar se uma porta está em uso
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        return 0  # Porta em uso
    else
        return 1  # Porta livre
    fi
}

# Verificar portas principais
ports=(3000 3001 3002 3003 3004 3005 3100 5432 6379)
used_ports=()

for port in "${ports[@]}"; do
    if check_port $port; then
        used_ports+=($port)
    fi
done

if [ ${#used_ports[@]} -gt 0 ]; then
    echo "⚠️  Portas em uso detectadas: ${used_ports[*]}"
    echo "   Estas portas serão necessárias para a aplicação."
    echo ""
    read -p "Deseja continuar mesmo assim? (y/n): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "❌ Execução cancelada"
        exit 1
    fi
fi

echo "🐳 Escolha o modo de execução:"
echo ""
echo "1) Docker Compose (Recomendado)"
echo "2) Desenvolvimento local (Node.js)"
echo "3) Apenas banco de dados (Docker)"
echo ""
read -p "Digite sua escolha (1-3): " choice

case $choice in
    1)
        echo ""
        echo "🚀 Iniciando com Docker Compose..."
        
        # Verificar se Docker está rodando
        if ! docker info >/dev/null 2>&1; then
            echo "❌ Docker não está rodando!"
            echo "   Por favor, inicie o Docker Desktop e tente novamente."
            exit 1
        fi
        
        # Fazer build se necessário
        if [ ! "$(docker images -q plataforma-bi)" ]; then
            echo "🔨 Fazendo build das imagens..."
            docker-compose build
        fi
        
        # Subir todos os serviços
        docker-compose up -d
        
        echo ""
        echo "⏳ Aguardando serviços iniciarem..."
        sleep 10
        
        # Verificar status
        docker-compose ps
        
        echo ""
        echo "✅ Aplicação rodando!"
        echo ""
        echo "🌐 URLs disponíveis:"
        echo "   Frontend: http://localhost:3100"
        echo "   API Gateway: http://localhost:3000"
        echo "   Docs API: http://localhost:3001/api/docs"
        echo ""
        echo "📊 Execute as migrações:"
        echo "   npm run migrate"
        ;;
        
    2)
        echo ""
        echo "🚀 Iniciando em modo desenvolvimento..."
        
        # Verificar PostgreSQL
        if ! nc -z localhost 5432 2>/dev/null; then
            echo "⚠️  PostgreSQL não detectado na porta 5432"
            echo "   Você pode:"
            echo "   1. Instalar PostgreSQL localmente"
            echo "   2. Usar Docker: docker run -d -p 5432:5432 -e POSTGRES_DB=plataforma_bi -e POSTGRES_USER=bi_user -e POSTGRES_PASSWORD=bi_password postgres:15"
            echo ""
            read -p "Continuar mesmo assim? (y/n): " -n 1 -r
            echo
            if [[ ! $REPLY =~ ^[Yy]$ ]]; then
                exit 1
            fi
        fi
        
        # Executar migrações se necessário
        echo "🗄️  Executando migrações..."
        npm run migrate 2>/dev/null || echo "⚠️  Migrações falharam - verifique o banco de dados"
        
        echo ""
        echo "🚀 Iniciando todos os serviços..."
        
        # Usar o comando npm run dev (se existir no package.json)
        if npm run | grep -q "dev"; then
            npm run dev
        else
            echo "❌ Script 'dev' não encontrado no package.json"
            echo "   Execute manualmente:"
            echo "   cd packages/api-gateway && npm run dev &"
            echo "   cd packages/auth-service && npm run dev &"
            echo "   cd packages/frontend && npm start"
        fi
        ;;
        
    3)
        echo ""
        echo "🗄️  Iniciando apenas banco de dados..."
        
        # Subir apenas PostgreSQL e Redis
        docker-compose up -d postgres redis
        
        echo ""
        echo "✅ Bancos de dados rodando!"
        echo ""
        echo "🗄️  PostgreSQL: localhost:5432"
        echo "🔴 Redis: localhost:6379"
        echo ""
        echo "Para conectar ao PostgreSQL:"
        echo "   Host: localhost"
        echo "   Port: 5432"
        echo "   Database: plataforma_bi"
        echo "   User: bi_user"
        echo "   Password: bi_password"
        ;;
        
    *)
        echo "❌ Opção inválida"
        exit 1
        ;;
esac

echo ""
echo "🎉 Plataforma BI está rodando!"
echo ""
echo "📱 Para parar a aplicação:"
echo "   docker-compose down"
echo "   ou Ctrl+C (se rodando em desenvolvimento)"