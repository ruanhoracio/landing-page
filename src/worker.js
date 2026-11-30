// Os arquivos estáticos da Cloudflare ignoram o cabeçalho Range e sempre devolvem o
// arquivo inteiro. O Safari (Mac e iPhone) não toca vídeo assim, então os pedidos a
// /videos/* passam por aqui e recebem só o pedaço pedido (206 Partial Content).
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const range = request.headers.get("Range");
    if (!url.pathname.startsWith("/videos/")) return env.ASSETS.fetch(request);

    const asset = await env.ASSETS.fetch(new Request(url, { method: "GET" }));
    if (!asset.ok || !range) return withRanges(asset);

    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (m[1] === "" && m[2] === "")) return withRanges(asset);
    // lido de dentro do Worker, o arquivo vem sem Content-Length: o tamanho sai do próprio conteúdo
    const bytes = new Uint8Array(await asset.arrayBuffer());
    const size = bytes.byteLength;

    let start, end;
    if (m[1] === "") {
      // sufixo: os últimos N bytes
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    } else {
      start = Number(m[1]);
      end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }

    const length = end - start + 1;
    const headers = new Headers(asset.headers);
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(length));
    headers.set("Accept-Ranges", "bytes");
    headers.delete("Content-Encoding");
    return new Response(request.method === "HEAD" ? null : bytes.subarray(start, end + 1), { status: 206, headers });
  },
};

function withRanges(response) {
  const r = new Response(response.body, response);
  if (r.ok) r.headers.set("Accept-Ranges", "bytes");
  return r;
}

