import { createServer } from 'node:http';
import { SMTPServer } from 'smtp-server';
const mailbox = new Map();
new SMTPServer({
    authOptional: true,
    disabledCommands: ['STARTTLS', 'AUTH'],
    onData(stream, session, done) {
        let raw = '';
        stream.on('data', (chunk) => (raw += chunk));
        stream.on('end', () => {
            const token = raw.replace(/=\r?\n/g, '').match(/#confirm=(?:3D)?([a-f0-9]{64})/i)?.[1];
            mailbox.set(session.envelope.rcptTo[0].address, token);
            done();
        });
    },
}).listen(3218, '127.0.0.1');
createServer((req, res) => res.end(mailbox.get(req.url.slice(6)))).listen(3219, '127.0.0.1');
