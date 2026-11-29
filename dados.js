// ═════════════════════════════════════════════════════════════════════════════
//  AMOR NA PANELA — CAMADA DE DADOS (usada pela loja e pelo painel)
//  Comidinha caseira da Rose · Desenvolvido por TF Solutions
//
//  MODO DEMONSTRAÇÃO: tudo fica salvo no próprio navegador (localStorage).
//  O pedido feito no site aparece no painel do MESMO aparelho — ótimo para mostrar.
//  Para usar de verdade, a TF liga o Firebase (mesma estrutura dos outros catálogos).
// ═════════════════════════════════════════════════════════════════════════════

const SENHA_DEMO = "1234";
const TF_SOLUTIONS_WHATSAPP = "5551982165186";
const CHAVE_DEMO = "amornapanela_demo_v1";
const IMG = "images/";

// ─── CATEGORIAS ──────────────────────────────────────────────────────────────
const SEED_CATEGORIAS = [
    { id: "do-dia", nome: "Cardápio do dia", emoji: "🍲", ordem: 0 },
    { id: "alaminutas", nome: "Alaminutas", emoji: "🍳", ordem: 1, descricao: "Com batata frita ou, se preferir, massa ao molho vermelho com queijo ralado colonial." },
    { id: "parmegiana", nome: "À parmegiana", emoji: "🧀", ordem: 2, descricao: "Filé empanado coberto com molho de tomate e queijo, gratinado na medida certa." },
    { id: "crocante", nome: "Crocante", emoji: "✨", ordem: 3, descricao: "Empanado e frito até ficar crocante por fora e suculento por dentro." },
    { id: "porcoes", nome: "Porções e caixas", emoji: "🧺", ordem: 4, descricao: "Para dividir. A felicidade cabe em uma caixa!" },
    { id: "fritas", nome: "Fritas e iscas", emoji: "🍟", ordem: 5, descricao: "Porções para acompanhar a refeição ou beliscar." },
    { id: "extras", nome: "Bifes extras", emoji: "🥩", ordem: 6, descricao: "Para reforçar o seu prato." },
];

// ─── AJUDANTES PARA MONTAR O CARDÁPIO ────────────────────────────────────────
const pessoas = (uma, duas) => [{ nome: "Pra 1 pessoa", preco: uma }, { nome: "Pra 2 pessoas", preco: duas }];
const medGra = (media, grande) => [{ nome: "Média", preco: media }, { nome: "Grande", preco: grande }];
const itens = (lista) => lista.map(([nome, acrescimo = 0]) => ({ nome, acrescimo, ativo: true }));
const ACOMP_ALAMINUTA = { titulo: "Acompanhamento", obrigatorio: true, itens: itens([["Batata frita"], ["Massa ao molho vermelho com queijo colonial"]]) };
const TROCA_PORCAO = { titulo: "Quer trocar o frango empanado?", obrigatorio: false, itens: itens([["Frango crocante"], ["Frango grelhado"], ["Carne à milanesa"], ["Carne grelhada"]]) };

let _id = 0;
const prato = (categoria, nome, extra = {}) => ({
    id: ++_id, categoria, nome, descricao: "", imagem: "", tamanhos: [], opcoes: null,
    ativo: true, destaque: false, ordem: _id, ...extra,
    imagem: extra.imagem ? IMG + extra.imagem : "",
});

