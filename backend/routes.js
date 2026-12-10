import { randomUUID } from 'node:crypto';
import { lerJson } from './middlewares/json.js';

const campos = ['titulo', 'descricao', 'solicitante', 'prioridade'];
const prioridades = ['Baixa', 'Media', 'Alta'];

export function responder(resposta, status, dados) {
  resposta.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  resposta.end(JSON.stringify(dados));
}

function validar(dados, atual = {}) {
  const valores = campos.map((campo) => {
    const valor = dados[campo] ?? atual[campo];
    return typeof valor === 'string' ? valor.trim() : '';
  });
  if (valores.some((valor) => !valor)) {
    throw Object.assign(new Error('Preencha título, descrição, solicitante e prioridade.'), { status: 400 });
  }
  if (!prioridades.includes(valores[3])) {
    throw Object.assign(new Error('Selecione a prioridade Baixa, Média ou Alta.'), { status: 400 });
  }
  return valores;
}

// Rotas
export async function atenderChamados(requisicao, resposta, banco) {
  const caminho = new URL(requisicao.url, 'http://localhost').pathname;
  const metodo = requisicao.method;

  // GET — Lista
  if (caminho === '/chamados' && metodo === 'GET') {
    const chamados = await banco.all('SELECT * FROM chamados ORDER BY criado_em DESC, rowid DESC');
    return responder(resposta, 200, chamados);
  }

  // POST
  if (caminho === '/chamados' && metodo === 'POST') {
    const [titulo, descricao, solicitante, prioridade] = validar(await lerJson(requisicao));
    const chamado = {
      id: randomUUID(), titulo, descricao, solicitante, prioridade,
      status: 'Aberto', criado_em: new Date().toISOString(),
    };
    await banco.run(
      'INSERT INTO chamados (id, titulo, descricao, solicitante, prioridade, status, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)',
      chamado.id, titulo, descricao, solicitante, prioridade, chamado.status, chamado.criado_em,
    );
    return responder(resposta, 201, { mensagem: 'Chamado aberto com sucesso.', chamado });
  }

  const item = caminho.match(/^\/chamados\/([^/]+)$/);
  const estado = caminho.match(/^\/chamados\/([^/]+)\/status$/);
  let chamado;

  // GET — Detalhes
  if (item && metodo === 'GET') {
    chamado = await banco.get('SELECT * FROM chamados WHERE id = ?', item[1]);
  } else if (item && metodo === 'PUT') {
    // PUT
    const dados = await lerJson(requisicao);
    const atual = await banco.get('SELECT * FROM chamados WHERE id = ?', item[1]);
    if (atual) {
      const valores = validar(dados, atual);
      const alteracoes = campos.map((campo, indice) => dados[campo] == null ? null : valores[indice]);
      chamado = await banco.get(
        'UPDATE chamados SET titulo = COALESCE(?, titulo), descricao = COALESCE(?, descricao), solicitante = COALESCE(?, solicitante), prioridade = COALESCE(?, prioridade) WHERE id = ? RETURNING *',
        ...alteracoes, item[1],
      );
    }
  } else if (estado && metodo === 'PATCH') {
    // PATCH
    chamado = await banco.get(
      "UPDATE chamados SET status = CASE WHEN status = 'Aberto' THEN 'Resolvido' ELSE 'Aberto' END WHERE id = ? RETURNING *",
      estado[1],
    );
  } else {
    return responder(resposta, 404, { erro: 'Rota não encontrada.' });
  }

  return chamado
    ? responder(resposta, 200, chamado)
    : responder(resposta, 404, { erro: 'Chamado não encontrado.' });
}
