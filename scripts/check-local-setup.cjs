const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { createConnection } = require('node:net');
const { delimiter, join, resolve } = require('node:path');
const { parseEnv } = require('node:util');

const root = resolve(__dirname, '..');
const backend = join(root, 'Backend');
const model = join(root, 'Model');
let missing = 0;

function check(name, ready, action) {
  console.log(`[${ready ? 'OK' : 'MISSING'}] ${name}`);
  if (ready) return;
  missing++;
  console.log(`          ${action}`);
}

function testPort(host, port) {
  return new Promise((done) => {
    const socket = createConnection({ host, port });
    const finish = (ready) => {
      socket.destroy();
      done(ready);
    };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(1500, () => finish(false));
  });
}

async function testService(url, expectedContent) {
  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(4000) });
    return response.ok && expectedContent.test(await response.text());
  } catch {
    return false;
  }
}

function findModelPython() {
  const requirementsFile = join(model, 'requirements.txt');
  if (!existsSync(requirementsFile)) return null;
  const requirements = readFileSync(requirementsFile, 'utf8').split(/\r?\n/)
    .flatMap((line) => line.match(/^([a-z][a-z0-9_-]*)/i)?.[1].toLowerCase().replaceAll('_', '-') ?? []);
  const candidates = process.platform === 'win32'
    ? ['venv/Scripts/python.exe', 'venv/codex-runtime/model-env/Scripts/python.exe', '.venv/Scripts/python.exe']
    : ['venv/bin/python', '.venv/bin/python'];
  const probe = `
import importlib.metadata as metadata
import json
print(json.dumps({dist.metadata['Name'].lower().replace('_', '-'): dist.version
                  for dist in metadata.distributions() if dist.metadata['Name']}))`;
  for (const candidate of candidates) {
    const python = join(model, candidate);
    if (!existsSync(python)) continue;
    const result = spawnSync(python, ['-c', probe], { encoding: 'utf8', timeout: 4000, windowsHide: true });
    if (result.status !== 0) continue;
    try {
      const packages = JSON.parse(result.stdout);
      if (requirements.every((name) => name in packages) && packages['scikit-learn'] === '1.6.1') {
        return process.platform === 'win32' ? `.\\${candidate.replaceAll('/', '\\')}` : `./${candidate}`;
      }
    } catch {
      // An interpreter that cannot report its packages cannot verify the model environment.
    }
  }
  return null;
}

async function main() {
  console.log('Red Flag local web setup\n');
  if (typeof parseEnv !== 'function') {
    check(`Node.js ${process.version}`, false, 'Install Node.js 24 LTS and open a new terminal.');
    process.exitCode = 1;
    return;
  }
  check(`Node.js ${process.version}`, true);
  const windows = process.platform === 'win32';
  const pathDirectories = (process.env.PATH ?? '').split(delimiter);
  const onPath = (name) => pathDirectories.some((directory) => existsSync(join(directory, name)));
  const hasNpm = onPath(windows ? 'npm.cmd' : 'npm');
  const nodeCommand = windows && !onPath('node.exe') ? `& "${process.execPath}"` : 'node';
  if (!hasNpm) {
    console.log('[INFO] npm is unavailable in this terminal. Install Node.js with npm if you need to install dependencies.');
  }
  check('Backend dependencies', existsSync(join(backend, 'node_modules/express/package.json')),
    'Open Backend and run npm ci.');
  check('Expo dependencies', existsSync(join(root, 'Mobile-app/node_modules/expo/bin/cli')),
    'Open Mobile-app and run npm ci.');

  const envPath = join(backend, '.env');
  const fileEnv = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {};
  const config = { ...fileEnv, ...process.env };
  const settings = ['MONGO_URI', 'JWT_SECRET', 'AI_MODEL_URL', 'AI_API_KEY'].filter((key) => !config[key]?.trim());
  if (config.PORT !== '7000') settings.push('PORT=7000');
  if (config.AI_MODEL_URL && !/^http:\/\/(127\.0\.0\.1|localhost):8000\/?$/.test(config.AI_MODEL_URL.trim())) {
    settings.push('AI_MODEL_URL=http://127.0.0.1:8000');
  }
  check('Express settings', settings.length === 0,
    `Set ${settings.join(', ')} in Backend/.env. See the local setup in README.md.`);

  const weights = ['egyptian_scam_model/config.json', 'egyptian_scam_model/model.safetensors',
    'egyptian_scam_model/tokenizer.json', 'url_model.joblib'];
  const missingWeights = weights.filter((file) => !existsSync(join(model, file)));
  check('Model weights and tokenizer', missingWeights.length === 0,
    `Missing in Model: ${missingWeights.join(', ')}. See Model/Readme for the weights download.`);
  const python = findModelPython();
  check('Model Python environment', Boolean(python),
    'In Model, create a Python 3.13 venv and install requirements.txt with scikit-learn==1.6.1.');

  const mongoAddress = config.MONGO_URI?.match(/^mongodb:\/\/(?:[^/@]+@)?(localhost|127\.0\.0\.1|\[::1\])(?::(\d{1,5}))?(?:[/?]|$)/);
  const mongoHost = mongoAddress?.[1].replace(/[\[\]]/g, '') ?? '127.0.0.1';
  const mongoPort = Number(mongoAddress?.[2] ?? 27017);
  const checkMongo = !config.MONGO_URI || Boolean(mongoAddress);
  const [mongoUp, modelUp, expressUp, expoUp] = await Promise.all([
    checkMongo && mongoPort > 0 && mongoPort <= 65535 ? testPort(mongoHost, mongoPort) : false,
    testService('http://127.0.0.1:8000/openapi.json', /RedFlag Mobile Threat Defense API/),
    testService('http://127.0.0.1:7000/', /Welcome to the API server for RED FLAG/),
    testService('http://localhost:8081/', /\.bundle/),
  ]);
  if (checkMongo) {
    const portableMongo = process.platform === 'win32' && existsSync(join(backend, '.local/mongodb/bin/mongod.exe'));
    check(`MongoDB port ${mongoPort}`, mongoUp, portableMongo && mongoPort === 27017
      ? 'From Backend, run .\\.local\\mongodb\\bin\\mongod.exe --bind_ip 127.0.0.1 --port 27017 --dbpath .\\.local\\data.'
      : 'Start MongoDB Community Server and check the port in MONGO_URI.');
  } else {
    console.log('[INFO] MONGO_URI uses a custom address. Express checks the database connection when it starts.');
  }
  check('Python model on port 8000', modelUp, python
    ? `From Model, run ${python} -m uvicorn app:app --host 127.0.0.1 --port 8000.`
    : 'Complete the Python environment and model weights checks, then start the model on port 8000.');
  check('Express on port 7000', expressUp, `Start MongoDB, then run ${nodeCommand} server.js from Backend.`);
  check('Expo preview on port 8081', expoUp, hasNpm
    ? 'From Mobile-app, run npm run web and open http://localhost:8081/.'
    : `From Mobile-app, run ${nodeCommand} --dns-result-order=ipv4first node_modules/expo/bin/cli start --web --localhost --port 8081.`);

  console.log(missing ? `\n${missing} checks need attention. Run this checker again after fixing them.`
    : '\nLocal checks passed. Open http://localhost:8081/ and sign in with a Vercel account.');
  process.exitCode = missing ? 1 : 0;
}

main().catch((error) => {
  console.error(`Setup checker could not finish: ${error.code ?? error.name}.`);
  process.exitCode = 1;
});
