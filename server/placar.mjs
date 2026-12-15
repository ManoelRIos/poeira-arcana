/* Poeira Arcana — servidor de placar online (exemplo, sem dependências).
   Rodar:  node server/placar.mjs        (porta 8787; mude com PORT=...)
   No jogo: abra com ?placar=https://seu-servidor/placar  (fica salvo no navegador)
   Atenção: qualquer pessoa pode enviar pontuações para um endpoint público. Para um placar sério,
   valide no servidor (por exemplo, exigindo login) ou aceite que é um placar entre amigos. */
import http from 'node:http';
import fs from 'node:fs';

const PORT = +process.env.PORT || 8787, FILE = process.env.ARQUIVO || 'placar.json', MAX = 500;
const HEROIS = ['mage', 'barbarian', 'rogue', 'knight'], MODOS = ['arena', 'exped', 'front'];
let lista = []; try { lista = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { }
const limite = new Map(); // ip -> [horários]
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const ordenar = () => lista.sort((a, b) => b.onda - a.onda || b.pontos - a.pontos);

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (!req.url.startsWith('/placar')) { res.writeHead(404); return res.end(); }
  if (req.method === 'GET') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(lista.slice(0, 50))); }
  if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
  const ip = req.socket.remoteAddress || '?', agora = Date.now(), h = (limite.get(ip) || []).filter(t => agora - t < 600000);
  if (h.length >= 30) { res.writeHead(429); return res.end(); } h.push(agora); limite.set(ip, h);
  let corpo = ''; req.on('data', c => { corpo += c; if (corpo.length > 2048) req.destroy(); });
  req.on('end', () => {
    let d; try { d = JSON.parse(corpo); } catch { res.writeHead(400); return res.end(); }
    const nome = String(d.nome || 'Jogador').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 14) || 'Jogador';
    if (!HEROIS.includes(d.heroi) || !int(d.onda, 0, 999) || !int(d.pontos, 0, 1e8) || !int(d.combos, 0, 1e6) || !/^\d{4}-\d{2}-\d{2}$/.test(d.data || '')) { res.writeHead(400); return res.end(); }
    lista.push({ nome, heroi: d.heroi, onda: d.onda, pontos: d.pontos, combos: d.combos, data: d.data, diario: !!d.diario, modo: MODOS.includes(d.modo) ? d.modo : 'arena', vitoria: !!d.vitoria });
    ordenar(); lista = lista.slice(0, MAX); fs.writeFile(FILE, JSON.stringify(lista), () => { });
    res.writeHead(201, { 'Content-Type': 'application/json' }); res.end('{"ok":true}');
  });
}).listen(PORT, () => console.log(`Placar em http://localhost:${PORT}/placar`));