const SEED_PRODUTOS = [
    // O cardápio do dia é um prato especial: a Rose troca os acompanhamentos e as carnes pelo painel
    prato("do-dia", "Cardápio do dia", {
        descricao: "Arroz branco\nFeijão preto\nMassa ao molho vermelho\nBolinho de cenoura\nBatata frita",
        tamanhos: [{ nome: "Pra 1 pessoa", preco: 22 }, { nome: "Pra 2 pessoas", preco: 37 }, { nome: "Econômica", preco: 19 }],
        opcoes: {
            titulo: "Opção de carne", obrigatorio: true,
            itens: itens([["Sobrecoxa a dorê"], ["Frango à milanesa"], ["Frango grelhado"], ["Frango crocante"],
                ["Gado grelhado", 3], ["Gado à milanesa", 4], ["Gado à parmegiana", 5], ["Gado crocante", 5]]),
        },
        imagem: "prato-do-dia.jpg", destaque: true,
    }),

    prato("alaminutas", "Alaminuta de carne", { descricao: "Arroz, bife de carne, ovo e o acompanhamento que você escolher.", tamanhos: pessoas(32, 42), opcoes: ACOMP_ALAMINUTA, imagem: "alaminuta-carne.jpg", destaque: true }),
    prato("alaminutas", "Alaminuta de frango", { descricao: "Arroz, bife de frango, ovo e o acompanhamento que você escolher.", tamanhos: pessoas(30, 40), opcoes: ACOMP_ALAMINUTA, imagem: "alaminuta-frango.jpg" }),
    prato("alaminutas", "Alaminuta de carne à milanesa", { descricao: "Arroz, carne à milanesa, ovo e o acompanhamento que você escolher.", tamanhos: pessoas(33, 43), opcoes: ACOMP_ALAMINUTA, imagem: "alaminuta-carne-milanesa.jpg" }),
    prato("alaminutas", "Alaminuta de frango à milanesa", { descricao: "Arroz, frango à milanesa, ovo e o acompanhamento que você escolher.", tamanhos: pessoas(31, 41), opcoes: ACOMP_ALAMINUTA, imagem: "alaminuta-frango-milanesa.jpg" }),
    prato("alaminutas", "Alaminuta de entrevero", { descricao: "Arroz, entrevero e o acompanhamento que você escolher.", tamanhos: pessoas(34, 44), opcoes: ACOMP_ALAMINUTA }),
    prato("alaminutas", "Alaminuta de peixe", { descricao: "Arroz, filé de peixe e o acompanhamento que você escolher.", tamanhos: pessoas(35, 46), opcoes: ACOMP_ALAMINUTA }),

    prato("parmegiana", "Carne à parmegiana", { descricao: "Com arroz e batata frita.", tamanhos: pessoas(35, 44), imagem: "parmegiana-carne.jpg" }),
    prato("parmegiana", "Frango à parmegiana", { descricao: "Com arroz e batata frita.", tamanhos: pessoas(34, 42), imagem: "parmegiana-frango.jpg", destaque: true }),
    prato("parmegiana", "Tilápia à parmegiana", { descricao: "Com arroz e batata frita.", tamanhos: [{ nome: "Pra 1 pessoa", preco: 36 }] }),

    prato("crocante", "Frango crocante com massa", { descricao: "Com massa ao molho vermelho.", tamanhos: pessoas(33, 41), imagem: "crocante-massa.jpg" }),
    prato("crocante", "Frango crocante com fritas e ovos", { descricao: "Com batata frita e ovos.", tamanhos: pessoas(35, 43), imagem: "crocante-fritas.jpg", destaque: true }),
    prato("crocante", "Carne crocante com fritas e ovos", { descricao: "Com batata frita e ovos.", tamanhos: pessoas(38, 48) }),

    prato("porcoes", "Porção Simples", {
        descricao: "Frango empanado, batata frita, cebola empanada e molho do chef. A individual vem com 5 unidades de frango empanado, calabresa e batata frita.",
        tamanhos: [{ nome: "Individual", preco: 36 }, { nome: "Serve 2 pessoas · 400 g", preco: 52 }, { nome: "Serve 3 pessoas · 600 g", preco: 70 }, { nome: "Serve 5/6 pessoas · 900 g", preco: 115 }],
        opcoes: TROCA_PORCAO,
    }),
    prato("porcoes", "Porção Premium", {
        descricao: "Frango empanado, calabresa, batata frita, polenta, cebola empanada e molho do chef.",
        tamanhos: [{ nome: "Serve 2 pessoas · 400 g", preco: 66 }, { nome: "Serve 3 pessoas · 600 g", preco: 81 }, { nome: "Serve 5/6 pessoas · 900 g", preco: 125 }],
        opcoes: TROCA_PORCAO, imagem: "porcao-premium.jpg", destaque: true,
    }),
    prato("porcoes", "Picadinho", { descricao: "Serve 3 pessoas. 600 g de frango empanado, calabresa, batata frita, polenta, cebola empanada, pepino, ovo de codorna, presunto, queijo e dois molhos do chef.", tamanhos: [{ nome: "Serve 3 pessoas", preco: 95 }], opcoes: TROCA_PORCAO }),
    prato("porcoes", "Picadão", { descricao: "Serve 5/6 pessoas. 900 g de frango empanado, calabresa, batata frita, polenta, cebola empanada, pepino, ovo de codorna, presunto, queijo e dois molhos do chef.", tamanhos: [{ nome: "Serve 5/6 pessoas", preco: 135 }], opcoes: TROCA_PORCAO, imagem: "picadao.jpg" }),
    prato("porcoes", "Caixa da Felicidade", { descricao: "Serve 3 pessoas. Batata frita, calabresa, azeitona, ovo de codorna, pão de alho e anel de cebola com iscas à milanesa.", tamanhos: [{ nome: "Com iscas de frango à milanesa", preco: 80 }, { nome: "Com iscas de carne à milanesa", preco: 85 }] }),

    prato("fritas", "Fritas com iscas de frango", { tamanhos: medGra(40, 48) }),
    prato("fritas", "Fritas com iscas de carne", { tamanhos: medGra(44, 54) }),
    prato("fritas", "Fritas com iscas de frango crocante", { tamanhos: medGra(42, 52), imagem: "porcao-fritas-iscas.jpg" }),
    prato("fritas", "Fritas, anel de cebola e polenta com iscas de frango", { tamanhos: medGra(40, 50) }),
    prato("fritas", "Fritas, anel de cebola e polenta com iscas de carne", { tamanhos: medGra(42, 52) }),
    prato("fritas", "Fritas, anel de cebola e polenta com iscas de peixe", { tamanhos: medGra(44, 54), imagem: "porcao-fritas-anel-polenta.jpg" }),
    prato("fritas", "Só iscas de frango", { tamanhos: medGra(47, 67) }),
    prato("fritas", "Só iscas de carne", { tamanhos: medGra(50, 70) }),
    prato("fritas", "Só iscas de peixe", { tamanhos: medGra(68, 88) }),
    prato("fritas", "Batata frita", { tamanhos: [{ nome: "Pequena", preco: 10 }, { nome: "Média", preco: 30 }, { nome: "Grande", preco: 50 }] }),
    prato("fritas", "Porção de massa", { descricao: "Ao molho vermelho e queijo ralado colonial.", tamanhos: [{ nome: "Pequena", preco: 10 }, { nome: "Média", preco: 15 }, { nome: "Grande", preco: 25 }], imagem: "massa.jpg" }),
    prato("fritas", "Molho rosé extra", { tamanhos: [{ nome: "", preco: 4 }] }),

    prato("extras", "Bife extra de carne", { tamanhos: [{ nome: "", preco: 16 }] }),
    prato("extras", "Bife extra de frango", { tamanhos: [{ nome: "", preco: 14 }] }),
    prato("extras", "Bife extra de carne à milanesa", { tamanhos: [{ nome: "", preco: 17 }] }),
    prato("extras", "Bife extra de frango à milanesa", { tamanhos: [{ nome: "", preco: 15 }] }),
    prato("extras", "Bife extra de carne à parmegiana", { tamanhos: [{ nome: "", preco: 18 }] }),
    prato("extras", "Bife extra de frango à parmegiana", { tamanhos: [{ nome: "", preco: 16 }] }),
    prato("extras", "Bife extra de peixe", { tamanhos: [{ nome: "", preco: 17 }] }),
    prato("extras", "Bife extra de frango crocante", { tamanhos: [{ nome: "", preco: 16 }] }),
    prato("extras", "Bife extra de tilápia à parmegiana", { tamanhos: [{ nome: "", preco: 18 }] }),
    prato("extras", "Bife extra de carne crocante", { tamanhos: [{ nome: "", preco: 18 }] }),
];

