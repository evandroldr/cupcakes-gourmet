const db = require('../config/database');

exports.listarAtivos = async function (busca) {
  if (busca) {
    const [produtos] = await db.query(
      'SELECT * FROM produtos WHERE ativo = TRUE AND (nome LIKE ? OR ingredientes LIKE ?) ORDER BY nome',
      ['%' + busca + '%', '%' + busca + '%']
    );
    return produtos;
  }

  const [produtos] = await db.query('SELECT * FROM produtos WHERE ativo = TRUE ORDER BY nome');
  return produtos;
};

exports.buscarPorId = async function (id) {
  const [produtos] = await db.query('SELECT * FROM produtos WHERE id = ? AND ativo = TRUE', [id]);
  return produtos[0];
};

exports.buscarPorIds = async function (ids) {
  if (ids.length === 0) {
    return [];
  }
  const [produtos] = await db.query('SELECT * FROM produtos WHERE ativo = TRUE AND id IN (?)', [ids]);
  return produtos;
};

exports.listarTodos = async function () {
  const [produtos] = await db.query('SELECT * FROM produtos ORDER BY nome');
  return produtos;
};

exports.buscarQualquer = async function (id) {
  const [produtos] = await db.query('SELECT * FROM produtos WHERE id = ?', [id]);
  return produtos[0];
};

exports.criar = async function (produto) {
  await db.query(
    'INSERT INTO produtos (nome, descricao, ingredientes, alergenicos, preco, estoque, imagem_url, ativo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [produto.nome, produto.descricao, produto.ingredientes, produto.alergenicos, produto.preco, produto.estoque, produto.imagem_url, produto.ativo]
  );
};

exports.atualizar = async function (id, produto) {
  await db.query(
    'UPDATE produtos SET nome = ?, descricao = ?, ingredientes = ?, alergenicos = ?, preco = ?, imagem_url = ?, ativo = ? WHERE id = ?',
    [produto.nome, produto.descricao, produto.ingredientes, produto.alergenicos, produto.preco, produto.imagem_url, produto.ativo, id]
  );
};

exports.ajustarEstoque = async function (produto, quantidade, justificativa, usuarioId) {
  await db.query('UPDATE produtos SET estoque = ? WHERE id = ?', [quantidade, produto.id]);
  await db.query(
    'INSERT INTO movimentacoes_estoque (produto_id, usuario_id, quantidade_anterior, quantidade_nova, justificativa) VALUES (?, ?, ?, ?, ?)',
    [produto.id, usuarioId, produto.estoque, quantidade, justificativa]
  );
};

exports.listarMovimentacoes = async function () {
  const [movimentacoes] = await db.query(
    `SELECT m.*, p.nome AS produto, u.nome AS usuario, DATE_FORMAT(m.criado_em, '%d/%m/%Y %H:%i') AS data
     FROM movimentacoes_estoque m
     JOIN produtos p ON p.id = m.produto_id
     JOIN usuarios u ON u.id = m.usuario_id
     ORDER BY m.id DESC
     LIMIT 10`
  );
  return movimentacoes;
};
