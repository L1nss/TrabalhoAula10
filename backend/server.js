import { createServer } from 'node:http';
import { abrirBanco } from './database.js';
import { atenderChamados, responder } from './routes.js';

const banco = await abrirBanco();

// Servidor
createServer(async (requisicao, resposta) => {
  // CORS
  resposta.setHeader('Access-Control-Allow-Origin', '*');
  resposta.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  resposta.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // OPTIONS
  if (requisicao.method === 'OPTIONS') {
    resposta.writeHead(204).end();
    return;
  }

  try {
    await atenderChamados(requisicao, resposta, banco);
  } catch (erro) {
    if (resposta.destroyed) return;
    if (!erro.status) console.error(erro);
    responder(resposta, erro.status ?? 500, {
      erro: erro.status ? erro.message : 'Não foi possível processar o chamado.',
    });
  }
}).listen(3333, () => console.log('API disponível em http://localhost:3333'));
