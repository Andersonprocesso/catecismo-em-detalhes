import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
const ler = (nome) => JSON.parse(readFileSync(join(raiz, "data", nome), "utf8"));

const mapasLista = ler("mapas-lista.json");
const termosLista = ler("termos-214.json");
const fatias = [...ler("fatia-a.json"), ...ler("fatia-b.json"), ...ler("fatia-c.json")];
const definicoes = new Map(ler("definicoes.json").map((d) => [d.id, d.definicao]));
const porId = new Map(fatias.map((f) => [f.id, f]));

const partes = [
  { id: "prologo", titulo: "Prólogo", frase: "Como o Catecismo se organiza", de: 1, ate: 25 },
  { id: "creio", titulo: "O que cremos", frase: "A profissão de fé", de: 26, ate: 1065 },
  { id: "celebrar", titulo: "Como celebramos", frase: "A liturgia e os sacramentos", de: 1066, ate: 1690 },
  { id: "viver", titulo: "Como vivemos", frase: "A vida em Cristo", de: 1691, ate: 2557 },
  { id: "rezar", titulo: "Como rezamos", frase: "A oração cristã", de: 2558, ate: 2865 },
];

const planoBase = [
  [1, "prologo", "Jo 17,3", "Senhor, ensinai-me a crer, celebrar, viver e rezar como um só caminho."],
  [2, "desejo", "Sl 63,2", "Meu Deus, sede vós a sede que nada neste mundo acalma."],
  [3, "revelacao", "Hb 1,1-2", "Pai, obrigado por ter falado de verdade no vosso Filho."],
  [4, "escritura-leitura", "2Tm 3,16", "Espírito, abri a Escritura sem me deixar sozinho com o meu palpite."],
  [5, "fe-resposta", "Hb 11,1", "Jesus, eu creio. Aumentai a minha fé quando ela ficar pequena."],
  [6, "um-so-deus", "Ex 3,14", "Senhor, nenhum outro nome ocupe o vosso lugar hoje."],
  [7, "trindade", "Mt 28,19", "Glória ao Pai, ao Filho e ao Espírito Santo."],
  [8, "criador", "Gn 1,1", "Criador, ensinai-me a receber o mundo como dom, não como presa."],
  [9, "imagem", "Gn 1,27", "Fazei-me ver a vossa imagem em quem eu encontrar hoje."],
  [10, "queda", "Rm 5,12", "Tende piedade de mim e da ferida que eu não escolhi e mesmo assim carrego."],
  [11, "jesus-salva", "Mt 1,21", "Jesus, nome que salva, ficai na minha boca com respeito."],
  [12, "encarnacao", "Jo 1,14", "Filho de Deus, obrigado por ter vindo habitar a nossa carne."],
  [13, "paixao", "Mc 10,45", "Cristo, a vossa entrega me segure quando eu quiser fugir do amor que custa."],
  [14, "ressurreicao", "1Cor 15,3-4", "Ressuscitado, acendei em mim uma esperança que a morte não apaga."],
  [15, "espirito-nomes", "Jo 14,16", "Espírito Santo, ficai comigo e dai-me palavra simples e verdadeira."],
  [16, "igreja-misterio", "Mt 16,18", "Senhor, amai a vossa Igreja também quando os filhos dela envergonham o vosso nome."],
  [17, "maria-igreja", "Lc 1,38", "Maria, ensinai-me a dizer sim sem tomar o lugar do vosso Filho."],
  [18, "purgatorio-inferno", "Jo 14,2", "Pai, preparai-me para ver-vos, e lembrai-vos de quem já partiu."],
  [19, "batismo-porta", "Mt 28,19", "Obrigado pelo banho que me fez vosso. Que eu viva como filho."],
  [20, "eucaristia", "Lc 22,19", "Senhor Jesus, ficai no pão da vida e ficai também no meu dia."],
  [21, "penitencia", "Jo 20,22-23", "Perdoai-me e dai-me coragem de dizer a verdade na confissão."],
  [22, "matrimonio", "Mc 10,9", "Guardai as alianças, e consolai quem carrega um amor ferido."],
  [23, "bem-aventuranca", "Mt 5,3", "Fazei-me pobre de espírito, livre do que não é vós."],
  [24, "consciencia", "Rm 2,15", "Iluminai a minha consciência para eu não chamar o mal de bem."],
  [25, "graca", "Ef 2,8", "A graça basta. Que eu coopere com ela sem vaidade."],
  [26, "primeiro", "Ex 20,2-3", "Só vós, Senhor. Desmontai os ídolos quietos do meu dia."],
  [27, "terceiro", "Ex 20,8", "No domingo, reuni o vosso povo e não me deixeis de fora por preguiça."],
  [28, "quinto", "Mt 5,21-22", "Defendei a vida, e arrancai de mim a ira que já mata por dentro."],
  [29, "sexto", "1Cor 6,19", "Ensinai-me a tratar o corpo como dom, o meu e o do outro."],
  [30, "pai-nosso", "Mt 6,9-13", "Pai nosso, que estais nos céus, seja feita a vossa vontade."],
];

const mapas = mapasLista.map((m) => {
  const t = porId.get(m.id);
  if (!t) throw new Error("sem texto " + m.id);
  return {
    id: m.id,
    parte: m.parte,
    titulo: m.titulo,
    de: m.de,
    ate: m.ate,
    resumo: t.resumo,
    pontos: t.pontos,
    duvidas: t.duvidas,
  };
});

const termos = termosLista.map((t) => {
  const definicao = definicoes.get(t.id);
  if (!definicao) throw new Error("sem definição " + t.id);
  return { id: t.id, termo: t.termo, definicao, mapa: t.mapa };
});

const plano = planoBase.map(([dia, mapa, leitura, oracao]) => ({ dia, mapa, leitura, oracao }));

writeFileSync(join(raiz, "data", "conteudo.json"), JSON.stringify({ partes, mapas, termos, plano }));
console.log("montado", mapas.length, termos.length);
