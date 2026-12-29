import tls from 'node:tls';

function quoteImapString(val: string): string {
  return `"${String(val || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function formatMimeHeader(name: string, value: string): string {
  return `${name}: ${String(value || '').replace(/\r?\n/g, ' ').trim()}`;
}

export function buildRawMimeMessage(params: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  messageId?: string;
  text: string;
  html: string;
}): string {
  const boundary = `----=_CodesNStack_${Date.now().toString(36)}`;
  const dateHeader = new Date().toUTCString();
  const headers = [
    formatMimeHeader('From', params.from),
    formatMimeHeader('To', params.to),
    params.replyTo ? formatMimeHeader('Reply-To', params.replyTo) : '',
    formatMimeHeader('Subject', params.subject),
    formatMimeHeader('Date', dateHeader),
    params.messageId ? formatMimeHeader('Message-ID', params.messageId) : '',
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ]
    .filter(Boolean)
    .join('\r\n');

  const body = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.text.replace(/\r?\n/g, '\r\n'),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.html.replace(/\r?\n/g, '\r\n'),
    '',
    `--${boundary}--`,
    '',
  ].join('\r\n');

  return `${headers}\r\n\r\n${body}`;
}

/**
 * Minimal zero-dependency IMAP APPEND helper for Hostinger (imap.hostinger.com:993).
 * Saves sent emails directly into the Sent mailbox instead of BCC'ing into Inbox.
 */
export async function appendToHostingerSent(rawMime: string): Promise<{ saved: boolean; folder?: string; error?: string }> {
  const host = (process.env.IMAP_HOST || 'imap.hostinger.com').trim();
  const port = Number(process.env.IMAP_PORT || 993);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  if (!user || !pass) {
    return { saved: false, error: 'Missing SMTP_USER/SMTP_PASS' };
  }

  const candidates = (process.env.IMAP_SENT_FOLDER || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const folders = candidates.length ? candidates : ['INBOX.Sent', 'Sent', 'Sent Items'];
  const messageBuf = Buffer.from(rawMime, 'utf8');

  return await new Promise((resolve) => {
    let settled = false;
    const finish = (result: { saved: boolean; folder?: string; error?: string }) => {
      if (settled) return;
      settled = true;
      try {
        socket.end();
        socket.destroy();
      } catch {
        // ignore
      }
      resolve(result);
    };

    const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: true });
    socket.setTimeout(8000, () => finish({ saved: false, error: 'IMAP timeout' }));

    let buffer = '';
    let step = 'greeting';
    let folderIdx = 0;
    let tagSeq = 0;
    let activeTag = '';

    const send = (cmd: string) => {
      tagSeq += 1;
      activeTag = `A${tagSeq}`;
      socket.write(`${activeTag} ${cmd}\r\n`);
    };

    const tryNextFolder = () => {
      if (folderIdx >= folders.length) {
        send('LOGOUT');
        return finish({ saved: false, error: 'No writable Sent folder accepted APPEND' });
      }
      const folder = folders[folderIdx];
      step = 'append_wait_plus';
      send(`APPEND ${quoteImapString(folder)} (\\Seen) {${messageBuf.length}}`);
    };

    socket.on('error', (err) => finish({ saved: false, error: err?.message || 'IMAP socket error' }));

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');

      if (step === 'greeting' && buffer.includes('\r\n')) {
        buffer = '';
        step = 'login';
        send(`LOGIN ${quoteImapString(user)} ${quoteImapString(pass)}`);
        return;
      }

      if (step === 'login' && buffer.includes(`${activeTag} `)) {
        const line = buffer;
        buffer = '';
        if (line.includes(`${activeTag} OK`)) {
          tryNextFolder();
        } else {
          finish({ saved: false, error: 'IMAP LOGIN rejected' });
        }
        return;
      }

      if (step === 'append_wait_plus') {
        if (buffer.includes('+') || buffer.includes('\r\n')) {
          if (buffer.trimStart().startsWith('+')) {
            buffer = '';
            step = 'append_done';
            socket.write(messageBuf);
            socket.write('\r\n');
            return;
          }
          if (buffer.includes(`${activeTag} `)) {
            buffer = '';
            folderIdx += 1;
            tryNextFolder();
          }
        }
        return;
      }

      if (step === 'append_done' && buffer.includes(`${activeTag} `)) {
        const line = buffer;
        buffer = '';
        if (line.includes(`${activeTag} OK`)) {
          const savedFolder = folders[folderIdx];
          send('LOGOUT');
          finish({ saved: true, folder: savedFolder });
        } else {
          folderIdx += 1;
          tryNextFolder();
        }
      }
    });
  });
}
