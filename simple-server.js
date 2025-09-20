const http = require('http');

const server = http.createServer((req, res) => {
  res.writeHead(200, {'Content-Type': 'application/json'});
  res.end(JSON.stringify({
    message: '🚀 Servidor funcionando!',
    url: req.url,
    timestamp: new Date().toISOString()
  }));
});

const PORT = 3001;

server.listen(PORT, () => {
  console.log(`🚀 Servidor HTTP simples rodando na porta ${PORT}`);
});

// Manter servidor ativo
setInterval(() => {
  console.log(`⏰ Servidor ativo às ${new Date().toLocaleTimeString()}`);
}, 5000);