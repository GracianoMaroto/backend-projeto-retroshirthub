const { spawn } = require('child_process');

const SERVER_PORT = 4001;
const SERVER_URL = `http://localhost:${SERVER_PORT}`;
const TIMEOUT_MS = 30000;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer() {
  const start = Date.now();

  while (Date.now() - start < TIMEOUT_MS) {
    try {
      const response = await fetch(`${SERVER_URL}/health`);
      if (response.ok) {
        return;
      }
    } catch (_err) {
      // ignore and retry
    }

    await delay(500);
  }

  throw new Error(`Servidor não respondeu em ${TIMEOUT_MS}ms`);
}

async function run() {
  console.log('Iniciando servidor de backend para teste...');
  const serverProcess = spawn(process.execPath, ['src/server.js'], {
    cwd: __dirname,
    env: { ...process.env, PORT: String(SERVER_PORT) },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProcess.stdout.on('data', (chunk) => {
    process.stdout.write(`[server] ${chunk}`);
  });

  serverProcess.stderr.on('data', (chunk) => {
    process.stderr.write(`[server-error] ${chunk}`);
  });

  serverProcess.on('exit', (code, signal) => {
    if (code !== 0) {
      console.error(`Servidor terminou inesperadamente com código ${code} ou sinal ${signal}`);
    }
  });

  try {
    await waitForServer();
    console.log('Servidor iniciado. Executando testes...');

    const healthResponse = await fetch(`${SERVER_URL}/health`);
    if (!healthResponse.ok) {
      throw new Error('Rota /health respondeu com erro');
    }

    const health = await healthResponse.json();
    if (health.status !== 'ok') {
      throw new Error('Rota /health retornou status inválido');
    }

    const productsResponse = await fetch(`${SERVER_URL}/api/products?sort=views`);
    if (!productsResponse.ok) {
      throw new Error('Falha ao buscar /api/products');
    }

    const products = await productsResponse.json();
    if (!Array.isArray(products) || products.length === 0) {
      throw new Error('A lista de produtos está vazia ou inválida');
    }

    const firstProductId = products[0]._id || products[0].id;
    if (!firstProductId) {
      throw new Error('Produto retornado não possui _id');
    }

    const firstDetailResponse = await fetch(`${SERVER_URL}/api/products/${firstProductId}`);
    if (!firstDetailResponse.ok) {
      throw new Error('Falha ao buscar detalhes do produto');
    }

    const detail1 = await firstDetailResponse.json();
    if (typeof detail1.viewCount !== 'number') {
      throw new Error('viewCount do produto detalhe não é numérico');
    }

    const secondDetailResponse = await fetch(`${SERVER_URL}/api/products/${firstProductId}`);
    if (!secondDetailResponse.ok) {
      throw new Error('Falha ao buscar detalhes do produto pela segunda vez');
    }

    const detail2 = await secondDetailResponse.json();
    if (detail2.viewCount <= detail1.viewCount) {
      throw new Error('O contador de visualizações não aumentou após nova visita');
    }

    const popularResponse = await fetch(`${SERVER_URL}/api/products/popular`);
    if (!popularResponse.ok) {
      throw new Error('Falha ao buscar /api/products/popular');
    }

    const popular = await popularResponse.json();
    if (!Array.isArray(popular) || popular.length === 0) {
      throw new Error('Ranking de produtos populares está vazio ou inválido');
    }

    if (popular.some((item) => typeof item.viewCount !== 'number')) {
      throw new Error('Algum item popular não contém viewCount numérico');
    }

    const sorted = popular.every((item, index) => {
      if (index === 0) return true;
      return item.viewCount <= popular[index - 1].viewCount;
    });

    if (!sorted) {
      throw new Error('O ranking popular não está ordenado por viewCount decrescente');
    }

    console.log('Todos os testes passaram com sucesso!');
  } catch (error) {
    console.error('Teste falhou:', error.message || error);
    process.exitCode = 1;
  } finally {
    console.log('Finalizando servidor de teste...');
    serverProcess.kill();
  }
}

run().catch((error) => {
  console.error('Erro inesperado no teste:', error);
  process.exit(1);
});
