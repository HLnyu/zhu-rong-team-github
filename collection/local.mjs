import { createServer } from 'node:http';
import { createReadStream, promises as fs } from 'node:fs';
import { Readable } from 'node:stream';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import worker from './worker.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const assets = join(project, 'dist');
export async function createLocalEnvironment(directory) {
  const preview = resolve(directory || join(project, '.collection-local'));
  await fs.mkdir(preview, { recursive: true });
  const db = new DatabaseSync(join(preview, 'submissions.sqlite'));
  db.exec(await fs.readFile(new URL('./migrations/0001_submissions.sql', import.meta.url), 'utf8'));
  const keyPath = join(preview, 'admin-key.txt');
  try {
    await fs.writeFile(keyPath, randomBytes(32).toString('hex') + '\n', { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  const token = (await fs.readFile(keyPath, 'utf8')).trim();
  const fileTypes = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif'
  };

  const objectFile = key => join(preview, 'objects', createHash('sha256').update(key).digest('hex'));
  async function objectSize(key) {
    try {
      return (await fs.stat(objectFile(key))).size;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return null;
    }
  }

  const env = {
    LOCAL_PREVIEW: true,
    COLLECTION_ADMIN_TOKEN: token,
    COLLECTION_DB: {
      prepare(query) {
        const statement = db.prepare(query);
        const prepared = (...args) => ({
          bind: prepared,
          first: async () => statement.get(...args) || null,
          all: async () => ({ results: statement.all(...args) }),
          run: async () => ({ meta: { changes: statement.run(...args).changes } })
        });
        return prepared();
      }
    },
    COLLECTION_FILES: {
      async put(key, file) {
        const path = objectFile(key);
        await fs.mkdir(dirname(path), { recursive: true });
        await fs.writeFile(path, new Uint8Array(await file.arrayBuffer()), { flag: 'wx' });
      },
      async get(key) {
        const size = await objectSize(key);
        if (size === null) return null;
        const path = objectFile(key);
        return { body: Readable.toWeb(createReadStream(path)), size, arrayBuffer: async () => {
          const bytes = await fs.readFile(path);
          return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        } };
      },
      async head(key) {
        const size = await objectSize(key);
        return size === null ? null : { size };
      },
      async delete(keys) {
        await Promise.all(keys.map(key => fs.rm(objectFile(key), { force: true })));
      }
    },
    ASSETS: {
      async fetch(request) {
        try {
          const url = new URL(request.url);
          let file = resolve(assets, '.' + decodeURIComponent(url.pathname));
          if (file !== assets && !file.startsWith(assets + sep)) return new Response('Not found', { status: 404 });
          if ((await fs.stat(file)).isDirectory()) file = join(file, 'index.html');
          if (!(await fs.stat(file)).isFile()) return new Response('Not found', { status: 404 });
          const body = request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file));
          return new Response(body, { headers: {
            'Content-Type': fileTypes[extname(file)] || 'application/octet-stream'
          } });
        } catch {
          return new Response('Not found', { status: 404 });
        }
      }
    }
  };

  return { env, keyPath, close: () => db.close() };
}

async function start() {
const { env, keyPath, close } = await createLocalEnvironment(process.env.COLLECTION_LOCAL_DATA);
  const port = Number(process.env.COLLECTION_PORT || 4174);
  const host = '127.0.0.1';
  const server = createServer(async (incoming, outgoing) => {
    try {
      const request = new Request(new URL(incoming.url, 'http://' + host + ':' + port), {
        method: incoming.method, headers: incoming.headers,
        ...(['GET', 'HEAD'].includes(incoming.method) ? {} : {
          body: Readable.toWeb(incoming), duplex: 'half'
        })
      });
      const response = await worker.fetch(request, env);
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
      else outgoing.end();
    } catch {
      if (!outgoing.headersSent) outgoing.writeHead(500);
      outgoing.end('Local preview error');
    }
  });
  server.listen(port, host, () => {
    console.log('Local: http://' + host + ':' + port + '/collection/index.html');
    console.log('Admin: http://' + host + ':' + port + '/collection/admin.html');
    console.log('Local admin token file: ' + keyPath);
  });
  server.on('close', close);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await start();