// ─── CONFIGURAÇÕES DA LOJA ───────────────────────────────────────────────────
const SEED_CONFIG = {
    nomeLoja: "Amor na Panela",
    nomeDona: "Rose",
    slogan: "Comidinha caseira da Rose",
    whatsapp: "5551981208799",
    instagram: "amornapanel4",
    endereco: "Campo Belo — Cachoeirinha/RS",
    bairros: [{ nome: "Campo Belo", taxa: 3 }, { nome: "Girassóis", taxa: 5 }],
    // 0 = domingo ... 6 = sábado
    dias: [1, 2, 3, 4, 5, 6],
    turnos: [{ nome: "Almoço", inicio: "11:00", fim: "15:00" }, { nome: "Janta", inicio: "19:00", fim: "22:00" }],
    tempoEntrega: [40, 60],
    tempoRetirada: [20, 30],
    entrega: true,
    retirada: true,
    pausado: false,
    aviso: "",
    // Endereço do site publicado (usado no texto do Post do dia)
    linkSite: "https://fabricior13.github.io/amor-na-panela",
};

// ─── PEDIDOS DE EXEMPLO (só na demonstração) ─────────────────────────────────
function gerarPedidosDemo() {
    const agora = Date.now();
    const min = (m) => new Date(agora - m * 60000).toISOString();
    const pedidos = [
        { codigo: "AP-1042", status: "novo", criadoEm: min(6), cliente: "Maria Aparecida", telefone: "(51) 99876-5432", tipo: "entrega", bairro: "Campo Belo", endereco: "Rua das Flores, 120 — casa dos fundos", quando: "O quanto antes", pagamento: "Pix",
          itens: [{ nome: "Cardápio do dia", detalhe: "Pra 1 pessoa · Frango à milanesa", qtd: 2, preco: 22 }, { nome: "Bife extra de frango", detalhe: "", qtd: 1, preco: 14 }], taxa: 3 },
        { codigo: "AP-1041", status: "em preparo", criadoEm: min(25), cliente: "Seu João", telefone: "(51) 98123-4567", tipo: "retirada", quando: "Hoje às 12h30", pagamento: "Dinheiro (troco para R$ 50)",
          itens: [{ nome: "Alaminuta de carne", detalhe: "Pra 1 pessoa · Batata frita", qtd: 1, preco: 32 }], taxa: 0 },
        { codigo: "AP-1040", status: "saiu", criadoEm: min(48), cliente: "Fernanda Lima", telefone: "(51) 99654-1122", tipo: "entrega", bairro: "Girassóis", endereco: "Av. Girassol, 455 — ap 203", quando: "O quanto antes", pagamento: "Cartão de débito",
          itens: [{ nome: "Porção Premium", detalhe: "Serve 3 pessoas · 600 g", qtd: 1, preco: 81 }], taxa: 5 },
    ];
    // Histórico dos últimos 30 dias (para o Início e "mais pedidos" já abrirem preenchidos)
    let semente = 7;
    const rnd = () => { semente = (semente * 9301 + 49297) % 233280; return semente / 233280; };
    const vendaveis = SEED_PRODUTOS.filter((x) => x.categoria !== "extras");
    const nomes = ["Ana", "Carla", "Paulo", "Rita", "Marcos", "Juliana", "Sandra", "Diego", "Cris", "Luana", "Beto", "Neusa"];
    let n = 1039;
    for (let d = 1; d <= 30; d++) {
        const dia = new Date(agora - d * 86400000);
        if (dia.getDay() === 0) continue;
        const qtdPedidos = 4 + Math.floor(rnd() * 7);
        for (let k = 0; k < qtdPedidos; k++) {
            const prod = rnd() > 0.45 ? SEED_PRODUTOS[0] : vendaveis[Math.floor(rnd() * vendaveis.length)];
            const t = prod.tamanhos[Math.floor(rnd() * prod.tamanhos.length)];
            const entrega = rnd() > 0.35;
            const bairro = rnd() > 0.4 ? SEED_CONFIG.bairros[0] : SEED_CONFIG.bairros[1];
            const hora = new Date(dia); hora.setHours(rnd() > 0.5 ? 11 + Math.floor(rnd() * 3) : 19 + Math.floor(rnd() * 2), Math.floor(rnd() * 60));
            pedidos.push({
                codigo: `AP-${n--}`, status: "entregue", criadoEm: hora.toISOString(),
                cliente: nomes[Math.floor(rnd() * nomes.length)], telefone: "(51) 99999-0000",
                tipo: entrega ? "entrega" : "retirada", bairro: entrega ? bairro.nome : "", quando: "O quanto antes",
                pagamento: ["Pix", "Pix", "Dinheiro", "Cartão de débito"][Math.floor(rnd() * 4)],
                itens: [{ nome: prod.nome, detalhe: t.nome, qtd: rnd() > 0.7 ? 2 : 1, preco: t.preco }],
                taxa: entrega ? bairro.taxa : 0,
            });
        }
    }
    return pedidos.map((p) => {
        const subtotal = p.itens.reduce((a, i) => a + i.preco * i.qtd, 0);
        return { ...p, subtotal, total: subtotal + (p.taxa || 0) };
    });
}

