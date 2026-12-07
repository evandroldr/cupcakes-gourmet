const request = require('supertest');
const bcrypt = require('bcryptjs');

jest.mock('../src/models/usuarioModel');
jest.mock('../src/models/produtoModel');
const Usuario = require('../src/models/usuarioModel');
const Produto = require('../src/models/produtoModel');
const app = require('../src/app');

const maria = {
  id: 5,
  nome: 'Maria Souza',
  email: 'maria@email.com',
  senha: bcrypt.hashSync('123456', 4),
  perfil: 'cliente',
  ativo: 1
};

beforeEach(function () {
  jest.resetAllMocks();
  Produto.listarAtivos.mockResolvedValue([]);
});

test('não cadastra com campos vazios', async function () {
  const res = await request(app).post('/cadastro').type('form').send({});

  expect(res.statusCode).toBe(400);
  expect(res.text).toContain('Preencha este campo.');
  expect(Usuario.criar).not.toHaveBeenCalled();
});

test('não cadastra e-mail repetido', async function () {
  Usuario.buscarPorEmail.mockResolvedValue(maria);

  const res = await request(app).post('/cadastro').type('form').send({
    nome: 'Maria', email: 'maria@email.com', telefone: '11999999999', senha: '123456', confirmacao: '123456'
  });

  expect(res.text).toContain('Este e-mail já está cadastrado.');
});

test('cadastra o cliente com a senha criptografada', async function () {
  Usuario.buscarPorEmail.mockResolvedValue(undefined);
  Usuario.criar.mockResolvedValue(10);

  const res = await request(app).post('/cadastro').type('form').send({
    nome: 'Maria', email: 'maria@email.com', telefone: '11999999999', senha: '123456', confirmacao: '123456'
  });

  const usuarioSalvo = Usuario.criar.mock.calls[0][0];
  expect(res.statusCode).toBe(302);
  expect(usuarioSalvo.senha).not.toBe('123456');
});

test('não entra com senha errada', async function () {
  Usuario.buscarPorEmail.mockResolvedValue(maria);

  const res = await request(app).post('/login').type('form').send({ email: 'maria@email.com', senha: 'errada' });

  expect(res.statusCode).toBe(401);
  expect(res.text).toContain('E-mail ou senha inválidos.');
});

test('entra e sai do sistema', async function () {
  Usuario.buscarPorEmail.mockResolvedValue(maria);
  const navegador = request.agent(app);

  await navegador.post('/login').type('form').send({ email: 'maria@email.com', senha: '123456' });
  let res = await navegador.get('/');
  expect(res.text).toContain('Olá, Maria');

  await navegador.post('/logout');
  res = await navegador.get('/');
  expect(res.text).not.toContain('Olá, Maria');
});
