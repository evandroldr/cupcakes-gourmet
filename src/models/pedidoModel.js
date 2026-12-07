const db = require('../config/database');

exports.criar = async function (pedido) {
  for (const item of pedido.itens) {
    const [produtos] = await db.query('SELECT nome, preco, estoque FROM produtos WHERE id = ? AND ativo = TRUE', [item.id]);
    const produto = produtos[0];

    if (!produto) {
      return { erro: 'Um produto do carrinho não está mais disponível. Ajuste o carrinho.' };
    }
    if (produto.estoque < item.quantidade) {
      return { erro: 'O produto ' + produto.nome + ' não tem estoque suficiente. Ajuste o carrinho.' };
    }
    item.preco = produto.preco;
  }

  const [resultado] = await db.query(
    'INSERT INTO pedidos (usuario_id, endereco_id, modalidade, data_retirada, forma_pagamento) VALUES (?, ?, ?, ?, ?)',
    [pedido.usuarioId, pedido.enderecoId, pedido.modalidade, pedido.dataRetirada, pedido.formaPagamento]
  );
  const pedidoId = resultado.insertId;

  for (const item of pedido.itens) {
    await db.query('INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario) VALUES (?, ?, ?, ?)', [pedidoId, item.id, item.quantidade, item.preco]);
    await db.query('UPDATE produtos SET estoque = estoque - ? WHERE id = ?', [item.quantidade, item.id]);
  }

  await db.query("INSERT INTO historico_status (pedido_id, usuario_id, status) VALUES (?, ?, 'recebido')", [pedidoId, pedido.usuarioId]);
  return { id: pedidoId };
};

exports.listarPorUsuario = async function (usuarioId) {
  const [pedidos] = await db.query(
    `SELECT p.id, p.status, p.modalidade, DATE_FORMAT(p.criado_em, '%d/%m/%Y %H:%i') AS data,
            SUM(i.quantidade * i.preco_unitario) + p.taxa_entrega AS total
     FROM pedidos p
     JOIN itens_pedido i ON i.pedido_id = p.id
     WHERE p.usuario_id = ?
     GROUP BY p.id, p.status, p.modalidade, p.criado_em, p.taxa_entrega
     ORDER BY p.id DESC`,
    [usuarioId]
  );
  return pedidos;
};

exports.listarTodos = async function (status) {
  let sql = `SELECT p.id, p.status, p.modalidade, p.forma_pagamento, u.nome AS cliente,
                    DATE_FORMAT(p.criado_em, '%d/%m/%Y %H:%i') AS data,
                    SUM(i.quantidade * i.preco_unitario) + p.taxa_entrega AS total
             FROM pedidos p
             JOIN usuarios u ON u.id = p.usuario_id
             JOIN itens_pedido i ON i.pedido_id = p.id`;
  const parametros = [];

  if (status) {
    sql = sql + ' WHERE p.status = ?';
    parametros.push(status);
  }

  sql = sql + ' GROUP BY p.id, p.status, p.modalidade, p.forma_pagamento, u.nome, p.criado_em, p.taxa_entrega ORDER BY p.id DESC';

  const [pedidos] = await db.query(sql, parametros);
  return pedidos;
};

exports.buscarPorId = async function (id) {
  const [pedidos] = await db.query(
    `SELECT p.*, u.nome AS cliente, u.telefone,
            DATE_FORMAT(p.criado_em, '%d/%m/%Y %H:%i') AS data,
            DATE_FORMAT(p.data_retirada, '%d/%m/%Y %H:%i') AS retirada,
            e.logradouro, e.numero, e.complemento, e.bairro, e.cidade, e.estado, e.cep
     FROM pedidos p
     JOIN usuarios u ON u.id = p.usuario_id
     LEFT JOIN enderecos e ON e.id = p.endereco_id
     WHERE p.id = ?`,
    [id]
  );
  const pedido = pedidos[0];

  if (!pedido) {
    return undefined;
  }

  const [itens] = await db.query(
    `SELECT i.quantidade, i.preco_unitario, pr.nome
     FROM itens_pedido i
     JOIN produtos pr ON pr.id = i.produto_id
     WHERE i.pedido_id = ?`,
    [id]
  );

  const [historico] = await db.query(
    `SELECT h.status, u.nome AS usuario, DATE_FORMAT(h.criado_em, '%d/%m/%Y %H:%i') AS data
     FROM historico_status h
     JOIN usuarios u ON u.id = h.usuario_id
     WHERE h.pedido_id = ?
     ORDER BY h.id`,
    [id]
  );

  let total = pedido.taxa_entrega;
  for (const item of itens) {
    total = total + item.quantidade * item.preco_unitario;
  }

  pedido.itens = itens;
  pedido.historico = historico;
  pedido.total = total;
  return pedido;
};

exports.alterarStatus = async function (id, status, usuarioId) {
  await db.query('UPDATE pedidos SET status = ? WHERE id = ?', [status, id]);
  await db.query('INSERT INTO historico_status (pedido_id, usuario_id, status) VALUES (?, ?, ?)', [id, usuarioId, status]);

  if (status === 'cancelado') {
    await db.query(
      'UPDATE produtos p JOIN itens_pedido i ON i.produto_id = p.id SET p.estoque = p.estoque + i.quantidade WHERE i.pedido_id = ?',
      [id]
    );
  }
};