// ─── ARMAZENAMENTO (modo demonstração) ───────────────────────────────────────
const Dados = {
    _ler() {
        let banco = null;
        try { banco = JSON.parse(localStorage.getItem(CHAVE_DEMO)); } catch (e) { banco = null; }
        if (!banco || !banco.produtos) banco = this._criar();
        return banco;
    },
    _gravar(banco) {
        try { localStorage.setItem(CHAVE_DEMO, JSON.stringify(banco)); return true; }
        catch (e) { alert("O navegador ficou sem espaço para salvar. Tente uma foto menor."); return false; }
    },
    _criar() {
        const porId = (lista, campo) => Object.fromEntries(lista.map((x) => [String(x[campo]), x]));
        const banco = {
            produtos: porId(SEED_PRODUTOS, "id"),
            categorias: porId(SEED_CATEGORIAS, "id"),
            configuracoes: { geral: SEED_CONFIG },
            pedidos: porId(gerarPedidosDemo(), "codigo"),
        };
        this._gravar(banco);
        return banco;
    },
    async listar(col) { return Object.values(this._ler()[col] || {}).map((x) => ({ ...x })); },
    async obter(col, id) { const d = (this._ler()[col] || {})[String(id)]; return d ? { ...d } : null; },
    async salvar(col, id, dados) {
        const banco = this._ler();
        banco[col] = banco[col] || {};
        banco[col][String(id)] = { ...(banco[col][String(id)] || {}), ...dados };
        return this._gravar(banco);
    },
    async excluir(col, id) { const banco = this._ler(); if (banco[col]) delete banco[col][String(id)]; this._gravar(banco); },
    async entrar(senha) { if (senha === SENHA_DEMO) { sessionStorage.setItem("amor_logado", "1"); return true; } throw new Error("Senha incorreta"); },
    sair() { sessionStorage.removeItem("amor_logado"); },
    logado() { return sessionStorage.getItem("amor_logado") === "1"; },
    resetar() { localStorage.removeItem(CHAVE_DEMO); },
};

