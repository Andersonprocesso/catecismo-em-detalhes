import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
const data = JSON.parse(readFileSync(join(raiz, "data", "conteudo.json"), "utf8"));
const erros = [];

const partes = new Map(data.partes.map((p) => [p.id, p]));
const ids = data.mapas.map((m) => m.id);
const vistos = new Set();
for (const id of ids) {
  if (vistos.has(id)) erros.push(`id repetido: ${id}`);
  vistos.add(id);
}

for (const m of data.mapas) {
  const parte = partes.get(m.parte);
  if (!parte) erros.push(`${m.id}: parte inexistente`);
  if (!(m.de <= m.ate)) erros.push(`${m.id}: faixa invertida`);
  if (parte && (m.de < parte.de || m.ate > parte.ate)) erros.push(`${m.id}: fora da parte`);
  if (!m.resumo || m.resumo.length < 40) erros.push(`${m.id}: resumo curto`);
  if (!Array.isArray(m.pontos) || m.pontos.length !== 3) erros.push(`${m.id}: precisa de 3 pontos`);
  for (const d of m.duvidas || []) {
    if (!d.p || !d.r || d.r.length < 40) erros.push(`${m.id}: dúvida fraca`);
  }
}

const duvidas = data.mapas.reduce((n, m) => n + (m.duvidas?.length || 0), 0);
if (data.mapas.length !== 131) erros.push(`mapas: ${data.mapas.length}, esperado 131`);
if (duvidas < 121) erros.push(`dúvidas: ${duvidas}, mínimo 121`);
if (data.plano.length !== 30) erros.push(`plano: ${data.plano.length}`);
if (!data.plano.every((d) => d.leitura && d.oracao)) erros.push("plano sem bíblia ou oração");
for (const dia of data.plano) {
  if (!vistos.has(dia.mapa)) erros.push(`plano dia ${dia.dia}: mapa ${dia.mapa}`);
}
if (data.termos.length !== 214) erros.push(`termos: ${data.termos.length}, esperado 214`);
for (const t of data.termos) {
  if (!vistos.has(t.mapa)) erros.push(`termo ${t.termo}: mapa ${t.mapa}`);
  if (!t.definicao || t.definicao.length < 40) erros.push(`termo ${t.termo}: definição curta`);
}

const proibidas = [
  "catecismo vivo",
  "mercado pago",
  "essencialmente diferente da adoração",
  "nem neste mundo nem no outro",
  "precisa do novo nascimento",
];
const blob = JSON.stringify(data).toLowerCase();
for (const frase of proibidas) {
  if (blob.includes(frase)) erros.push(`texto proibido: ${frase}`);
}

if (erros.length) {
  console.error(erros.join("\n"));
  process.exit(1);
}

console.log(`mapas ${data.mapas.length}`);
console.log(`dúvidas ${duvidas}`);
console.log(`termos ${data.termos.length}`);
console.log(`plano ${data.plano.length}`);
console.log("ok");
