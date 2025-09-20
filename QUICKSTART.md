# 🚀 INÍCIO RÁPIDO - Plataforma BI

## ⚡ Para começar AGORA:

### 1️⃣ Configuração Automática
```bash
# Execute o script de setup (vai configurar tudo automaticamente)
bash setup.sh
```

### 2️⃣ Executar a Aplicação
```bash
# Execute a aplicação (vai mostrar opções de execução)
bash start.sh
```

### 3️⃣ Acessar
- **Frontend**: http://localhost:3100
- **API**: http://localhost:3000
- **Documentação**: http://localhost:3001/api/docs

---

## 📋 Ou faça manualmente:

### Opção A: Docker (Recomendado)
```bash
# 1. Criar .env
cp .env.example .env

# 2. Subir tudo com Docker
docker-compose up -d

# 3. Executar migrações
npm run migrate
```

### Opção B: Desenvolvimento Local
```bash
# 1. Instalar dependências
npm install

# 2. Configurar .env
cp .env.example .env

# 3. Subir banco de dados (Docker)
docker-compose up -d postgres redis

# 4. Executar migrações
npm run migrate

# 5. Executar todos os serviços
npm run dev
```

---

## 🎯 URLs da Aplicação

| Serviço | URL | Descrição |
|---------|-----|-----------|
| **Frontend** | http://localhost:3100 | Interface principal |
| **API Gateway** | http://localhost:3000 | API unificada |
| **Auth Service** | http://localhost:3001 | Autenticação |
| **CRM Service** | http://localhost:3002 | Gestão de clientes |
| **Risk Service** | http://localhost:3003 | Análise de risco |
| **BI Service** | http://localhost:3004 | Dashboards |
| **WhiteLabel** | http://localhost:3005 | Personalização |

---

## 🔧 Comandos Úteis

```bash
# Ver logs dos serviços
docker-compose logs -f

# Parar tudo
docker-compose down

# Resetar banco de dados
npm run migrate:rollback
npm run migrate
npm run seed

# Executar testes
npm run test

# Build para produção
npm run build
```

---

## 🆘 Problemas Comuns

### ❌ Porta já em uso
```bash
# Ver qual processo está usando a porta
lsof -i :3000

# Matar processo
kill -9 <PID>
```

### ❌ Docker não inicia
- Certifique-se que Docker Desktop está rodando
- Verifique se há espaço em disco suficiente

### ❌ Erro de conexão com banco
- Verifique se PostgreSQL está rodando
- Confira as credenciais no arquivo `.env`

---

## 📚 Documentação Completa

Para instruções detalhadas, consulte **SETUP.md**

## 🎉 Pronto!

Sua Plataforma BI está configurada e rodando!