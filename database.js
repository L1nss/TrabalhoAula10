import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { fileURLToPath } from 'node:url';

// SQLite
export async function abrirBanco() {
  const banco = await open({
    filename: fileURLToPath(new URL('./database.sqlite', import.meta.url)),
    driver: sqlite3.Database,
  });

  // Tabela
  await banco.exec(`
    CREATE TABLE IF NOT EXISTS chamados (
      id TEXT PRIMARY KEY,
      titulo TEXT NOT NULL,
      descricao TEXT NOT NULL,
      solicitante TEXT NOT NULL,
      prioridade TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Aberto',
      criado_em TEXT NOT NULL
    )
  `);

  return banco;
}
