// JSON
export async function lerJson(requisicao) {
  const partes = [];
  let tamanho = 0;

  for await (const parte of requisicao) {
    tamanho += parte.length;
    if (tamanho <= 65536) partes.push(parte);
  }

  if (tamanho > 65536) {
    throw Object.assign(new Error('O corpo da requisição ultrapassa 64 KB.'), { status: 413 });
  }

  const texto = Buffer.concat(partes).toString('utf8').trim();
  if (!texto) return {};

  try {
    const dados = JSON.parse(texto);
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Error();
    return dados;
  } catch {
    throw Object.assign(new Error('Envie um objeto JSON válido.'), { status: 400 });
  }
}
