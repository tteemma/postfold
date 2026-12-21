import { createServer } from 'node:http';
const posts = Array.from({ length: 25 }, (_, i) => ({
    id: i + 1,
    userId: 1,
    title: 'Post title ' + (i + 1),
    body: 'quia et suscipit',
}));
const comments = Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    name: 'Author',
    email: 'author@example.org',
    body: 'Comment ' + i,
}));
const avatars = new Map();
let disconnect = true;
let unavailable = true;
const slowComments = Promise.withResolvers();
createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname.replace(/^\/run-\d+\//, '/');
    const { searchParams } = url;
    if (/^\/fixtures\/avatars\/\d+\/[a-f0-9]{32}\.webp$/.test(pathname)) {
        if (req.method === 'PUT') {
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            avatars.set(pathname, Buffer.concat(chunks));
            return res.end();
        }
        if (req.method === 'DELETE') {
            avatars.delete(pathname);
            res.writeHead(204);
            return res.end();
        }
        const image = avatars.get(pathname);
        if (!image) {
            res.writeHead(404);
            return res.end();
        }
        res.setHeader('Content-Type', 'image/webp');
        return res.end(image);
    }
    if (/^\/fixtures\/covers\/\d+\.webp$/.test(pathname)) {
        res.setHeader('Content-Type', 'image/webp');
        return res.end(Buffer.from('UklGRioAAABXRUJQVlA4IB4AAABwAQCdASoEAAMAAUAmJZwCdAFAAAD+89ra4GRZAAA=', 'base64'));
    }
    res.setHeader('Content-Type', 'application/json');
    if (pathname === '/posts') {
        if (!searchParams.has('_limit')) return res.end(JSON.stringify(posts));
        const offset = Number(searchParams.get('_start'));
        return res.end(JSON.stringify(posts.slice(offset, offset + Number(searchParams.get('_limit')))));
    }
    if (pathname === '/posts/2') {
        if (disconnect) {
            disconnect = false;
            return req.socket.destroy();
        }
        return res.end(JSON.stringify(posts[1]));
    }
    const match = /^\/posts\/([1-9]\d*)$/.exec(pathname);
    if (match && posts[Number(match[1]) - 1]) return res.end(JSON.stringify(posts[Number(match[1]) - 1]));
    if (pathname === '/release-comments') {
        slowComments.resolve();
        return res.end('{}');
    }
    if (pathname === '/posts/7/comments') {
        await slowComments.promise;
        return res.end(JSON.stringify(comments));
    }
    if (pathname === '/posts/3/comments') {
        if (unavailable) {
            unavailable = false;
            res.writeHead(503);
            return res.end();
        }
        return res.end('[]');
    }
    if (/^\/posts\/[145689]\/comments$/.test(pathname)) {
        if (req.method === 'GET') return res.end(JSON.stringify(comments));
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const data = JSON.parse(raw);
        if (req.method === 'POST' && data.name && data.email && data.body && data.body !== 'fail') {
            res.writeHead(201);
            return res.end(JSON.stringify({ ...data, id: 501 }));
        }
        res.writeHead(500);
        return res.end();
    }
    res.writeHead(404);
    res.end('{}');
}).listen(3217, '127.0.0.1');
