const Endereco = require('../models/enderecoModel');
const Pedido = require('../models/pedidoModel');
const carrinhoHelper = require('../helpers/carrinho');

exports.entrega = async function (req, res) {
  const carrinho = req.session.carrinho || [];

  if (carrinho.length === 0) {
    return res.redirect('/carrinho');
  }

  const enderecos = await Endereco.listarPorUsuario(req.session.usuario.id);
  res.render('checkout', { titulo: 'Finalizar pedido', enderecos: enderecos });
};

exports.salvarEntrega = async function (req, res) {
  const usuarioId = req.session.usuario.id;

  if (req.body.modalidade === 'retirada') {
    if (!req.body.data || !req.body.hora) {
      req.session.mensagem = { tipo: 'danger', texto: 'Informe a data e o horário da retirada.' };
      return res.redirect('/checkout');
    }

    const partes = req.body.data.split('-');
    req.session.checkout = {
      modalidade: 'retirada',
      dataRetirada: req.body.data + ' ' + req.body.hora,
      dataTexto: partes[2] + '/' + partes[1] + '/' + partes[0] + ' ' + req.body.hora
    };
    return res.redirect('/checkout/pagamento');
  }

  let enderecoId = Number(req.body.enderecoId);

  if (enderecoId) {
    const endereco = await Endereco.buscar(enderecoId, usuarioId);
    if (!endereco) {
      req.session.mensagem = { tipo: 'danger', texto: 'Escolha um endereço de entrega.' };
      return res.redirect('/checkout');
    }
  } else {
    enderecoId = await Endereco.criar(usuarioId, {
      cep: req.body.cep || '',
      logradouro: req.body.logradouro || '',
      numero: req.body.numero || '',
      complemento: req.body.complemento || '',
      bairro: req.body.bairro || '',
      cidade: req.body.cidade || '',
      estado: req.body.estado || ''
    });
  }

  req.session.checkout = { modalidade: 'entrega', enderecoId: enderecoId };
  res.redirect('/checkout/pagamento');
};

exports.pagamento = async function (req, res) {
  const carrinho = req.session.carrinho || [];
  const checkout = req.session.checkout;

  if (carrinho.length === 0) {
    return res.redirect('/carrinho');
  }
  if (!checkout) {
    return res.redirect('/checkout');
  }

  const resultado = await carrinhoHelper.montarItens(carrinho);
  let endereco = null;

  if (checkout.modalidade === 'entrega') {
    endereco = await Endereco.buscar(checkout.enderecoId, req.session.usuario.id);
  }

  res.render('pagamento', {
    titulo: 'Pagamento',
    itens: resultado.itens,
    total: resultado.total,
    checkout: checkout,
    endereco: endereco
  });
};

exports.confirmar = async function (req, res) {
  const carrinho = req.session.carrinho || [];
  const checkout = req.session.checkout;
  const forma = req.body.formaPagamento;

  if (carrinho.length === 0 || !checkout) {
    return res.redirect('/carrinho');
  }

  if (forma !== 'pix' && forma !== 'cartao' && forma !== 'dinheiro') {
    req.session.mensagem = { tipo: 'danger', texto: 'Escolha uma forma de pagamento.' };
    return res.redirect('/checkout/pagamento');
  }

  const resultado = await Pedido.criar({
    usuarioId: req.session.usuario.id,
    modalidade: checkout.modalidade,
    enderecoId: checkout.enderecoId,
    dataRetirada: checkout.dataRetirada,
    formaPagamento: forma,
    itens: carrinho
  });

  if (resultado.erro) {
    req.session.mensagem = { tipo: 'danger', texto: resultado.erro };
    return res.redirect('/carrinho');
  }

  req.session.carrinho = [];
  req.session.checkout = null;
  res.redirect('/pedidos/' + resultado.id + '?novo=1');
};
