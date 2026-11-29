// ═════════════════════════════════════════════════════════════════════════════
//  AMOR NA PANELA — Painel da loja (feito para ser simples, no celular)
//  Início · Pedidos · Cardápio do dia · Cardápio · Post do dia · Ajustes
//  TF Solutions
// ═════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    let produtos = [], categorias = [], pedidos = [], config = { ...SEED_CONFIG };
    let abaAtual = "inicio", filtroPedidos = "abertos", formatoPost = "feed";
    let codigosVistos = new Set();

    const toast = (t) => { const el = $("toast"); el.textContent = t; el.classList.add("mostrar"); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("mostrar"), 2400); };
    const hojeISO = () => isoDia(new Date());
    const diaDo = (iso) => isoDia(new Date(iso));
    const emojiCat = (id) => categorias.find((c) => c.id === id)?.emoji || "🍽️";

    // ─── LOGIN ───────────────────────────────────────────────────────────────
    $("form-login").addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await Dados.entrar($("login-senha").value.trim()); iniciar(); }
        catch (err) { $("login-erro").hidden = false; $("login-senha").select(); }
    });
    $("aj-sair").addEventListener("click", () => { Dados.sair(); location.reload(); });

    async function carregar() {
        const [prods, cats, peds, conf] = await Promise.all([Dados.listar("produtos"), Dados.listar("categorias"), Dados.listar("pedidos"), Dados.obter("configuracoes", "geral")]);
        produtos = prods.map((p) => ({ ...p, id: Number(p.id) })).sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999));
        categorias = cats.sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99));
        pedidos = peds.sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
        config = { ...SEED_CONFIG, ...(conf || {}) };
    }

    async function iniciar() {
        $("tela-login").hidden = true;
        $("app").hidden = false;
        await carregar();
        pedidos.forEach((p) => codigosVistos.add(p.codigo));
        renderTopo(); renderInicio(); renderPedidos();
        // Confere pedidos novos a cada 15 s — só redesenha Início e Pedidos (as outras telas têm formulário)
        setInterval(conferirPedidos, 15000);
    }
    if (Dados.logado()) iniciar();

    // ─── TOPO E PAUSA ────────────────────────────────────────────────────────
    function renderTopo() {
        const h = situacaoHorario(config);
        $("topo-status").textContent = config.pausado ? "⏸️ Pedidos pausados no site" : h.texto;
        $("btn-pausa").textContent = config.pausado ? "▶️ Voltar a receber" : "⏸️ Pausar pedidos";
        $("btn-pausa").classList.toggle("pausado", !!config.pausado);
    }
    $("btn-pausa").addEventListener("click", async () => {
        config.pausado = !config.pausado;
        await Dados.salvar("configuracoes", "geral", { pausado: config.pausado });
        renderTopo(); renderInicio();
        toast(config.pausado ? "Pedidos pausados. O site avisa as clientes." : "Pronto! O site voltou a receber pedidos.");
    });

    // ─── ABAS ────────────────────────────────────────────────────────────────
    const irAba = (aba) => {
        abaAtual = aba;
        document.querySelectorAll(".abas button").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === aba));
        document.querySelectorAll(".aba").forEach((s) => { s.hidden = s.id !== `aba-${aba}`; });
        if (aba === "inicio") renderInicio();
        if (aba === "pedidos") { renderPedidos(); $("alerta-pedido").hidden = true; }
        if (aba === "dodia") renderDoDia();
        if (aba === "cardapio") renderCardapio();
        if (aba === "post") renderPost();
        if (aba === "ajustes") renderAjustes();
        window.scrollTo({ top: 0 });
    };
    $("abas").addEventListener("click", (e) => { const b = e.target.closest("button[data-aba]"); if (b) irAba(b.dataset.aba); });
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) irAba(b.dataset.ir); });
    $("ver-novo").addEventListener("click", () => { filtroPedidos = "abertos"; irAba("pedidos"); });

    // ─── INÍCIO ──────────────────────────────────────────────────────────────
    const validos = () => pedidos.filter((p) => p.status !== "cancelado");
    function renderInicio() {
        const hora = new Date().getHours();
        $("ola").textContent = `${hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite"}, ${config.nomeDona}! 🧡`;
        const hoje = validos().filter((p) => diaDo(p.criadoEm) === hojeISO());
        const mes = validos().filter((p) => diaDo(p.criadoEm).slice(0, 7) === hojeISO().slice(0, 7));
        const somar = (l) => l.reduce((a, p) => a + (Number(p.total) || 0), 0);
        $("kpis").innerHTML = `
            <div class="kpi destaque"><small>Vendido hoje</small><b>${moeda(somar(hoje))}</b></div>
            <div class="kpi"><small>Pedidos hoje</small><b>${hoje.length}</b></div>
            <div class="kpi"><small>Vendido no mês</small><b>${moeda(somar(mes))}</b></div>
            <div class="kpi"><small>Ticket médio</small><b>${moeda(mes.length ? somar(mes) / mes.length : 0)}</b></div>`;
        const conta = (s) => pedidos.filter((p) => p.status === s).length;
        $("cartao-afazer").innerHTML = `<h3>👩‍🍳 Agora</h3><div class="afazer">
            <button type="button" class="${conta("novo") ? "tem" : ""}" data-ir="pedidos"><b>${conta("novo")}</b>para confirmar</button>
            <button type="button" class="${conta("confirmado") + conta("em preparo") ? "tem" : ""}" data-ir="pedidos"><b>${conta("confirmado") + conta("em preparo")}</b>na panela</button>
            <button type="button" class="${conta("saiu") ? "tem" : ""}" data-ir="pedidos"><b>${conta("saiu")}</b>saiu / pronto</button>
        </div>`;
        // Últimos 7 dias
        const dias = [];
        for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); dias.push(d); }
        const valores = dias.map((d) => somar(validos().filter((p) => diaDo(p.criadoEm) === isoDia(d))));
        const max = Math.max(...valores, 1);
        $("graf-semana").innerHTML = dias.map((d, i) => `<div class="barra${i === 6 ? " hoje" : ""}"><em>${valores[i] ? "R$" + Math.round(valores[i]) : ""}</em><i style="height:${Math.max(3, (valores[i] / max) * 100)}%"></i>${i === 6 ? "hoje" : DIAS_CURTOS[d.getDay()]}</div>`).join("");
        // Mais pedidos
        const cont = {};
        validos().filter((p) => (Date.now() - new Date(p.criadoEm)) < 30 * 86400000).forEach((p) => (p.itens || []).forEach((i) => { cont[i.nome] = (cont[i.nome] || 0) + (Number(i.qtd) || 1); }));
        const top = Object.entries(cont).sort((a, b) => b[1] - a[1]).slice(0, 5);
        const topMax = top[0]?.[1] || 1;
        $("ranking").innerHTML = top.length ? top.map(([n, q]) => `<li><span>${esc(n)}<i style="width:${(q / topMax) * 100}%"></i></span><b>${q}</b></li>`).join("") : `<li>Ainda sem pedidos.</li>`;
    }

    // ─── PEDIDOS ─────────────────────────────────────────────────────────────
    const ROTULO = { novo: "Novo", confirmado: "Confirmado", "em preparo": "Na panela", saiu: "Saiu", entregue: "Entregue", cancelado: "Cancelado" };
    const CLASSE = { novo: "st-novo", confirmado: "st-confirmado", "em preparo": "st-preparo", saiu: "st-saiu", entregue: "st-entregue", cancelado: "st-cancelado" };
    const proximo = (p) => ({
        novo: ["confirmado", "✅ Confirmar pedido"],
        confirmado: ["em preparo", "🍳 Começar a preparar"],
        "em preparo": ["saiu", p.tipo === "entrega" ? "🛵 Saiu para entrega" : "🥡 Está pronto"],
        saiu: ["entregue", p.tipo === "entrega" ? "🏁 Foi entregue" : "🏁 Cliente buscou"],
    }[p.status]);
    const msgCliente = (p) => {
        const nome = (p.cliente || "").split(" ")[0];
        return {
            novo: `Oi, ${nome}! Recebi seu pedido ${p.codigo} aqui no Amor na Panela 🧡 Já já confirmo pra você!`,
            confirmado: `Oi, ${nome}! Seu pedido ${p.codigo} está confirmado 🧡 Total: ${moeda(p.total)}.${/pix/i.test(p.pagamento) ? " A chave Pix é: (coloque a chave aqui)" : ""}`,
            "em preparo": `Oi, ${nome}! Seu pedido já está na panela 🍳`,
            saiu: p.tipo === "entrega" ? `Oi, ${nome}! Seu pedido saiu para entrega 🛵 Logo chega aí!` : `Oi, ${nome}! Seu pedido está prontinho para buscar 🥡`,
            entregue: `Obrigada pelo pedido, ${nome}! Bom apetite 🧡 Se puder, conta pra gente o que achou!`,
            cancelado: `Oi, ${nome}! Sobre o seu pedido ${p.codigo}: `,
        }[p.status] || `Oi, ${nome}!`;
    };
    const horaDe = (iso) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    function renderPedidos() {
        document.querySelectorAll("#filtro-pedidos .chip").forEach((c) => c.classList.toggle("ativo", c.dataset.f === filtroPedidos));
        let lista = pedidos;
        if (filtroPedidos === "abertos") lista = pedidos.filter((p) => !["entregue", "cancelado"].includes(p.status));
        else if (filtroPedidos === "hoje") lista = pedidos.filter((p) => diaDo(p.criadoEm) === hojeISO());
        else lista = pedidos.slice(0, 60);
        $("bolinha-pedidos").hidden = !pedidos.some((p) => p.status === "novo");
        $("lista-pedidos").innerHTML = lista.length ? lista.map((p) => {
            const prox = proximo(p);
            const fone = limparTelefone(p.telefone);
            return `<article class="pedido ${p.status === "novo" ? "novo" : ""}" data-cod="${esc(p.codigo)}">
                <div class="ped-cab"><b>${esc(p.cliente)}</b><span class="ped-hora">${esc(p.codigo)} · ${diaDo(p.criadoEm) === hojeISO() ? horaDe(p.criadoEm) : new Date(p.criadoEm).toLocaleDateString("pt-BR")}</span>
                    <span class="status ${CLASSE[p.status] || ""}">${ROTULO[p.status] || p.status}</span></div>
                <div class="ped-itens">${(p.itens || []).map((i) => `<div><b>${i.qtd}x</b> ${esc(i.nome)}${i.detalhe ? `<small>${esc(i.detalhe)}</small>` : ""}${i.obs ? `<small>📝 ${esc(i.obs)}</small>` : ""}</div>`).join("")}</div>
                <div class="ped-info">
                    <span>${p.tipo === "entrega" ? `🛵 <b>Entrega</b> · ${esc(p.bairro)} — ${esc(p.endereco || "")}${p.referencia ? ` (${esc(p.referencia)})` : ""}` : "🏠 <b>Vai buscar</b>"}</span>
                    <span>⏰ ${esc(p.quando || "O quanto antes")}</span>
                    <span>💳 ${esc(p.pagamento)}</span>
                </div>
                <div class="ped-total">Total ${moeda(p.total)}${p.taxa ? ` <small style="font-weight:500;font-size:.75rem">(entrega ${moeda(p.taxa)})</small>` : ""}</div>
                <div class="ped-acoes">
                    ${prox ? `<button class="btn btn-principal" type="button" data-avancar="${esc(p.codigo)}">${prox[1]}</button>` : ""}
                    ${fone ? `<a class="btn btn-zap" target="_blank" rel="noopener" href="https://wa.me/55${fone}?text=${encodeURIComponent(msgCliente(p))}">💬 Avisar</a>` : ""}
                    ${!["entregue", "cancelado"].includes(p.status) ? `<button class="btn btn-claro" type="button" data-cancelar="${esc(p.codigo)}">Cancelar</button>` : ""}
                </div>
            </article>`;
        }).join("") : `<div class="vazio"><div>🍲</div>${filtroPedidos === "abertos" ? "Nenhum pedido em andamento agora." : "Nenhum pedido por aqui."}</div>`;
    }
    $("filtro-pedidos").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (c) { filtroPedidos = c.dataset.f; renderPedidos(); } });
    $("lista-pedidos").addEventListener("click", async (e) => {
        const av = e.target.closest("[data-avancar]"), ca = e.target.closest("[data-cancelar]");
        if (!av && !ca) return;
        const p = pedidos.find((x) => x.codigo === (av || ca).dataset[av ? "avancar" : "cancelar"]);
        if (!p) return;
        if (ca && !confirm(`Cancelar o pedido ${p.codigo} de ${p.cliente}?`)) return;
        p.status = ca ? "cancelado" : proximo(p)[0];
        await Dados.salvar("pedidos", p.codigo, { status: p.status });
        renderPedidos(); renderInicio();
        toast(`${p.codigo}: ${ROTULO[p.status]}. Toque em 💬 Avisar para mandar a mensagem pronta.`);
    });

    // Aviso de pedido novo (com um "plim")
    const plim = () => {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            [880, 1320].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(.25, ctx.currentTime + i * .18); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + i * .18 + .4); o.start(ctx.currentTime + i * .18); o.stop(ctx.currentTime + i * .18 + .4); });
        } catch (e) { /* sem som */ }
    };
    async function conferirPedidos() {
        try {
            const peds = await Dados.listar("pedidos");
            const novos = peds.filter((p) => !codigosVistos.has(p.codigo));
            pedidos = peds.sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm)));
            const conf = await Dados.obter("configuracoes", "geral");
            if (conf) config = { ...config, pausado: conf.pausado };
            renderTopo();
            if (novos.length) {
                novos.forEach((p) => codigosVistos.add(p.codigo));
                $("alerta-pedido").hidden = abaAtual === "pedidos";
                plim();
                if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
            }
            if (abaAtual === "inicio") renderInicio();
            if (abaAtual === "pedidos") renderPedidos();
            $("bolinha-pedidos").hidden = !pedidos.some((p) => p.status === "novo");
        } catch (e) { /* sem internet: tenta de novo depois */ }
    }

    // ─── FOTOS: reduz no próprio celular antes de salvar ─────────────────────
    const reduzirFoto = (arquivo, max = 900) => new Promise((ok, erro) => {
        const leitor = new FileReader();
        leitor.onload = () => {
            const img = new Image();
            img.onload = () => {
                const fator = Math.min(1, max / Math.max(img.width, img.height));
                const c = document.createElement("canvas");
                c.width = Math.round(img.width * fator); c.height = Math.round(img.height * fator);
                c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
                ok(c.toDataURL("image/jpeg", .8));
            };
            img.onerror = erro;
            img.src = leitor.result;
        };
        leitor.onerror = erro;
        leitor.readAsDataURL(arquivo);
    });

    // ─── LINHAS EDITÁVEIS (carnes, tamanhos, opções, bairros) ────────────────
    const linhaOpcao = (o, comCheck = true) => `<div class="linha-edit ${comCheck ? "" : "sem-check"} ${o.ativo === false ? "desligada" : ""}">
        ${comCheck ? `<input type="checkbox" class="l-ativo" ${o.ativo !== false ? "checked" : ""} title="Tem hoje">` : ""}
        <input type="text" class="l-nome" value="${esc(o.nome)}" placeholder="Nome">
        <span class="rs"><input type="number" class="l-valor" min="0" step="0.5" value="${o.valor ?? ""}" placeholder="0,00"></span>
        <button type="button" class="tirar" title="Tirar">✕</button></div>`;
    const lerLinhas = (cont) => [...cont.querySelectorAll(".linha-edit")].map((l) => ({
        nome: l.querySelector(".l-nome").value.trim(),
        valor: Number(l.querySelector(".l-valor").value) || 0,
        ativo: l.querySelector(".l-ativo") ? l.querySelector(".l-ativo").checked : true,
    })).filter((x) => x.nome || x.valor);
    document.addEventListener("click", (e) => { const t = e.target.closest(".linha-edit .tirar, .turno .tirar"); if (t) t.parentElement.remove(); });
    document.addEventListener("change", (e) => { if (e.target.classList.contains("l-ativo")) e.target.closest(".linha-edit").classList.toggle("desligada", !e.target.checked); });

    // ─── CARDÁPIO DO DIA ─────────────────────────────────────────────────────
    const doDia = () => produtos.find((p) => p.categoria === "do-dia");
    let fotoDoDiaNova = null;
    const SUGESTOES = ["Arroz branco", "Feijão preto", "Massa ao molho vermelho", "Bolinho de cenoura", "Batata frita", "Farofa", "Salada", "Purê de batata", "Maionese", "Polenta frita", "Legumes refogados", "Batata e ovo"];
    function renderDoDia() {
        const p = doDia();
        if (!p) return;
        fotoDoDiaNova = null;
        $("dd-acomp").value = p.descricao || "";
        renderSugestoes();
        $("dd-carnes").innerHTML = (p.opcoes?.itens || []).map((o) => linhaOpcao({ ...o, valor: o.acrescimo || "" })).join("");
        $("dd-tamanhos").innerHTML = (p.tamanhos || []).map((t) => linhaOpcao({ nome: t.nome, valor: t.preco }, false)).join("");
        $("dd-foto").src = p.imagem || "images/prato-do-dia.jpg";
        $("dd-ativo").checked = p.ativo !== false;
    }
    function renderSugestoes() {
        const ja = $("dd-acomp").value.toLowerCase();
        $("dd-sugestoes").innerHTML = SUGESTOES.filter((s) => !ja.includes(s.toLowerCase())).map((s) => `<button type="button" data-sug="${esc(s)}">+ ${esc(s)}</button>`).join("");
    }
    $("dd-acomp").addEventListener("input", renderSugestoes);
    $("dd-sugestoes").addEventListener("click", (e) => {
        const b = e.target.closest("[data-sug]");
        if (!b) return;
        $("dd-acomp").value = ($("dd-acomp").value.trim() + "\n" + b.dataset.sug).trim();
        renderSugestoes();
    });
    $("dd-add-carne").addEventListener("click", () => { $("dd-carnes").insertAdjacentHTML("beforeend", linhaOpcao({ nome: "", valor: "", ativo: true })); $("dd-carnes").lastElementChild.querySelector(".l-nome").focus(); });
    $("dd-foto-input").addEventListener("change", async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { fotoDoDiaNova = await reduzirFoto(f); $("dd-foto").src = fotoDoDiaNova; } catch (err) { toast("Não consegui abrir essa foto."); }
    });
    async function salvarDoDia() {
        const p = doDia();
        const tamanhos = lerLinhas($("dd-tamanhos")).filter((t) => t.nome).map((t) => ({ nome: t.nome, preco: t.valor }));
        const carnes = lerLinhas($("dd-carnes")).filter((c) => c.nome).map((c) => ({ nome: c.nome, acrescimo: c.valor, ativo: c.ativo }));
        if (!tamanhos.length) { toast("Coloque pelo menos um preço."); return false; }
        const dados = {
            descricao: $("dd-acomp").value.split("\n").map((l) => l.trim()).filter(Boolean).join("\n"),
            tamanhos, opcoes: { ...(p.opcoes || {}), titulo: p.opcoes?.titulo || "Opção de carne", obrigatorio: true, itens: carnes },
            ativo: $("dd-ativo").checked,
        };
        if (fotoDoDiaNova) dados.imagem = fotoDoDiaNova;
        if (!(await Dados.salvar("produtos", p.id, dados))) return false;
        Object.assign(p, dados);
        toast("Cardápio do dia salvo! O site já mostra o novo. 🧡");
        return true;
    }
    $("dd-salvar").addEventListener("click", salvarDoDia);
    $("dd-gerar").addEventListener("click", async () => { if (await salvarDoDia()) irAba("post"); });

    // ─── CARDÁPIO ────────────────────────────────────────────────────────────
    function renderCardapio() {
        const termo = $("busca-prato").value.trim().toLowerCase();
        const lista = produtos.filter((p) => p.categoria !== "do-dia" && (!termo || p.nome.toLowerCase().includes(termo)));
        $("lista-pratos").innerHTML = categorias.filter((c) => c.id !== "do-dia").map((c) => {
            const daCat = lista.filter((p) => p.categoria === c.id);
            if (!daCat.length) return "";
            return `<h3 class="cat-titulo">${c.emoji || ""} ${esc(c.nome)}</h3>` + daCat.map((p) => `
                <div class="prato ${p.ativo === false ? "fora" : ""}" data-id="${p.id}">
                    <div class="prato-foto">${p.imagem ? `<img src="${esc(p.imagem)}" alt="" loading="lazy">` : emojiCat(p.categoria)}</div>
                    <div><div class="prato-nome">${esc(p.nome)}</div>
                        <div class="prato-preco">${(p.tamanhos || []).map((t) => `${t.nome ? esc(t.nome) + " " : ""}${moeda(t.preco)}`).join(" · ")}</div></div>
                    <div class="prato-acoes">
                        <button class="mini-btn ${p.esgotado ? "acabou" : ""}" data-acao="acabou" type="button">${p.esgotado ? "🚫 Acabou hoje" : "Acabou hoje?"}</button>
                        <button class="mini-btn ${p.ativo !== false ? "ligado" : ""}" data-acao="site" type="button">${p.ativo !== false ? "👁 No site" : "Fora do site"}</button>
                        <button class="mini-btn ${p.destaque ? "estrela" : ""}" data-acao="destaque" type="button" title="Mais pedidos">⭐</button>
                        <button class="mini-btn" data-acao="editar" type="button">✏️ Editar</button>
                        <button class="mini-btn" data-acao="duplicar" type="button">⧉ Duplicar</button>
                        <button class="mini-btn perigo" data-acao="excluir" type="button">🗑</button>
                    </div>
                </div>`).join("");
        }).join("") || `<div class="vazio"><div>🔎</div>Nenhum prato com esse nome.</div>`;
    }
    $("busca-prato").addEventListener("input", renderCardapio);
    $("lista-pratos").addEventListener("click", async (e) => {
        const b = e.target.closest("[data-acao]");
        if (!b) return;
        const p = produtos.find((x) => x.id === Number(b.closest(".prato").dataset.id));
        const acao = b.dataset.acao;
        if (acao === "acabou") { p.esgotado = !p.esgotado; await Dados.salvar("produtos", p.id, { esgotado: p.esgotado }); toast(p.esgotado ? `${p.nome}: aparece como "Acabou hoje".` : `${p.nome} voltou para o cardápio.`); }
        if (acao === "site") { p.ativo = p.ativo === false; await Dados.salvar("produtos", p.id, { ativo: p.ativo }); }
        if (acao === "destaque") { p.destaque = !p.destaque; await Dados.salvar("produtos", p.id, { destaque: p.destaque }); }
        if (acao === "editar") return abrirEditor(p);
        if (acao === "duplicar") return abrirEditor({ ...JSON.parse(JSON.stringify(p)), id: null, nome: `${p.nome} (cópia)` }, true);
        if (acao === "excluir") {
            if (!confirm(`Excluir "${p.nome}" do cardápio? Isso não tem volta.`)) return;
            await Dados.excluir("produtos", p.id);
            produtos = produtos.filter((x) => x !== p);
        }
        renderCardapio();
    });

    // Editor de prato
    let edProd = null, edFoto = null, edAjuste = "cheia";
    const atualizarPrevia = () => {
        $("ed-previa").innerHTML = edFoto ? `<img src="${esc(edFoto)}" alt="">` : emojiCat($("ed-cat").value);
        $("ed-previa").classList.toggle("inteira", edAjuste === "inteira");
        document.querySelectorAll("#ed-ajuste .chip").forEach((c) => c.classList.toggle("ativo", c.dataset.ajuste === edAjuste));
        $("ed-tirar-foto").hidden = !edFoto;
    };
    function abrirEditor(p, duplicando = false) {
        edProd = p; edFoto = p.imagem || null; edAjuste = p.ajusteFoto || "cheia";
        $("ed-titulo").textContent = !p.id ? (duplicando ? "Novo prato (cópia)" : "Novo prato") : "Editar prato";
        $("ed-cat").innerHTML = categorias.filter((c) => c.id !== "do-dia").map((c) => `<option value="${c.id}">${c.emoji || ""} ${esc(c.nome)}</option>`).join("");
        $("ed-cat").value = p.categoria || categorias[1]?.id;
        $("ed-nome").value = p.nome || "";
        $("ed-desc").value = p.descricao || "";
        $("ed-tamanhos").innerHTML = (p.tamanhos?.length ? p.tamanhos : [{ nome: "", preco: "" }]).map((t) => linhaOpcao({ nome: t.nome, valor: t.preco }, false)).join("");
        $("ed-op-titulo").value = p.opcoes?.titulo || "";
        $("ed-op-obrig").checked = !!p.opcoes?.obrigatorio;
        $("ed-opcoes").innerHTML = (p.opcoes?.itens || []).map((o) => linhaOpcao({ ...o, valor: o.acrescimo || "" })).join("");
        $("ed-destaque").checked = !!p.destaque;
        atualizarPrevia();
        $("modal-editar").classList.add("aberto"); $("fundo-editar").classList.add("aberto");
        $("modal-editar").querySelector(".modal-corpo").scrollTop = 0;
        if (duplicando) setTimeout(() => { $("ed-nome").focus(); $("ed-nome").select(); }, 300);
    }
    const fecharEditor = () => { $("modal-editar").classList.remove("aberto"); $("fundo-editar").classList.remove("aberto"); };
    $("ed-fechar").addEventListener("click", fecharEditor);
    $("ed-cancelar").addEventListener("click", fecharEditor);
    $("fundo-editar").addEventListener("click", fecharEditor);
    $("novo-prato").addEventListener("click", () => abrirEditor({ id: null, categoria: "alaminutas", ativo: true }));
    $("ed-cat").addEventListener("change", atualizarPrevia);
    $("ed-ajuste").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (c) { edAjuste = c.dataset.ajuste; atualizarPrevia(); } });
    $("ed-tirar-foto").addEventListener("click", () => { edFoto = null; atualizarPrevia(); });
    $("ed-foto-input").addEventListener("change", async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { edFoto = await reduzirFoto(f); edAjuste = "inteira"; atualizarPrevia(); } catch (err) { toast("Não consegui abrir essa foto."); }
        e.target.value = "";
    });
    $("ed-add-tam").addEventListener("click", () => $("ed-tamanhos").insertAdjacentHTML("beforeend", linhaOpcao({ nome: "", valor: "" }, false)));
    $("ed-add-op").addEventListener("click", () => $("ed-opcoes").insertAdjacentHTML("beforeend", linhaOpcao({ nome: "", valor: "", ativo: true })));
    $("ed-salvar").addEventListener("click", async () => {
        const nome = $("ed-nome").value.trim();
        if (nome.length < 2) { $("ed-nome").classList.add("erro"); $("ed-nome").focus(); toast("Dê um nome para o prato."); return; }
        const tamanhos = lerLinhas($("ed-tamanhos")).map((t) => ({ nome: t.nome, preco: t.valor }));
        if (!tamanhos.length || tamanhos.some((t) => !(t.preco > 0))) { toast("Confira os preços: todo tamanho precisa de um valor."); return; }
        const itensOp = lerLinhas($("ed-opcoes")).filter((o) => o.nome).map((o) => ({ nome: o.nome, acrescimo: o.valor, ativo: o.ativo }));
        const novoId = edProd.id || Math.max(0, ...produtos.map((x) => x.id)) + 1;
        const dados = {
            id: novoId, nome, categoria: $("ed-cat").value, descricao: $("ed-desc").value.trim(), tamanhos,
            opcoes: itensOp.length ? { titulo: $("ed-op-titulo").value.trim() || "Escolha uma opção", obrigatorio: $("ed-op-obrig").checked, itens: itensOp } : null,
            destaque: $("ed-destaque").checked, imagem: edFoto || "", ajusteFoto: edAjuste,
            ativo: edProd.ativo !== false, esgotado: !!edProd.esgotado, ordem: edProd.ordem ?? novoId,
        };
        if (!(await Dados.salvar("produtos", novoId, dados))) return;
        const i = produtos.findIndex((x) => x.id === novoId);
        if (i >= 0) produtos[i] = { ...produtos[i], ...dados }; else produtos.push(dados);
        fecharEditor(); renderCardapio();
        toast(edProd.id ? "Prato atualizado!" : "Prato novo no cardápio! 🎉");
    });
    $("ed-nome").addEventListener("input", () => $("ed-nome").classList.remove("erro"));

    // ─── POST DO DIA ─────────────────────────────────────────────────────────
    const carregarImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
    const arred = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    const coracao = (ctx, x, y, s, cor) => {
        ctx.save(); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(x, y + s * .3);
        ctx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .3); ctx.bezierCurveTo(x - s * .5, y + s * .6, x, y + s * .8, x, y + s);
        ctx.bezierCurveTo(x, y + s * .8, x + s * .5, y + s * .6, x + s * .5, y + s * .3); ctx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3);
        ctx.fill(); ctx.restore();
    };
    const quebrar = (ctx, texto, larg) => {
        const palavras = texto.split(" "), linhas = []; let atual = "";
        palavras.forEach((p) => { const t = atual ? atual + " " + p : p; if (ctx.measureText(t).width > larg && atual) { linhas.push(atual); atual = p; } else atual = t; });
        if (atual) linhas.push(atual);
        return linhas;
    };
    async function desenharPost() {
        const p = doDia();
        const status = formatoPost === "status";
        const W = 1080, H = status ? 1920 : 1350;
        const cv = $("canvas-post"); cv.width = W; cv.height = H;
        const ctx = cv.getContext("2d");
        try { await Promise.all(["800 60px Poppins", "700 30px Poppins", "600 30px Poppins", "40px Pacifico"].map((f) => document.fonts.load(f))); } catch (e) { /* usa a fonte padrão */ }
        const F = (peso, tam) => `${peso} ${tam}px Poppins, Arial, sans-serif`;
        const VERM = "#d7261e", MARROM = "#4a2410";
        // Fundo amarelo com borda vermelha
        const g = ctx.createRadialGradient(W * .3, 0, 50, W * .5, H * .4, H);
        g.addColorStop(0, "#fff3c4"); g.addColorStop(.55, "#ffd23f"); g.addColorStop(1, "#f7b733");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = 18; ctx.strokeStyle = VERM; arred(ctx, 24, 24, W - 48, H - 48, 46); ctx.stroke();
        [[90, 110, 46], [W - 90, 120, 40], [80, H - 170, 38], [W - 80, H - 160, 46]].forEach(([x, y, s]) => coracao(ctx, x, y, s, VERM));
        // Logo + título
        const [logo, foto] = await Promise.all([carregarImg("images/logo.png"), carregarImg(p.imagem || "images/prato-do-dia.jpg")]);
        const tamLogo = status ? 210 : 150;
        let y = status ? 100 : 62;
        if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(W / 2, y + tamLogo / 2, tamLogo / 2, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); ctx.drawImage(logo, W / 2 - tamLogo / 2, y, tamLogo, tamLogo); ctx.restore(); }
        y += tamLogo + (status ? 95 : 78);
        ctx.textAlign = "center"; ctx.fillStyle = VERM; ctx.font = F(900, status ? 96 : 88);
        ctx.lineWidth = 10; ctx.strokeStyle = "#fff"; ctx.strokeText("CARDÁPIO DO DIA!", W / 2, y); ctx.fillText("CARDÁPIO DO DIA!", W / 2, y);
        y += status ? 58 : 48;
        const hoje = new Date();
        ctx.fillStyle = MARROM; ctx.font = F(600, status ? 38 : 32);
        ctx.fillText(`${DIAS_LONGOS[hoje.getDay()].replace(/^./, (c) => c.toUpperCase())}, ${hoje.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}`, W / 2, y);
        y += status ? 70 : 40;

        // Espaço que sobra para as listas (embaixo ficam os preços e o rodapé)
        const reservaBaixo = status ? 470 : 320;
        const yPreco = H - reservaBaixo;
        const acomp = (p.descricao || "").split("\n").filter(Boolean);
        const carnes = opcoesAtivas(p);
        const ALT_FAIXA = 62, GAP_FAIXA = 24;
        const faixa = (texto, x, yy, larg) => { ctx.fillStyle = VERM; arred(ctx, x, yy, larg, ALT_FAIXA, 31); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = F(800, 30); ctx.textAlign = "center"; ctx.fillText(texto, x + larg / 2, yy + 42); };
        const fotoRedonda = (cx, cy, raio) => {
            if (!foto || raio < 60) return;
            ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, raio, 0, Math.PI * 2); ctx.fillStyle = "#fff";
            ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 30; ctx.fill(); ctx.restore();
            ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, raio - 12, 0, Math.PI * 2); ctx.clip();
            const lado = Math.min(foto.width, foto.height);
            ctx.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, cx - raio + 12, cy - raio + 12, raio * 2 - 24, raio * 2 - 24); ctx.restore();
        };
        // Escreve uma lista com coração; quebra a linha quando o nome é comprido. Devolve onde parou.
        const lista = (itensL, x, yy, larguraEm, passo, tam) => {
            itensL.forEach(([nome, extra]) => {
                ctx.font = F(800, tam - 2); const lgExtra = extra ? ctx.measureText(extra).width + 16 : 0;
                ctx.font = F(700, tam);
                const larg = larguraEm(yy) - 44;
                const linhas = quebrar(ctx, nome, larg - lgExtra);
                coracao(ctx, x + 14, yy - tam * .78, Math.round(tam * .72), VERM);
                linhas.forEach((l, i) => { ctx.fillStyle = MARROM; ctx.textAlign = "left"; ctx.font = F(700, tam); ctx.fillText(l, x + 44, yy + i * tam * 1.12); });
                if (extra) { ctx.fillStyle = VERM; ctx.font = F(800, tam - 2); ctx.textAlign = "right"; ctx.fillText(extra, x + larguraEm(yy), yy); }
                yy += passo + (linhas.length - 1) * tam * 1.12;
            });
            return yy;
        };
        const itensCarne = carnes.map((c) => [c.nome, Number(c.acrescimo) ? `+${moeda(c.acrescimo)}` : ""]);
        const itensAcomp = acomp.map((a) => [a, ""]);

        if (!status) {
            // FEED: duas colunas — acompanhamentos + foto à esquerda, carnes à direita
            const margem = 78, gap = 36, col = (W - margem * 2 - gap) / 2;
            const xE = margem, xD = margem + col + gap;
            const disponivel = yPreco - 36 - y - ALT_FAIXA - GAP_FAIXA;
            const passo = Math.max(32, Math.min(50, disponivel / Math.max(1, carnes.length + .5)));
            const tam = Math.round(Math.min(33, passo * .7));
            faixa("ACOMPANHAMENTOS", xE, y, col);
            faixa("OPÇÕES DE CARNE", xD, y, col);
            const y0 = y + ALT_FAIXA + GAP_FAIXA + tam * .8;
            const fimE = lista(itensAcomp, xE, y0, () => col, passo, tam);
            lista(itensCarne, xD, y0, () => col, passo, tam);
            const raio = Math.min(170, (yPreco - 30 - fimE) / 2, col / 2 - 10);
            fotoRedonda(xE + col / 2, fimE + raio - tam * .3, raio);
        } else {
            // STATUS: listas uma embaixo da outra, foto redonda à direita dos acompanhamentos
            const raio = 205, cx = W - 80 - raio, cy = y + raio + 20;
            fotoRedonda(cx, cy, raio);
            const xL = 82, ENTRE = 46;
            const linhas = acomp.length + carnes.length;
            const sobra = yPreco - 40 - y - 2 * (ALT_FAIXA + GAP_FAIXA) - ENTRE;
            const passo = Math.max(36, Math.min(64, sobra / Math.max(1, linhas + 1)));
            const tam = Math.round(Math.min(44, passo * .72));
            const larguraEm = (yy) => (yy - tam < cy + raio + 10 ? cx - raio - 26 : W - 90) - xL;
            faixa("ACOMPANHAMENTOS", xL, y, 430);
            y = lista(itensAcomp, xL, y + ALT_FAIXA + GAP_FAIXA + tam * .8, larguraEm, passo, tam);
            y = Math.max(y + ENTRE - passo + tam * .3, cy + raio * .55);
            faixa("OPÇÕES DE CARNE", xL, y, 430);
            lista(itensCarne, xL, y + ALT_FAIXA + GAP_FAIXA + tam * .8, larguraEm, passo, tam);
        }

        // Preços
        const tams = p.tamanhos || [];
        const largP = Math.min(300, (W - 170 - (tams.length - 1) * 22) / Math.max(1, tams.length));
        let xP = (W - (largP * tams.length + 22 * (tams.length - 1))) / 2;
        tams.forEach((t) => {
            ctx.fillStyle = "#a31a14"; arred(ctx, xP, yPreco + 10, largP, 150, 30); ctx.fill();
            ctx.fillStyle = VERM; arred(ctx, xP, yPreco, largP, 150, 30); ctx.fill();
            ctx.fillStyle = "#fff"; ctx.textAlign = "center";
            ctx.font = F(700, 25); ctx.fillText(t.nome.toUpperCase(), xP + largP / 2, yPreco + 48);
            let tp = 56; ctx.font = F(900, tp);
            while (ctx.measureText(moeda(t.preco)).width > largP - 24 && tp > 30) { tp -= 2; ctx.font = F(900, tp); }
            ctx.fillText(moeda(t.preco), xP + largP / 2, yPreco + 116);
            xP += largP + 22;
        });
        // Rodapé
        const yR = yPreco + (status ? 245 : 215);
        ctx.textAlign = "center"; ctx.fillStyle = VERM; ctx.font = `${status ? 46 : 40}px Pacifico, cursive`;
        ctx.fillText("Comida caseira, feita com muito amor!", W / 2, yR);
        ctx.fillStyle = MARROM; ctx.font = F(700, status ? 32 : 28);
        ctx.fillText(`Peça pelo site ou no WhatsApp ${formatarTelefone(String(config.whatsapp).replace(/^55/, ""))}`, W / 2, yR + (status ? 60 : 48));
        if (status) { ctx.font = F(600, 30); ctx.fillText((config.linkSite || "").replace(/^https?:\/\//, ""), W / 2, yR + 108); }
    }
    function textoPost() {
        const p = doDia();
        const hoje = new Date();
        const data = `${DIAS_LONGOS[hoje.getDay()]}, ${hoje.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`;
        return [
            `🧡 *CARDÁPIO DO DIA — Amor na Panela* (${data})`, "",
            "🍚 *Acompanhamentos:*", ...(p.descricao || "").split("\n").filter(Boolean).map((a) => `• ${a}`), "",
            "🍗 *Opções de carne:*", ...opcoesAtivas(p).map((c) => `• ${c.nome}${Number(c.acrescimo) ? ` (+${moeda(c.acrescimo)})` : ""}`), "",
            `💰 ${(p.tamanhos || []).map((t) => `${t.nome}: *${moeda(t.preco)}*`).join(" · ")}`,
            `🛵 Entrega: ${(config.bairros || []).map((b) => `${b.nome} ${moeda(b.taxa)}`).join(" · ")} — ou retire no local`, "",
            `👉 Monte seu prato e peça aqui: ${config.linkSite}`,
        ].join("\n");
    }
    function renderPost() {
        document.querySelectorAll("#formato-post .chip").forEach((c) => c.classList.toggle("ativo", c.dataset.formato === formatoPost));
        desenharPost();
        $("post-texto").value = textoPost();
    }
    $("formato-post").addEventListener("click", (e) => { const c = e.target.closest(".chip"); if (c) { formatoPost = c.dataset.formato; renderPost(); } });
    const nomeArquivo = () => `cardapio-do-dia-${hojeISO()}-${formatoPost}.png`;
    $("post-baixar").addEventListener("click", () => {
        const a = document.createElement("a"); a.download = nomeArquivo(); a.href = $("canvas-post").toDataURL("image/png"); a.click();
    });
    $("post-compartilhar").addEventListener("click", () => {
        $("canvas-post").toBlob(async (blob) => {
            const arq = new File([blob], nomeArquivo(), { type: "image/png" });
            try { await navigator.clipboard.writeText($("post-texto").value); } catch (e) { /* ok */ }
            if (navigator.canShare && navigator.canShare({ files: [arq] })) {
                try { await navigator.share({ files: [arq], text: $("post-texto").value }); } catch (e) { /* cancelou */ }
            } else { $("post-baixar").click(); toast("Imagem baixada e texto copiado. É só colar no WhatsApp!"); }
        }, "image/png");
    });
    $("post-copiar").addEventListener("click", async () => {
        try { await navigator.clipboard.writeText($("post-texto").value); toast("Texto copiado! 📋"); }
        catch (e) { $("post-texto").select(); document.execCommand("copy"); toast("Texto copiado! 📋"); }
    });

    // ─── AJUSTES ─────────────────────────────────────────────────────────────
    const linhaTurno = (t) => `<div class="turno"><input type="text" class="t-nome" value="${esc(t.nome)}" placeholder="Ex.: Almoço"><input type="time" class="t-ini" value="${esc(t.inicio)}"><input type="time" class="t-fim" value="${esc(t.fim)}"><button type="button" class="tirar">✕</button></div>`;
    function renderAjustes() {
        $("aj-whats").value = formatarTelefone(String(config.whatsapp || "").replace(/^55/, ""));
        $("aj-endereco").value = config.endereco || "";
        $("aj-insta").value = config.instagram || "";
        $("aj-aviso").value = config.aviso || "";
        $("aj-entrega").checked = config.entrega !== false;
        $("aj-retirada").checked = config.retirada !== false;
        $("aj-bairros").innerHTML = (config.bairros || []).map((b) => linhaOpcao({ nome: b.nome, valor: b.taxa }, false)).join("");
        [$("aj-te1").value, $("aj-te2").value] = config.tempoEntrega || [40, 60];
        [$("aj-tr1").value, $("aj-tr2").value] = config.tempoRetirada || [20, 30];
        $("aj-dias").innerHTML = DIAS_CURTOS.map((d, i) => `<label><input type="checkbox" value="${i}" ${(config.dias || []).includes(i) ? "checked" : ""}><span>${d}</span></label>`).join("");
        $("aj-turnos").innerHTML = (config.turnos || []).map(linhaTurno).join("");
    }
    $("aj-whats").addEventListener("input", (e) => { e.target.value = formatarTelefone(e.target.value); e.target.classList.remove("erro"); });
    $("aj-add-bairro").addEventListener("click", () => $("aj-bairros").insertAdjacentHTML("beforeend", linhaOpcao({ nome: "", valor: "" }, false)));
    $("aj-add-turno").addEventListener("click", () => $("aj-turnos").insertAdjacentHTML("beforeend", linhaTurno({ nome: "", inicio: "", fim: "" })));
    $("aj-salvar").addEventListener("click", async () => {
        const fone = limparTelefone($("aj-whats").value);
        if (fone.length < 10) { $("aj-whats").classList.add("erro"); $("aj-whats").focus(); toast("Confira o WhatsApp: DDD + número."); return; }
        const turnos = [...document.querySelectorAll("#aj-turnos .turno")].map((t) => ({ nome: t.querySelector(".t-nome").value.trim() || "Horário", inicio: t.querySelector(".t-ini").value, fim: t.querySelector(".t-fim").value })).filter((t) => t.inicio && t.fim);
        if (turnos.some((t) => minutos(t.fim) <= minutos(t.inicio))) { toast("Um horário está com o fim antes do começo. Confira!"); return; }
        const num = (id, pad) => Math.max(5, Number($(id).value) || pad);
        const novo = {
            whatsapp: "55" + fone, endereco: $("aj-endereco").value.trim(), instagram: $("aj-insta").value.trim().replace(/^@/, ""),
            aviso: $("aj-aviso").value.trim(), entrega: $("aj-entrega").checked, retirada: $("aj-retirada").checked,
            bairros: lerLinhas($("aj-bairros")).filter((b) => b.nome).map((b) => ({ nome: b.nome, taxa: b.valor })),
            tempoEntrega: [num("aj-te1", 40), Math.max(num("aj-te1", 40), num("aj-te2", 60))],
            tempoRetirada: [num("aj-tr1", 20), Math.max(num("aj-tr1", 20), num("aj-tr2", 30))],
            dias: [...document.querySelectorAll("#aj-dias input:checked")].map((i) => Number(i.value)),
            turnos,
        };
        if (!novo.entrega && !novo.retirada) { toast("Deixe pelo menos entrega ou retirada ligada."); return; }
        await Dados.salvar("configuracoes", "geral", novo);
        config = { ...config, ...novo };
        renderTopo(); toast("Ajustes salvos! ✅");
    });
    $("aj-resetar").addEventListener("click", () => {
        if (!confirm("Voltar a demonstração ao começo? Os pedidos e mudanças feitos neste aparelho serão apagados.")) return;
        Dados.resetar(); location.reload();
    });
});
