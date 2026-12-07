const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/models/usuarioModel');
jest.mock('../src/models/produtoModel');
jest.mock('../src/models/enderecoModel');
jest.mock('../src/models/pedidoModel');
const Usuario = require('../src/models/usuarioModel');
const Produto = require('../src/models/produtoModel');
const Endereco = require('../src/models/enderecoModel');
const Pedido = require('../src/models/pedidoModel');
const app = require('../src/app');

const maria = { id: 5, nome: 'Maria Souza', email: 'maria@email.com', senha: bcrypt.hashSync('123456', 4), perfil: 'cliente', ativo: 1 };
const chocolate = { id: 1, nome: 'Chocolate Belga', preco: 12.9, estoque: 5 };

beforeEach(function () {
  jest.resetAllMocks();
  Usuario.buscarPorEmail.mockResolvedValue(maria);
  Produto.buscarPorId.mockResolvedValue(chocolate);
  Produto.buscarPorIds.mockResolvedValue([chocolate]);
  Endereco.listarPorUsuario.mockResolvedValue([]);
});

async function clienteComCarrinho() {
  const navegador = request.agent(app);
  await navegador.post('/login').type('form').send({ email: 'maria@email.com', senha: '123456' });
  await navegador.post('/carrinho/adicionar').type('form').send({ produtoId: 1, quantidade: 2 });
  return navegador;
}

test('pede login para finalizar o pedido', async function () {
  const res = await request(app).get('/checkout');

  expect(res.headers.location).toBe('/login');
});

test('exige data e horário na retirada', async function () {
  const navegador = await clienteComCarrinho();

  await navegador.post('/checkout').type('form').send({ modalidade: 'retirada' });
  const res = await navegador.get('/checkout');

  expect(res.text).toContain('Informe a data e o horário da retirada.');
});

test('cria o pedido e esvazia o carrinho', async function () {
  Pedido.criar.mockResolvedValue({ id: 10 });
  const navegador = await clienteComCarrinho();

  await navegador.post('/checkout').type('form').send({ modalidade: 'retirada', data: '2026-12-20', hora: '15:00' });
  const res = await navegador.post('/pedidos').type('form').send({ formaPagamento: 'pix' });
  const carrinho = await navegador.get('/carrinho');

  expect(res.headers.location).toBe('/pedidos/10?novo=1');
  expect(carrinho.text).toContain('Seu carrinho está vazio.');
});

test('volta ao carrinho quando falta estoque', async function () {
  Pedido.criar.mockResolvedValue({ erro: 'O produto Chocolate Belga não tem estoque suficiente. Ajuste o carrinho.' });
  const navegador = await clienteComCarrinho();

  await navegador.post('/checkout').type('form').send({ modalidade: 'retirada', data: '2026-12-20', hora: '15:00' });
  const res = await navegador.post('/pedidos').type('form').send({ formaPagamento: 'dinheiro' });

  expect(res.headers.location).toBe('/carrinho');
});

test('não mostra pedido de outro cliente', async function () {
  Pedido.buscarPorId.mockResolvedValue({ id: 10, usuario_id: 99 });
  const navegador = await clienteComCarrinho();

  const res = await navegador.get('/pedidos/10');

  expect(res.statusCode).toBe(404);
});
