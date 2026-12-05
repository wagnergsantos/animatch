import { spawnSync } from 'node:child_process';
import process from 'node:process';

const HEALTH_URL = 'http://127.0.0.1:54321/auth/v1/health';
const HEALTH_TIMEOUT_MS = 1500;

async function isSupabaseRunning() {
  try {
    const res = await fetch(HEALTH_URL, {
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function runSupabase(args) {
  const isWindows = process.platform === 'win32';
  const command = isWindows ? 'wsl' : 'supabase';
  const commandArgs = isWindows
    ? ['--cd', process.cwd(), '--', 'supabase', ...args]
    : args;

  const result = spawnSync(command, commandArgs, { stdio: 'inherit' });

  if (result.error) {
    console.error(`[supabase] Falha ao executar ${command}:`, result.error.message);
    return 1;
  }

  return result.status ?? 1;
}

async function main() {
  const cliArgs = process.argv.slice(2);

  if (cliArgs.length > 0 && cliArgs[0] !== 'ensure') {
    process.exit(runSupabase(cliArgs));
  }

  if (await isSupabaseRunning()) {
    console.log('[supabase] Stack local já ativa em http://127.0.0.1:54321');
    return;
  }

  console.log('[supabase] Iniciando stack local via WSL...');
  const exitCode = runSupabase(['start']);
  if (exitCode !== 0) {
    console.error('[supabase] Não foi possível iniciar o Supabase local. Use "npm run dev:web" para rodar só o frontend.');
    process.exit(exitCode);
  }
}

await main();
