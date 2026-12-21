import { createServer } from "node:http";
const posts = Array.from({ length: 25 }, (_, i) => ({
  id: i + 1,
  userId: 1,
  title: "Post title " + (i + 1),
  body: "quia et suscipit",
}));
const comments = Array.from({ length: 5 }, (_, i) => ({
  id: i + 1,
  name: "Author",
  email: "author@example.org",
  body: "Comment " + i,
}));
let disconnect = true;
createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, "http://localhost");
  res.setHeader("Content-Type", "application/json");
  if (pathname === "/posts") {
    const offset = Number(searchParams.get("_start"));
    return res.end(
      JSON.stringify(
        posts.slice(offset, offset + Number(searchParams.get("_limit"))),
      ),
    );
  }
  if (pathname === "/posts/2") {
    if (disconnect) {
      disconnect = false;
      return req.socket.destroy();
    }
    return res.end(JSON.stringify(posts[1]));
  }
  if (pathname === "/posts/1") return res.end(JSON.stringify(posts[0]));
  if (pathname === "/posts/1/comments") {
    if (req.method === "GET") return res.end(JSON.stringify(comments));
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const data = JSON.parse(raw);
    if (
      req.method === "POST" &&
      data.name &&
      data.email &&
      data.body &&
      data.body !== "fail"
    ) {
      res.writeHead(201);
      return res.end(JSON.stringify({ ...data, id: 501 }));
    }
    res.writeHead(500);
    return res.end();
  }
  res.writeHead(404);
  res.end("{}");
}).listen(3217, "127.0.0.1");
