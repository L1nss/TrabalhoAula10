import { useEffect, useRef, useState } from 'react';
import './App.css';

const api = 'http://localhost:3333/chamados';
const vazio = { titulo: '', descricao: '', solicitante: '', prioridade: 'Media' };
const prioridades = { Baixa: 'Baixa', Media: 'Média', Alta: 'Alta' };
const formatoData = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short', timeStyle: 'short',
});

// Fetch
async function consultar(caminho = '', { method = 'GET', dados, signal } = {}) {
  let resposta;
  try {
    resposta = await fetch(api + caminho, {
      method,
      signal,
      headers: dados ? { 'Content-Type': 'application/json' } : undefined,
      body: dados ? JSON.stringify(dados) : undefined,
    });
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro;
    throw new Error('Sem conexão com a API. Verifique se o backend está rodando na porta 3333.');
  }

  const resultado = await resposta.json();
  if (!resposta.ok) throw new Error(resultado.erro ?? 'Não foi possível concluir a operação.');
  return resultado;
}

export default function App() {
  const [chamados, setChamados] = useState([]);
  const [formulario, setFormulario] = useState(vazio);
  const [edicao, setEdicao] = useState(null);
  const [detalhes, setDetalhes] = useState(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const titulo = useRef(null);
  const modal = useRef(null);

  // GET
  useEffect(() => {
    const controle = new AbortController();
    consultar('', { signal: controle.signal })
      .then(setChamados)
      .catch((falha) => {
        if (!controle.signal.aborted) setErro(falha.message);
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });

    return () => controle.abort();
  }, [tentativa]);

  useEffect(() => {
    if (detalhes && !modal.current.open) modal.current.showModal();
  }, [detalhes]);

  const abertos = chamados.filter((chamado) => chamado.status === 'Aberto').length;
  const bloqueado = carregando || ocupado;

  async function executar(acao) {
    setErro('');
    setMensagem('');
    setOcupado(true);
    try {
      await acao();
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setOcupado(false);
    }
  }

  function atualizarCampo(evento) {
    const { name, value } = evento.target;
    setFormulario((anterior) => ({ ...anterior, [name]: value }));
  }

  function limparFormulario() {
    setEdicao(null);
    setFormulario(vazio);
  }

  function editar(chamado) {
    const { titulo: texto, descricao, solicitante, prioridade } = chamado;
    setFormulario({ titulo: texto, descricao, solicitante, prioridade });
    setEdicao(chamado.id);
    setErro('');
    setMensagem('');
    titulo.current.focus();
  }

  function salvar(evento) {
    evento.preventDefault();
    executar(async () => {
      if (edicao) {
        // PUT
        const atualizado = await consultar('/' + edicao, { method: 'PUT', dados: formulario });
        setChamados((lista) => lista.map((item) => item.id === atualizado.id ? atualizado : item));
        setMensagem('Alterações salvas.');
      } else {
        // POST
        const { chamado, mensagem: confirmacao } = await consultar('', { method: 'POST', dados: formulario });
        setChamados((lista) => [chamado, ...lista]);
        setMensagem(confirmacao);
      }
      limparFormulario();
    });
  }

  // PATCH
  function alternar(chamado) {
    executar(async () => {
      const atualizado = await consultar('/' + chamado.id + '/status', { method: 'PATCH' });
      setChamados((lista) => lista.map((item) => item.id === atualizado.id ? atualizado : item));
      setMensagem(atualizado.status === 'Resolvido' ? 'Chamado concluído.' : 'Chamado reaberto.');
    });
  }

  return (
    <>
      <header className="topo">
        <div className="largura">
          <h1>Central de Suporte</h1>
          <p>Chamados de suporte técnico</p>
        </div>
      </header>

      <main className="largura">
        {/* Contadores */}
        <dl className="resumo" aria-label="Resumo dos chamados">
          <div><dt>Total de chamados</dt><dd>{chamados.length}</dd></div>
          <div><dt>Abertos</dt><dd>{abertos}</dd></div>
          <div><dt>Resolvidos</dt><dd>{chamados.length - abertos}</dd></div>
        </dl>

        {erro && <div className="aviso erro" role="alert">
          {erro}
          {erro.startsWith('Sem conexão') && (
            <button type="button" disabled={bloqueado} onClick={() => {
              setErro('');
              setCarregando(true);
              setTentativa((valor) => valor + 1);
            }}>Tentar novamente</button>
          )}
        </div>}
        {mensagem && <p className="aviso sucesso" role="status">{mensagem}</p>}

        <div className="area">
          {/* Formulário */}
          <section className="painel formulario" aria-labelledby="titulo-formulario">
            <h2 id="titulo-formulario">{edicao ? 'Editar chamado' : 'Novo chamado'}</h2>
            <form onSubmit={salvar}>
              <fieldset disabled={bloqueado}>
                <label>Título
                  <input ref={titulo} name="titulo" required value={formulario.titulo} onChange={atualizarCampo} />
                </label>
                <label>Solicitante
                  <input name="solicitante" required value={formulario.solicitante} onChange={atualizarCampo} />
                </label>
                <label>Prioridade
                  <select name="prioridade" value={formulario.prioridade} onChange={atualizarCampo}>
                    {Object.entries(prioridades).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
                  </select>
                </label>
                <label>Descrição
                  <textarea name="descricao" rows={4} required value={formulario.descricao} onChange={atualizarCampo} />
                </label>
                <div className="acoes">
                  <button className="primario" type="submit">{edicao ? 'Salvar alterações' : 'Abrir chamado'}</button>
                  {edicao && <button type="button" onClick={limparFormulario}>Cancelar edição</button>}
                </div>
              </fieldset>
            </form>
          </section>

          {/* Lista */}
          <section className="painel fila" aria-labelledby="titulo-fila" aria-busy={carregando}>
            <h2 id="titulo-fila">Lista de chamados</h2>
            {carregando ? <p className="vazio">Carregando chamados…</p> : (
              chamados.length ? (
                <ul className="chamados">
                  {chamados.map((chamado) => (
                    <li key={chamado.id}>
                      <div className="linha-chamado">
                        <div>
                          <h3>{chamado.titulo}</h3>
                          <p>{chamado.solicitante}</p>
                        </div>
                        <div className="etiquetas">
                          <span className={'etiqueta ' + chamado.prioridade.toLowerCase()}>{prioridades[chamado.prioridade]}</span>
                          <span className={'etiqueta ' + chamado.status.toLowerCase()}>{chamado.status}</span>
                        </div>
                      </div>
                      <div className="acoes">
                        <button type="button" disabled={bloqueado} onClick={() => executar(async () => {
                          setDetalhes(await consultar('/' + chamado.id));
                        })}>Ver detalhes</button>
                        <button type="button" disabled={bloqueado} onClick={() => editar(chamado)}>Editar</button>
                        <button type="button" className="acao-status" disabled={bloqueado} onClick={() => alternar(chamado)}>
                          {chamado.status === 'Aberto' ? 'Concluir' : 'Reabrir'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="vazio">{erro ? 'Nenhum chamado disponível.' : 'Nenhum chamado cadastrado.'}</p>
            )}
          </section>
        </div>
      </main>

      {/* Detalhes */}
      <dialog ref={modal} aria-labelledby="titulo-detalhes" onClose={() => setDetalhes(null)}>
        {detalhes && <>
          <h2 id="titulo-detalhes">{detalhes.titulo}</h2>
          <dl className="detalhes">
            <div><dt>Solicitante</dt><dd>{detalhes.solicitante}</dd></div>
            <div><dt>Abertura</dt><dd>{formatoData.format(new Date(detalhes.criado_em))}</dd></div>
            <div><dt>Prioridade</dt><dd>{prioridades[detalhes.prioridade]}</dd></div>
            <div><dt>Status</dt><dd>{detalhes.status}</dd></div>
            <div className="descricao"><dt>Descrição</dt><dd>{detalhes.descricao}</dd></div>
          </dl>
          <form method="dialog"><button className="primario">Fechar</button></form>
        </>}
      </dialog>
    </>
  );
}