// ─── UTILITÁRIOS COMPARTILHADOS ──────────────────────────────────────────────
const moeda = (v) => (Number(v) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const minutos = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const horaBonita = (min) => { const h = Math.floor(min / 60) % 24, m = min % 60; return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`; };
const DIAS_CURTOS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DIAS_LONGOS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const isoDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const precoMinimo = (prod) => Math.min(...(prod.tamanhos?.length ? prod.tamanhos : [{ preco: 0 }]).map((t) => Number(t.preco) || 0));
const opcoesAtivas = (prod) => (prod?.opcoes?.itens || []).filter((o) => o.ativo !== false);

// Telefone: só números, no máximo 11 dígitos, formata (51) 99999-9999 e limpa +55 ao colar
function limparTelefone(v) {
    let d = String(v || "").replace(/\D/g, "");
    if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
    return d.slice(0, 11);
}
function formatarTelefone(v) {
    const d = limparTelefone(v);
    if (d.length <= 2) return d.length ? `(${d}` : "";
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const celularValido = (v) => /^\d{2}9\d{8}$/.test(limparTelefone(v));

// ─── HORÁRIO DE FUNCIONAMENTO ────────────────────────────────────────────────
// Diz se está aberto agora e, se não, quando abre (ex.: "hoje às 19h", "amanhã às 11h")
function situacaoHorario(config, agora = new Date()) {
    const turnos = (config.turnos || []).filter((t) => minutos(t.fim) > minutos(t.inicio));
    const dias = config.dias || [];
    const m = agora.getHours() * 60 + agora.getMinutes();
    if (dias.includes(agora.getDay())) {
        const atual = turnos.find((t) => m >= minutos(t.inicio) && m < minutos(t.fim));
        if (atual) return { aberto: true, turno: atual, texto: `Aberto agora · ${atual.nome.toLowerCase()} até as ${horaBonita(minutos(atual.fim))}` };
    }
    for (let d = 0; d < 8; d++) {
        const dia = new Date(agora); dia.setDate(agora.getDate() + d);
        if (!dias.includes(dia.getDay())) continue;
        const prox = turnos.filter((t) => d > 0 || minutos(t.inicio) > m).sort((a, b) => minutos(a.inicio) - minutos(b.inicio))[0];
        if (prox) {
            const quando = d === 0 ? "hoje" : d === 1 ? "amanhã" : DIAS_LONGOS[dia.getDay()];
            return { aberto: false, proximo: { dia, turno: prox }, texto: `Fechado agora · abrimos ${quando} às ${horaBonita(minutos(prox.inicio))}` };
        }
    }
    return { aberto: false, texto: "Fechado no momento" };
}

// Horários que a cliente pode escolher num dia (de 30 em 30 min, dentro dos turnos)
function horariosDoDia(config, diaISO, tipo, agora = new Date()) {
    const [a, mes, d] = diaISO.split("-").map(Number);
    const dia = new Date(a, mes - 1, d);
    if (!(config.dias || []).includes(dia.getDay())) return [];
    const ehHoje = diaISO === isoDia(agora);
    const antecedencia = (tipo === "entrega" ? config.tempoEntrega : config.tempoRetirada)?.[0] || 30;
    const minimo = ehHoje ? agora.getHours() * 60 + agora.getMinutes() + antecedencia : -1;
    const lista = [];
    (config.turnos || []).forEach((t) => {
        for (let x = minutos(t.inicio) + 30; x <= minutos(t.fim); x += 30) if (x >= minimo) lista.push({ valor: x, texto: horaBonita(x), turno: t.nome });
    });
    return lista;
}
