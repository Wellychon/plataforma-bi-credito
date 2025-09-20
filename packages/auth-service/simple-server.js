import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

// Simple auth endpoint for testing
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  
  // Simulação simples
  if (email && password) {
    res.json({
      success: true,
      token: 'fake-jwt-token',
      user: {
        id: 1,
        email,
        nome: 'Usuário Teste'
      }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'Email e senha são obrigatórios'
    });
  }
});

// Simple register endpoint
app.post('/api/register', (req, res) => {
  const { nome, email, password } = req.body;
  
  if (nome && email && password) {
    res.json({
      success: true,
      message: 'Usuário criado com sucesso',
      user: {
        id: Math.floor(Math.random() * 1000),
        nome,
        email
      }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'Todos os campos são obrigatórios'
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Auth Service (Simple) running on port ${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
});