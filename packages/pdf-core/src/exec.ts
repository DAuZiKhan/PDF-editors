import { spawn } from 'node:child_process';

export interface RunResult {
  stdout: Buffer;
  stderr: Buffer;
  code: number;
}

export class BinaryNotFoundError extends Error {
  constructor(public readonly bin: string) {
    super(`required binary not found on PATH: ${bin}`);
    this.name = 'BinaryNotFoundError';
  }
}

export class ProcessError extends Error {
  constructor(
    message: string,
    public readonly bin: string,
    public readonly code: number,
    public readonly stderr: string,
  ) {
    super(message);
    this.name = 'ProcessError';
  }
}

/**
 * Run a child process with strict argument allow-listing handled by the caller.
 * Args are passed as an array — never interpolated into a shell — and stdin
 * is closed immediately. Output is collected to memory; pass `maxBytes` to
 * cap it.
 */
export async function run(
  bin: string,
  args: readonly string[],
  opts: { timeoutMs?: number; cwd?: string; maxBytes?: number; input?: Buffer } = {},
): Promise<RunResult> {
  const timeoutMs = opts.timeoutMs ?? 120_000;
  const maxBytes = opts.maxBytes ?? 256 * 1024 * 1024;
  return await new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: opts.cwd, stdio: ['pipe', 'pipe', 'pipe'] });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    let outBytes = 0;
    let errBytes = 0;
    let killed = false;
    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
    }, timeoutMs);

    child.on('error', (e: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      if (e.code === 'ENOENT') return reject(new BinaryNotFoundError(bin));
      reject(e);
    });
    child.stdout.on('data', (c: Buffer) => {
      outBytes += c.length;
      if (outBytes > maxBytes) {
        killed = true;
        child.kill('SIGKILL');
        return;
      }
      out.push(c);
    });
    child.stderr.on('data', (c: Buffer) => {
      errBytes += c.length;
      if (errBytes > maxBytes) {
        killed = true;
        child.kill('SIGKILL');
        return;
      }
      err.push(c);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (killed) {
        return reject(new ProcessError(`${bin} killed (timeout or output overflow)`, bin, -1, Buffer.concat(err).toString()));
      }
      const exit = code ?? (signal ? -1 : 0);
      if (exit !== 0) {
        return reject(
          new ProcessError(`${bin} exited ${exit}`, bin, exit, Buffer.concat(err).toString()),
        );
      }
      resolve({ stdout: Buffer.concat(out), stderr: Buffer.concat(err), code: exit });
    });

    if (opts.input) {
      child.stdin.end(opts.input);
    } else {
      child.stdin.end();
    }
  });
}

/** Returns true if `bin` resolves on PATH without invoking it. */
export async function which(bin: string): Promise<boolean> {
  try {
    await run('sh', ['-c', `command -v ${escapeShellArg(bin)} >/dev/null 2>&1`], { timeoutMs: 5000 });
    return true;
  } catch {
    return false;
  }
}

function escapeShellArg(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}
