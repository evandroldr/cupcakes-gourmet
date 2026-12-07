const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/models/usuarioModel');
jest.mock('../src/models/produtoModel');
jest.mock('../src/models/pedidoModel');
const Usuario = require('../src/models/usuarioModel');
const Produto = require('../src/models/produtoModel');
const Pedido = require('../src/models/pedidoModel');
const app = require('../src/app');

const senha = bcrypt.hashSync('123456', 4);
const admin = { id: 1, nome: 'Administrador', email: 'admin@cupcakesgourmet.com', senha: senha, perfil: 'admin', ativo: 1 };
const cliente = { id: 5, nome: 'Maria Souza', email: 'maria@email.com', senha: senha, perfil: 'cliente', ativo: 1 };
const chocolate = { id: 1, nome: 'Chocolate Belga', preco: 12.9, estoque: 5, ativo: 1 };

beforeEach(function () {
  jest.resetAllMocks();
  Produto.listarAtivos.mockResolvedValue([]);
  Produto.buscarQualquer.mockResolvedValue(chocolate);
  Pedido.buscarPorId.mockResolvedValue({ id: 10, status: 'recebido', itens: [], historico: [] });
});

async function entrarComo(usuario) {
  Usuario.buscarPorEmail.mockResolvedValue(usuario);
  const navegador = request.agent(app);
  await navegador.post('/login').type('form').send({ email: usuario.email, senha: '123456' });
  return navegador;
}

test('cliente não acessa o painel', async function () {
  const navegador = await entrarComo(cliente);

  const res = await navegador.get('/admin/produtos');

  expect(res.headers.location).toBe('/');
});

test('avança o status do pedido', async function () {
  const navegador = await entrarComo(admin);

  await navegador.post('/admin/pedidos/10/status').type('form').send({ status: 'em_preparo' });

  expect(Pedido.alterarStatus).toHaveBeenCalledWith(10, 'em_preparo', 1);
});

test('não deixa pular etapa do pedido', async function () {
  const navegador = await entrarComo(admin);

  await navegador.post('/admin/pedidos/10/status').type('form').send({ status: 'entregue' });

  expect(Pedido.alterarStatus).not.toHaveBeenCalled();
});

test('não cadastra produto com preço zero', async function () {
  const navegador = await entrarComo(admin);

  const res = await navegador.post('/admin/produtos').type('form').send({ nome: 'Pistache', preco: '0', estoque: '10' });

  expect(res.text).toContain('O preço deve ser maior que zero.');
  expect(Produto.criar).not.toHaveBeenCalled();
});

test('ajusta o estoque com justificativa', async function () {
  const navegador = await entrarComo(admin);

  await navegador.post('/admin/estoque/1').type('form').send({ quantidade: '12', justificativa: 'Nova fornada' });

  expect(Produto.ajustarEstoque).toHaveBeenCalledWith(chocolate, 12, 'Nova fornada', 1);
});
