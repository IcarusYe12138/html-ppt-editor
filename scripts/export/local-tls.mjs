#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function certDir() {
  return path.join(os.homedir(), '.cache', 'html-ppt-kit', 'local-tls');
}

function validPair(certPath, keyPath) {
  return existsSync(certPath) && existsSync(keyPath);
}

export function ensureLocalTls() {
  const dir = certDir();
  mkdirSync(dir, { recursive: true });
  const certPath = path.join(dir, 'localhost-cert.pem');
  const keyPath = path.join(dir, 'localhost-key.pem');
  if (!validPair(certPath, keyPath)) {
    let generated = false;
    try {
      execFileSync(process.env.MKCERT_BIN || 'mkcert', [
        '-cert-file', certPath, '-key-file', keyPath, 'localhost', '127.0.0.1',
      ], { stdio: 'ignore' });
      generated = true;
    } catch (error) {}
    if (!generated) {
      const openssl = process.env.OPENSSL_BIN || 'openssl';
      execFileSync(openssl, [
        'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', '365',
        '-keyout', keyPath, '-out', certPath,
        '-subj', '/CN=localhost',
        '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1',
        '-addext', 'basicConstraints=critical,CA:FALSE',
        '-addext', 'keyUsage=critical,digitalSignature,keyEncipherment',
        '-addext', 'extendedKeyUsage=serverAuth',
      ], { stdio: 'ignore' });
    }
  }
  return {
    cert: readFileSync(certPath),
    key: readFileSync(keyPath),
    certPath,
    keyPath,
  };
}

export function protocolFromArgs(args = process.argv.slice(2)) {
  const inline = args.find((arg) => arg.startsWith('--protocol='));
  if (inline) return inline.slice('--protocol='.length).toLowerCase();
  const index = args.indexOf('--protocol');
  if (index >= 0 && args[index + 1]) return String(args[index + 1]).toLowerCase();
  if (args.includes('--http')) return 'http';
  return 'https';
}
