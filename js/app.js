const INDICE = "https://www.vatican.va/archive/cathechism_po/index_new/indice_po.html";
const main = document.querySelector("main");
const voltar = document.querySelector("#voltar");

const estado = {
  dados: null,
  fonte: localStorage.getItem("ced-fonte") || "m",
  lidos: new Set(lerLista("ced-lidos")),
  dias: new Set(lerLista("ced-dias")),
  nome: localStorage.getItem("ced-nome") || "",
  ultimo: localStorage.getItem("ced-ultimo") || "",
};

document.documentElement.dataset.fonte = estado.fonte;
marcarFonte();

function lerLista(chave) {
  try { return JSON.parse(localStorage.getItem(chave) || "[]"); }
  catch { return []; }
}
function salvar() {
  localStorage.setItem("ced-lidos", JSON.stringify([...estado.lidos]));
  localStorage.setItem("ced-dias", JSON.stringify([...estado.dias]));
  localStorage.setItem("ced-nome", estado.nome);
  localStorage.setItem("ced-ultimo", estado.ultimo);
}
function semAcento(texto) {
  return (texto || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
function faixa(mapa) {
  return mapa.de === mapa.ate ? `§ ${mapa.de}` : `§ ${mapa.de}–${mapa.ate}`;
}
function mapaPorId(id) {
  return estado.dados.mapas.find((m) => m.id === id);
}
function partePorId(id) {
  return estado.dados.partes.find((p) => p.id === id);
}
function mapasDaParte(id) {
  return estado.dados.mapas.filter((m) => m.parte === id);
}

function buscar(texto) {
  const q = texto.trim();
  if (!q) return [];
  if (/^\d+$/.test(q)) {
    const n = Number(q);
    return estado.dados.mapas
      .filter((m) => n >= m.de && n <= m.ate)
      .sort((a, b) => (a.ate - a.de) - (b.ate - b.de));
  }
  const alvo = semAcento(q);
  const termos = estado.dados.termos.filter((t) => semAcento(`${t.termo} ${t.definicao}`).includes(alvo));
  const mapas = estado.dados.mapas.filter((m) => {
    const duvidas = (m.duvidas || []).map((d) => `${d.p} ${d.r}`).join(" ");
    return semAcento(`${m.titulo} ${m.resumo} ${m.pontos.join(" ")} ${duvidas}`).includes(alvo);
  });
  return { mapas, termos };
}

function html(texto) {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function desenhar(aba, tituloVolta) {
  document.querySelectorAll(".baixo a").forEach((a) => {
    a.removeAttribute("aria-current");
    if (a.dataset.aba === aba) a.setAttribute("aria-current", "page");
  });
  voltar.hidden = !tituloVolta;
  voltar.onclick = () => history.back();
  main.focus();
}

function inicio() {
  desenhar("inicio");
  const ultimo = mapaPorId(estado.ultimo);
  const continuar = ultimo
    ? `<a class="cartao continuar" href="#/mapa/${ultimo.id}"><small>Continuar</small><strong>${html(ultimo.titulo)}</strong><span class="faixa">${faixa(ultimo)}</span></a>`
    : "";
  const dia = diaAtual();
  const mapaDia = mapaPorId(dia.mapa);
  const nDuvidas = estado.dados.mapas.reduce((n, m) => n + (m.duvidas?.length || 0), 0);
  const partes = estado.dados.partes.map((p) => {
    const n = mapasDaParte(p.id).length;
    return `<a class="item" href="#/parte/${p.id}"><strong>${html(p.titulo)}</strong><small>${html(p.frase)}</small><span class="faixa">${n} mapas · § ${p.de}–${p.ate}</span></a>`;
  }).join("");
  main.innerHTML = `
    <h1>O Catecismo, em mapas curtos</h1>
    <p class="olho">${estado.dados.mapas.length} mapas, ${nDuvidas} dúvidas e ${estado.dados.termos.length} termos. Do parágrafo 1 ao 2865. Cada mapa é explicação nossa. O texto oficial está no livro, no número indicado.</p>
    <form class="busca" id="form-busca">
      <input name="q" type="search" enterkeyhint="search" placeholder="Palavra ou número, como 1031" aria-label="Buscar">
      <button class="primario" type="submit">Buscar</button>
    </form>
    <a class="cartao continuar" href="#/mapa/${mapaDia.id}">
      <small>Hoje, dia ${dia.dia} de 30 · um pouco de Bíblia e uma oração</small>
      <strong>${html(mapaDia.titulo)}</strong>
      <span class="faixa">Bíblia: ${html(dia.leitura)}</span>
      <p>${html(dia.oracao)}</p>
    </a>
    <div class="acoes">
      <a class="secundario" href="#/plano">Plano do dia</a>
      <a class="secundario" href="#/duvidas">Dúvidas</a>
      <a class="secundario" href="#/dicionario">Dicionário</a>
    </div>
    ${continuar}
    <div class="lista">${partes}</div>`;
  ligarBusca();
}

function irParaBusca(texto) {
  const proximo = `#/busca/${encodeURIComponent(texto)}`;
  if (location.hash === proximo) telaBusca(texto);
  else location.hash = proximo;
}

function ligarBusca() {
  const form = main.querySelector("#form-busca");
  if (!form) return;
  form.onsubmit = (ev) => {
    ev.preventDefault();
    irParaBusca(ev.target.q.value.trim());
  };
}

function diaAtual() {
  return estado.dados.plano.find((d) => !estado.dias.has(d.dia)) || estado.dados.plano.at(-1);
}

function telaDuvidas() {
  desenhar("inicio", true);
  const blocos = [];
  for (const m of estado.dados.mapas) {
    for (const d of m.duvidas || []) {
      blocos.push(`<a class="item" href="#/mapa/${m.id}"><strong>${html(d.p)}</strong><small>${html(m.titulo)} · ${faixa(m)}</small></a>`);
    }
  }
  main.innerHTML = `<h1>Dúvidas respondidas</h1><p class="olho">${blocos.length} perguntas, cada uma ligada ao mapa e ao parágrafo.</p><div class="lista">${blocos.join("")}</div>`;
}

function telaMapas() {
  desenhar("mapas");
  const blocos = estado.dados.partes.map((p) => {
    const itens = mapasDaParte(p.id).map(linkMapa).join("");
    return `<section><h2>${html(p.titulo)}</h2><p class="meta">§ ${p.de}–${p.ate}</p><div class="lista">${itens}</div></section>`;
  }).join("");
  main.innerHTML = `<h1>Mapas</h1>${blocos}`;
}

function linkMapa(m) {
  const lido = estado.lidos.has(m.id) ? " · lido" : "";
  return `<a class="item" href="#/mapa/${m.id}"><strong>${html(m.titulo)}</strong><span class="faixa">${faixa(m)}${lido}</span></a>`;
}

function telaParte(id) {
  const parte = partePorId(id);
  if (!parte) return naoAchei();
  desenhar("mapas", true);
  const itens = mapasDaParte(id).map(linkMapa).join("");
  main.innerHTML = `<h1>${html(parte.titulo)}</h1><p class="olho">${html(parte.frase)} · § ${parte.de}–${parte.ate}</p><div class="lista">${itens}</div>`;
}

function telaMapa(id) {
  const m = mapaPorId(id);
  if (!m) return naoAchei();
  estado.ultimo = id;
  salvar();
  desenhar("mapas", true);
  const lido = estado.lidos.has(id);
  const duvidas = (m.duvidas || []).map((d) => `
    <details>
      <summary>${html(d.p)}</summary>
      <p>${html(d.r)}</p>
    </details>`).join("");
  main.innerHTML = `
    <p class="meta">${html(partePorId(m.parte).titulo)}</p>
    <h1>${html(m.titulo)}</h1>
    <p class="faixa">${faixa(m)}</p>
    <p>${html(m.resumo)}</p>
    <ul class="pontos">${m.pontos.map((p) => `<li>${html(p)}</li>`).join("")}</ul>
    ${duvidas}
    <p class="aviso">Explicação de estudo, em palavras nossas. O texto do Catecismo está no livro, nesta faixa de parágrafos.</p>
    <div class="acoes">
      <button class="primario" id="ler" type="button">${lido ? "Lido" : "Marcar como lido"}</button>
      <a class="secundario" href="${INDICE}" target="_blank" rel="noopener">Conferir no índice do Vaticano</a>
    </div>`;
  main.querySelector("#ler").onclick = () => {
    if (estado.lidos.has(id)) estado.lidos.delete(id);
    else estado.lidos.add(id);
    salvar();
    telaMapa(id);
  };
  for (const det of main.querySelectorAll("details")) {
    det.querySelector("summary").setAttribute("aria-expanded", "false");
    det.addEventListener("toggle", () => {
      det.querySelector("summary").setAttribute("aria-expanded", det.open ? "true" : "false");
    });
  }
}

function telaBusca(q) {
  desenhar("inicio", true);
  const texto = q || "";
  const achou = buscar(texto);
  let miolo = `<p class="vazio">Digite uma palavra ou um número de parágrafo.</p>`;
  if (texto && Array.isArray(achou)) {
    miolo = achou.length
      ? `<div class="lista">${achou.map(linkMapa).join("")}</div>`
      : `<p class="vazio">Nenhum mapa cobre o parágrafo ${html(texto)}.</p>`;
  } else if (texto) {
    const mapas = achou.mapas.map(linkMapa).join("");
    const termos = achou.termos.map((t) => `
      <a class="termo" href="#/mapa/${t.mapa}"><strong>${html(t.termo)}</strong><small>${html(t.definicao)}</small></a>`).join("");
    miolo = `
      <h2>Mapas</h2>
      ${mapas || `<p class="vazio">Nenhum mapa com “${html(texto)}”.</p>`}
      <h2>Dicionário</h2>
      <div class="lista">${termos || `<p class="vazio">Nenhum termo.</p>`}</div>`;
  }
  main.innerHTML = `
    <h1>Busca</h1>
    <form class="busca" id="form-busca">
      <input name="q" type="search" value="${html(texto)}" aria-label="Buscar">
      <button class="primario" type="submit">Buscar</button>
    </form>
    ${miolo}`;
  ligarBusca();
}

function telaPlano() {
  desenhar("plano");
  const hoje = diaAtual();
  const dias = estado.dados.plano.map((d) => {
    const m = mapaPorId(d.mapa);
    const feito = estado.dias.has(d.dia) ? " · feito" : "";
    const marca = d.dia === hoje.dia ? " · de hoje" : "";
    return `<article class="dia"><a href="#/mapa/${m.id}"><strong>Dia ${d.dia}. ${html(m.titulo)}</strong><small>${html(d.leitura)}${feito}${marca}</small></a><p>${html(d.oracao)}</p><button class="secundario" type="button" data-dia="${d.dia}">${estado.dias.has(d.dia) ? "Desmarcar" : "Marcar este dia"}</button></article>`;
  }).join("");
  main.innerHTML = `<h1>Plano de 30 dias</h1><p class="olho">Um mapa, uma leitura e uma oração. O dia de hoje é o primeiro que ainda não foi marcado.</p>${dias}`;
  main.querySelectorAll("[data-dia]").forEach((b) => {
    b.onclick = () => {
      const n = Number(b.dataset.dia);
      if (estado.dias.has(n)) estado.dias.delete(n);
      else estado.dias.add(n);
      salvar();
      telaPlano();
    };
  });
}

function telaDicionario() {
  desenhar("dicionario");
  const termos = [...estado.dados.termos].sort((a, b) => a.termo.localeCompare(b.termo, "pt"));
  main.innerHTML = `
    <h1>Dicionário</h1>
    <form class="busca"><input id="filtro" type="search" placeholder="Filtrar termo" aria-label="Filtrar o dicionário"></form>
    <div class="lista" id="termos">${termos.map(cartaoTermo).join("")}</div>`;
  const caixa = main.querySelector("#termos");
  main.querySelector("#filtro").oninput = (ev) => {
    const alvo = semAcento(ev.target.value);
    const visiveis = termos.filter((t) => semAcento(`${t.termo} ${t.definicao}`).includes(alvo));
    caixa.innerHTML = visiveis.map(cartaoTermo).join("") || `<p class="vazio">Nenhum termo.</p>`;
  };
}
function cartaoTermo(t) {
  return `<a class="termo" href="#/mapa/${t.mapa}"><strong>${html(t.termo)}</strong><small>${html(t.definicao)}</small></a>`;
}

function telaEu() {
  desenhar("eu");
  const total = estado.dados.mapas.length;
  const lidos = estado.lidos.size;
  const pct = Math.round((lidos / total) * 100);
  const pronto = lidos >= total;
  main.innerHTML = `
    <h1>O seu estudo</h1>
    <label class="campo">Seu nome
      <input id="nome" value="${html(estado.nome)}" autocomplete="name" placeholder="Como deve aparecer no registro">
    </label>
    <p>${lidos} de ${total} mapas lidos</p>
    <div class="barra" aria-hidden="true"><span style="width:${pct}%"></span></div>
    <p class="olho">${pct}%</p>
    <div class="acoes nao-imprime">
      <button class="primario" id="cert" type="button" ${pronto ? "" : "disabled"}>Gerar registro de conclusão</button>
    </div>
    ${pronto ? "" : `<p class="aviso">O registro abre quando os ${total} mapas estiverem marcados como lidos. É um lembrete pessoal de estudo, não um documento da Igreja.</p>`}
    <section class="cartao nao-imprime">
      <h2>Na tela do celular</h2>
      <p>No navegador, use o menu de compartilhar ou “Adicionar à tela inicial”. Depois da primeira visita, os mapas continuam abrindo sem internet.</p>
    </section>
    <section id="folha" hidden></section>`;
  main.querySelector("#nome").onchange = (ev) => {
    estado.nome = ev.target.value.trim();
    salvar();
  };
  const botao = main.querySelector("#cert");
  if (botao) botao.onclick = () => certificado();
}

function certificado() {
  const nome = estado.nome || "Estudante";
  const data = new Date().toLocaleDateString("pt-BR");
  main.innerHTML = `
    <article class="certificado" id="certificado">
      <p>Catecismo em detalhes</p>
      <h2>${html(nome)}</h2>
      <p>concluiu os ${estado.dados.mapas.length} mapas de estudo do Catecismo da Igreja Católica, do parágrafo 1 ao 2865.</p>
      <p>${data}</p>
      <p class="aviso">Registro pessoal de leitura. Não é diploma, certificado eclesiástico nem documento da Igreja.</p>
    </article>
    <div class="acoes nao-imprime">
      <button class="primario" id="imprimir" type="button">Imprimir ou salvar em PDF</button>
      <button class="secundario" id="voltar-eu" type="button">Voltar</button>
    </div>`;
  desenhar("eu", true);
  main.querySelector("#imprimir").onclick = () => window.print();
  main.querySelector("#voltar-eu").onclick = () => { location.hash = "#/eu"; };
}

function naoAchei() {
  desenhar("inicio", true);
  main.innerHTML = `<h1>Não encontrado</h1><p><a href="#/">Voltar ao início</a></p>`;
}

function rota() {
  const hash = decodeURIComponent(location.hash || "#/");
  const [caminho, arg] = hash.replace(/^#\/?/, "").split("/");
  if (!estado.dados) return;
  if (!caminho) return inicio();
  if (caminho === "mapas") return telaMapas();
  if (caminho === "parte") return telaParte(arg);
  if (caminho === "mapa") return telaMapa(arg);
  if (caminho === "plano") return telaPlano();
  if (caminho === "dicionario") return telaDicionario();
  if (caminho === "duvidas") return telaDuvidas();
  if (caminho === "eu") return telaEu();
  if (caminho === "busca") return telaBusca(arg || "");
  naoAchei();
}

function marcarFonte() {
  document.querySelectorAll(".letras button").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.fonte === estado.fonte ? "true" : "false");
  });
}
document.querySelectorAll(".letras button").forEach((b) => {
  b.onclick = () => {
    estado.fonte = b.dataset.fonte;
    document.documentElement.dataset.fonte = estado.fonte;
    localStorage.setItem("ced-fonte", estado.fonte);
    marcarFonte();
  };
});

async function iniciar() {
  main.innerHTML = `<p class="olho">Abrindo os mapas…</p>`;
  try {
    const resp = await fetch("/data/conteudo.json");
    if (!resp.ok) throw new Error(String(resp.status));
    estado.dados = await resp.json();
  } catch {
    main.innerHTML = `<h1>Não foi possível abrir os mapas</h1><p>Confira a conexão e atualize a página.</p>`;
    return;
  }
  window.addEventListener("hashchange", rota);
  rota();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
}
iniciar();
