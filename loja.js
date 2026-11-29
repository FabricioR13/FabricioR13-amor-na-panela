// ═════════════════════════════════════════════════════════════════════════════
//  AMOR NA PANELA — Loja (cardápio do dia, cardápio, sacolinha e WhatsApp)
//  TF Solutions
// ═════════════════════════════════════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", async () => {
    const $ = (id) => document.getElementById(id);

    // ─── DADOS ───────────────────────────────────────────────────────────────
    let produtos = [], categorias = [], config = { ...SEED_CONFIG };
    const carregar = async () => {
        const [prods, cats, conf] = await Promise.all([Dados.listar("produtos"), Dados.listar("categorias"), Dados.obter("configuracoes", "geral")]);
        produtos = prods.map((p) => ({ ...p, id: Number(p.id) })).sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999));
        categorias = cats.sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99));
        if (conf) config = { ...SEED_CONFIG, ...conf };
    };
    await carregar();

    // ─── ESTADO ──────────────────────────────────────────────────────────────
    let sacola = [];
    try { sacola = JSON.parse(sessionStorage.getItem("amor_sacola") || "[]"); } catch (e) { sacola = []; }
    let etapa = 1, tipo = config.entrega !== false ? "entrega" : "retirada", quando = "agora";
    let categoriaAtiva = "", termo = "";

    // ─── UTILITÁRIOS ─────────────────────────────────────────────────────────
    const linkZap = (msg) => `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msg)}`;
    const toast = (t) => { const el = $("toast"); el.textContent = t; el.classList.add("mostrar"); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("mostrar"), 2600); };
    const travar = () => document.body.classList.add("travado");
    const destravar = () => { if (!document.querySelector(".modal.aberto, .sacola.aberto")) document.body.classList.remove("travado"); };
    const guardarSacola = () => { try { sessionStorage.setItem("amor_sacola", JSON.stringify(sacola)); } catch (e) { /* ok */ } };
    const emojiDe = (prod) => categorias.find((c) => c.id === prod.categoria)?.emoji || "🍽️";
    const fotoHtml = (prod, classe = "") => prod.imagem
        ? `<img class="${classe}" src="${esc(prod.imagem)}" alt="${esc(prod.nome)}" loading="lazy" style="${prod.ajusteFoto === "inteira" ? "object-fit:contain;background:#fff6ec" : ""}">`
        : `<div class="sem-foto"><div><img src="images/logo.png" alt=""><span>${emojiDe(prod)}</span></div></div>`;
    const precisaEscolher = (prod) => (prod.tamanhos || []).length > 1 || opcoesAtivas(prod).length > 0;
    const pausa = () => config.pausado === true;
    const horario = () => situacaoHorario(config);

    // ─── TOPO, AVISOS E INFORMAÇÕES ──────────────────────────────────────────
    const aplicarConfig = () => {
        const h = horario();
        const status = pausa() ? "⏸️ Pedidos pausados por alguns minutinhos" : h.texto;
        $("topo-status").textContent = status;
        $("topo-status").classList.toggle("aberto", h.aberto && !pausa());
        $("status-loja").textContent = status;
        $("status-loja").classList.toggle("aberto", h.aberto && !pausa());
        const aviso = pausa() ? "A Rose deu uma pausa rapidinho. Você pode olhar o cardápio, os pedidos voltam já já. 🧡" : (config.aviso || "").trim();
        $("aviso-topo").hidden = !aviso;
        $("aviso-topo").textContent = aviso;
        $("aviso-topo").classList.toggle("pausa", pausa());

        $("lista-bairros").innerHTML = (config.bairros || []).map((b) => `<li><span>${esc(b.nome)}</span><b>${Number(b.taxa) ? moeda(b.taxa) : "Grátis"}</b></li>`).join("")
            + (config.retirada !== false ? `<li><span>Retirada no local</span><b>Grátis</b></li>` : "");
        const te = config.tempoEntrega || [40, 60], tr = config.tempoRetirada || [20, 30];
        $("info-tempo-entrega").textContent = `Chega em ${te[0]} a ${te[1]} minutos, em média.`;
        $("info-tempo-retirada").textContent = `Retirada fica pronta em ${tr[0]} a ${tr[1]} minutos. Também dá para agendar!`;
        const dias = (config.dias || []).slice().sort();
        const textoDias = dias.length === 6 && !dias.includes(0) ? "Segunda a sábado" : dias.map((d) => DIAS_CURTOS[d]).join(", ");
        $("lista-horarios").innerHTML = `<li><span><b>${textoDias}</b></span><span></span></li>` +
            (config.turnos || []).map((t) => `<li><span>${esc(t.nome)}</span><b>${horaBonita(minutos(t.inicio))} às ${horaBonita(minutos(t.fim))}</b></li>`).join("");
        $("btn-falar").href = linkZap(`Oi, ${config.nomeDona}! Vi o cardápio no site e queria tirar uma dúvida.`);
        $("link-outro-bairro").href = linkZap("Oi! Meu bairro não está na lista de entrega. Vocês entregam em: ");
        $("rodape-endereco").textContent = config.endereco || "";
        $("link-insta").href = `https://instagram.com/${config.instagram}`;
        $("link-insta").textContent = `📸 @${config.instagram}`;
        $("link-tf").href = `https://wa.me/${TF_SOLUTIONS_WHATSAPP}?text=${encodeURIComponent("Olá! Vi o site do Amor na Panela e queria saber mais sobre esse site/sistema.")}`;
        $("ret-endereco").textContent = config.endereco || "combinar pelo WhatsApp";
        const bairroAntes = $("bairro").value;
        $("bairro").innerHTML = `<option value="">Escolha seu bairro</option>` +
            (config.bairros || []).map((b, i) => `<option value="${i}">${esc(b.nome)} — ${Number(b.taxa) ? moeda(b.taxa) : "grátis"}</option>`).join("");
        $("bairro").value = bairroAntes;
        document.querySelector('.alt-btn[data-tipo="entrega"]').hidden = config.entrega === false;
        document.querySelector('.alt-btn[data-tipo="retirada"]').hidden = config.retirada === false;
    };

    // ─── CARDÁPIO DO DIA ─────────────────────────────────────────────────────
    const pratoDoDia = () => produtos.find((p) => p.categoria === "do-dia" && p.ativo !== false);
    const renderDoDia = () => {
        const p = pratoDoDia();
        $("do-dia").hidden = !p;
        if (!p) return;
        const hoje = new Date();
        $("dd-data").textContent = `${DIAS_LONGOS[hoje.getDay()].replace(/^./, (c) => c.toUpperCase())}, ${hoje.toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}`;
        $("dd-acomp").innerHTML = (p.descricao || "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => `<li><span>${esc(l)}</span></li>`).join("");
        $("dd-carnes").innerHTML = opcoesAtivas(p).map((o) => `<li><span>${esc(o.nome)}</span>${Number(o.acrescimo) ? `<small>+${moeda(o.acrescimo)}</small>` : ""}</li>`).join("");
        $("dd-foto").src = p.imagem || "images/prato-do-dia.jpg";
        $("dd-precos").innerHTML = (p.tamanhos || []).map((t) => `<div class="dd-preco"><small>${esc(t.nome)}</small><b>${moeda(t.preco)}</b></div>`).join("");
    };
    $("dd-montar").addEventListener("click", () => { const p = pratoDoDia(); if (p) abrirPrato(p.id); });

    // ─── CARDÁPIO ────────────────────────────────────────────────────────────
    const doCardapio = () => produtos.filter((p) => p.ativo !== false || p.esgotado) .filter((p) => p.categoria !== "do-dia");
    const esgotado = (p) => p.esgotado === true;
    const htmlCard = (p) => {
        const tam = p.tamanhos || [];
        const preco = tam.length > 1 ? `<small>a partir de</small>${moeda(precoMinimo(p))}` : moeda(precoMinimo(p));
        return `
        <article class="card${esgotado(p) ? " acabou" : ""}" data-abrir="${p.id}">
            <div class="card-foto">${fotoHtml(p)}<div class="selos">${esgotado(p) ? `<span class="selo acabou">Acabou hoje</span>` : p.destaque ? `<span class="selo">⭐ Mais pedido</span>` : ""}</div></div>
            <div class="card-corpo">
                <h4 class="card-nome">${esc(p.nome)}</h4>
                ${p.descricao ? `<p class="card-desc">${esc(p.descricao)}</p>` : ""}
                <div class="card-rodape">
                    <span class="card-preco">${preco}</span>
                    <button class="card-botao" type="button" data-add="${p.id}" ${esgotado(p) ? "disabled" : ""}>${esgotado(p) ? "Acabou" : precisaEscolher(p) ? "Escolher" : "+ Adicionar"}</button>
                </div>
            </div>
        </article>`;
    };
    const categoriasComPrato = () => categorias.filter((c) => c.id !== "do-dia" && doCardapio().some((p) => p.categoria === c.id));
    const renderChips = () => {
        $("chips").innerHTML = (pratoDoDia() ? `<button class="chip" data-ir="do-dia">🍲 Do dia</button>` : "")
            + `<button class="chip ${categoriaAtiva ? "" : "ativo"}" data-cat="">Tudo</button>`
            + categoriasComPrato().map((c) => `<button class="chip ${categoriaAtiva === c.id ? "ativo" : ""}" data-cat="${c.id}">${c.emoji || ""} ${esc(c.nome)}</button>`).join("");
    };
    const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const renderCardapio = () => {
        const t = semAcento(termo.trim());
        const filtra = (l) => t ? l.filter((p) => semAcento(p.nome + " " + (p.descricao || "")).includes(t)) : l;
        const dest = doCardapio().filter((p) => p.destaque && !esgotado(p));
        $("destaques").hidden = !!t || !!categoriaAtiva || !dest.length;
        $("trilho-destaques").innerHTML = dest.map(htmlCard).join("");
        let total = 0;
        $("lista-categorias").innerHTML = categoriasComPrato().filter((c) => !categoriaAtiva || c.id === categoriaAtiva).map((c) => {
            const lista = filtra(doCardapio().filter((p) => p.categoria === c.id)).sort((a, b) => (esgotado(a) ? 1 : 0) - (esgotado(b) ? 1 : 0));
            total += lista.length;
            if (!lista.length) return "";
            return `<section class="secao" id="cat-${c.id}">
                <h3>${c.emoji || ""} ${esc(c.nome)}</h3>
                ${c.descricao ? `<p class="sec-desc">${esc(c.descricao)}</p>` : ""}
                <div class="grade">${lista.map(htmlCard).join("")}</div>
            </section>`;
        }).join("");
        $("sem-resultado").hidden = total > 0;
    };
    $("chips").addEventListener("click", (e) => {
        const b = e.target.closest(".chip");
        if (!b) return;
        if (b.dataset.ir) { $(b.dataset.ir).scrollIntoView({ behavior: "smooth" }); return; }
        categoriaAtiva = b.dataset.cat;
        renderChips(); renderCardapio();
        $("cardapio").scrollIntoView({ behavior: "smooth" });
    });
    $("busca").addEventListener("input", (e) => { termo = e.target.value; categoriaAtiva = ""; renderChips(); renderCardapio(); });
    // Sombra na barra de busca quando ela gruda no topo
    new IntersectionObserver(([e]) => $("barra-filtros").classList.toggle("grudada", e.intersectionRatio < 1), { rootMargin: "-62px 0px 0px 0px", threshold: [1] }).observe($("barra-filtros"));

    document.addEventListener("click", (e) => {
        const add = e.target.closest("[data-add]");
        if (add) {
            e.stopPropagation();
            const p = produtos.find((x) => x.id === Number(add.dataset.add));
            if (!p) return;
            if (precisaEscolher(p)) abrirPrato(p.id);
            else adicionar(p, 0, null, "", 1);
            return;
        }
        const abrir = e.target.closest("[data-abrir]");
        if (abrir) abrirPrato(Number(abrir.dataset.abrir));
    });

    // ─── MODAL DO PRATO ──────────────────────────────────────────────────────
    let mp = null, mpTam = 0, mpOp = null, mpQtd = 1;
    const precoAtual = () => {
        const base = Number(mp.tamanhos?.[mpTam]?.preco) || 0;
        const extra = Number(opcoesAtivas(mp).find((o) => o.nome === mpOp)?.acrescimo) || 0;
        return base + extra;
    };
    const atualizarModal = () => {
        $("mp-qtd").textContent = mpQtd;
        $("mp-total").textContent = moeda(precoAtual() * mpQtd);
        document.querySelectorAll("#mp-tamanhos .opcao").forEach((el, i) => el.classList.toggle("marcada", i === mpTam));
        document.querySelectorAll("#mp-opcoes .opcao").forEach((el) => el.classList.toggle("marcada", el.dataset.valor === mpOp));
    };
    const abrirPrato = (id) => {
        const p = produtos.find((x) => x.id === id);
        if (!p) return;
        mp = p; mpTam = 0; mpOp = null; mpQtd = 1;
        $("mp-foto").innerHTML = fotoHtml(p);
        $("mp-nome").textContent = p.nome;
        $("mp-desc").textContent = p.categoria === "do-dia" ? "Acompanhamentos de hoje: " + (p.descricao || "").split("\n").filter(Boolean).join(", ") + "." : p.descricao || "";
        const tam = p.tamanhos || [];
        $("mp-grupo-tam").hidden = tam.length < 2;
        $("mp-tamanhos").innerHTML = tam.map((t, i) => `<label class="opcao"><input type="radio" name="mp-tam" value="${i}" ${i === 0 ? "checked" : ""}><span>${esc(t.nome)}</span><b>${moeda(t.preco)}</b></label>`).join("");
        const ops = opcoesAtivas(p);
        $("mp-grupo-op").hidden = !ops.length;
        $("mp-grupo-op").classList.remove("erro");
        $("mp-op-titulo").textContent = p.opcoes?.titulo || "Escolha uma opção";
        $("mp-op-obrig").textContent = p.opcoes?.obrigatorio ? "obrigatório" : "opcional";
        $("mp-op-obrig").classList.toggle("opcional", !p.opcoes?.obrigatorio);
        $("mp-opcoes").innerHTML = (p.opcoes?.obrigatorio ? "" : `<label class="opcao" data-valor=""><input type="radio" name="mp-op" value="" checked><span>Não, obrigado(a)</span></label>`)
            + ops.map((o) => `<label class="opcao" data-valor="${esc(o.nome)}"><input type="radio" name="mp-op" value="${esc(o.nome)}"><span>${esc(o.nome)}</span>${Number(o.acrescimo) ? `<b>+ ${moeda(o.acrescimo)}</b>` : ""}</label>`).join("");
        if (!p.opcoes?.obrigatorio) mpOp = "";
        $("mp-obs").value = "";
        $("mp-adicionar").disabled = esgotado(p);
        atualizarModal();
        $("modal-prato").classList.add("aberto"); $("fundo-prato").classList.add("aberto"); travar();
        $("modal-prato").querySelector(".mp-corpo").scrollTop = 0;
        history.replaceState(null, "", `#prato-${p.id}`);
    };
    const fecharPrato = () => {
        $("modal-prato").classList.remove("aberto"); $("fundo-prato").classList.remove("aberto"); destravar();
        if (location.hash.startsWith("#prato-")) history.replaceState(null, "", location.pathname);
    };
    $("mp-tamanhos").addEventListener("change", (e) => { mpTam = Number(e.target.value); atualizarModal(); });
    $("mp-opcoes").addEventListener("change", (e) => { mpOp = e.target.value; $("mp-grupo-op").classList.remove("erro"); atualizarModal(); });
    $("mp-menos").addEventListener("click", () => { if (mpQtd > 1) { mpQtd--; atualizarModal(); } });
    $("mp-mais").addEventListener("click", () => { if (mpQtd < 20) { mpQtd++; atualizarModal(); } });
    $("mp-adicionar").addEventListener("click", () => {
        if (mp.opcoes?.obrigatorio && opcoesAtivas(mp).length && !mpOp) {
            $("mp-grupo-op").classList.add("erro");
            $("mp-grupo-op").scrollIntoView({ behavior: "smooth", block: "center" });
            toast(`${mp.opcoes.titulo}: escolha uma opção 🙂`);
            return;
        }
        if (adicionar(mp, mpTam, mpOp, $("mp-obs").value.trim(), mpQtd)) fecharPrato();
    });
    $("mp-fechar").addEventListener("click", fecharPrato);
    $("fundo-prato").addEventListener("click", fecharPrato);
    $("mp-compartilhar").addEventListener("click", async () => {
        const url = `${location.origin}${location.pathname}#prato-${mp.id}`;
        const texto = `Olha esse prato do Amor na Panela: ${mp.nome} 😋`;
        if (navigator.share) { try { await navigator.share({ title: mp.nome, text: texto, url }); } catch (e) { /* cancelou */ } }
        else { try { await navigator.clipboard.writeText(`${texto}\n${url}`); toast("Link copiado! É só colar no WhatsApp."); } catch (e) { toast(url); } }
    });

    // ─── SACOLINHA ───────────────────────────────────────────────────────────
    const adicionar = (p, iTam, opcao, obs, qtd) => {
        if (esgotado(p)) return false;
        const t = (p.tamanhos || [])[iTam] || { nome: "", preco: 0 };
        const extra = Number(opcoesAtivas(p).find((o) => o.nome === opcao)?.acrescimo) || 0;
        const chave = [p.id, t.nome, opcao || "", obs].join("|");
        const ja = sacola.find((i) => i.chave === chave);
        if (ja) ja.qtd += qtd;
        else sacola.push({ chave, id: p.id, nome: p.nome, imagem: p.imagem, emoji: emojiDe(p), tamanho: t.nome, opcao: opcao || "", obs, preco: (Number(t.preco) || 0) + extra, qtd });
        atualizarSacola();
        const c = $("sacola-qtd"); c.classList.remove("pulo"); void c.offsetWidth; c.classList.add("pulo");
        toast(`✓ ${p.nome} na sacolinha`);
        return true;
    };
    const detalhe = (i) => [i.tamanho, i.opcao].filter(Boolean).join(" · ");
    const calcular = () => {
        const sub = sacola.reduce((a, i) => a + i.preco * i.qtd, 0);
        const b = (config.bairros || [])[$("bairro").value];
        const taxa = tipo === "entrega" && b ? Number(b.taxa) || 0 : 0;
        return { sub, taxa, temBairro: tipo === "entrega" && !!b, total: sub + taxa };
    };
    const atualizarSacola = () => {
        guardarSacola();
        const qtd = sacola.reduce((a, i) => a + i.qtd, 0);
        $("sc-itens").innerHTML = sacola.length ? sacola.map((i) => `
            <div class="item" data-chave="${esc(i.chave)}">
                <div class="item-foto">${i.imagem ? `<img src="${esc(i.imagem)}" alt="">` : i.emoji}</div>
                <div>
                    <div class="item-nome">${esc(i.nome)}</div>
                    ${detalhe(i) ? `<div class="item-det">${esc(detalhe(i))}</div>` : ""}
                    ${i.obs ? `<div class="item-det">📝 ${esc(i.obs)}</div>` : ""}
                    <div class="item-preco">${moeda(i.preco * i.qtd)}</div>
                </div>
                <div class="qtd"><button type="button" data-q="-1" aria-label="Menos">${i.qtd === 1 ? "🗑" : "−"}</button><span>${i.qtd}</span><button type="button" data-q="1" aria-label="Mais">+</button></div>
            </div>`).join("")
            : `<div class="vazio"><div>🍲</div>Sua sacolinha está vazia.<br>Escolha uma comidinha no cardápio!</div>`;
        const c = calcular();
        $("t-sub").textContent = moeda(c.sub);
        $("linha-taxa").hidden = !c.temBairro;
        $("t-taxa").textContent = c.taxa ? moeda(c.taxa) : "Grátis";
        $("t-total").textContent = moeda(c.total);
        $("sacola-qtd").textContent = qtd;
        $("barra-qtd").textContent = `${qtd} ${qtd === 1 ? "item" : "itens"}`;
        $("barra-total").textContent = moeda(c.total);
        $("barra-sacola").hidden = !sacola.length || $("sacola").classList.contains("aberto");
        atualizarBotao();
        if (etapa === 3) renderResumo();
    };
    $("sc-itens").addEventListener("click", (e) => {
        const b = e.target.closest("button[data-q]");
        if (!b) return;
        const item = sacola.find((i) => i.chave === b.closest(".item").dataset.chave);
        item.qtd += Number(b.dataset.q);
        if (item.qtd <= 0) sacola = sacola.filter((i) => i !== item);
        atualizarSacola();
    });

    const abrirSacola = () => { irEtapa(1); $("sacola").classList.add("aberto"); $("fundo-sacola").classList.add("aberto"); $("barra-sacola").hidden = true; travar(); };
    const fecharSacola = () => { $("sacola").classList.remove("aberto"); $("fundo-sacola").classList.remove("aberto"); destravar(); atualizarSacola(); };
    $("btn-sacola").addEventListener("click", abrirSacola);
    $("barra-sacola").addEventListener("click", abrirSacola);
    $("sc-fechar").addEventListener("click", fecharSacola);
    $("fundo-sacola").addEventListener("click", fecharSacola);
    $("sc-continuar-comprando").addEventListener("click", () => { fecharSacola(); $("cardapio").scrollIntoView({ behavior: "smooth" }); });

    // Etapas
    const TITULOS = ["Sua sacolinha", "Como você quer receber?", "Quase lá!"];
    const irEtapa = (n) => {
        etapa = n;
        [1, 2, 3].forEach((i) => { $(`etapa-${i}`).hidden = i !== n; });
        document.querySelectorAll("#etapas li").forEach((li, i) => { li.classList.toggle("ativa", i + 1 === n); li.classList.toggle("feita", i + 1 < n); });
        $("sc-titulo").textContent = TITULOS[n - 1];
        $("sc-voltar").classList.toggle("visivel", n > 1);
        if (n === 2) prepararQuando();
        if (n === 3) renderResumo();
        atualizarBotao();
        document.querySelector(".sacola-corpo").scrollTop = 0;
    };
    const fechadoAgora = () => pausa() ? "Os pedidos estão pausados por alguns minutinhos. Tente de novo já já!" : "";
    const atualizarBotao = () => {
        const b = $("sc-avancar");
        const f = fechadoAgora();
        $("sc-fechado").hidden = !f; $("sc-fechado").textContent = f;
        b.disabled = !sacola.length || !!f;
        b.textContent = etapa === 1 ? "Continuar" : etapa === 2 ? "Continuar para o pagamento" : `💬 Enviar pedido no WhatsApp · ${moeda(calcular().total)}`;
        b.classList.toggle("btn-zap", etapa === 3);
    };
    $("sc-voltar").addEventListener("click", () => irEtapa(Math.max(1, etapa - 1)));

    // Entrega x retirada
    document.querySelectorAll(".alt-btn").forEach((b) => b.addEventListener("click", () => {
        tipo = b.dataset.tipo;
        document.querySelectorAll(".alt-btn").forEach((x) => x.classList.toggle("ativo", x === b));
        $("campos-entrega").hidden = tipo !== "entrega";
        $("campos-retirada").hidden = tipo !== "retirada";
        prepararQuando(); atualizarSacola();
    }));
    $("bairro").addEventListener("change", () => { $("bairro").classList.remove("erro"); atualizarSacola(); });
    $("endereco").addEventListener("input", () => $("endereco").classList.remove("erro"));

    // Quando: o quanto antes (se estiver aberto) ou agendar dia e horário
    const diasAgendaveis = () => {
        const lista = [];
        for (let d = 0; d < 7; d++) {
            const dia = new Date(); dia.setDate(dia.getDate() + d);
            const iso = isoDia(dia);
            if (horariosDoDia(config, iso, tipo).length) lista.push({ iso, texto: d === 0 ? "Hoje" : d === 1 ? "Amanhã" : `${DIAS_LONGOS[dia.getDay()]} (${String(dia.getDate()).padStart(2, "0")}/${String(dia.getMonth() + 1).padStart(2, "0")})` });
        }
        return lista;
    };
    const prepararQuando = () => {
        const aberto = horario().aberto;
        const btnAgora = document.querySelector('.quando-btn[data-quando="agora"]');
        btnAgora.disabled = !aberto;
        if (!aberto) quando = "agendar";
        document.querySelectorAll(".quando-btn").forEach((x) => x.classList.toggle("ativo", x.dataset.quando === quando));
        $("campos-agendar").hidden = quando !== "agendar";
        const diaAntes = $("ag-dia").value;
        const dias = diasAgendaveis();
        $("ag-dia").innerHTML = dias.map((d) => `<option value="${d.iso}">${d.texto}</option>`).join("");
        if (dias.some((d) => d.iso === diaAntes)) $("ag-dia").value = diaAntes;
        preencherHoras();
    };
    const preencherHoras = () => {
        const antes = $("ag-hora").value;
        const hs = $("ag-dia").value ? horariosDoDia(config, $("ag-dia").value, tipo) : [];
        let turnoAtual = "";
        $("ag-hora").innerHTML = hs.map((h) => {
            const grupo = h.turno !== turnoAtual ? `${turnoAtual ? "</optgroup>" : ""}<optgroup label="${esc(h.turno)}">` : "";
            turnoAtual = h.turno;
            return `${grupo}<option value="${h.valor}">${h.texto}</option>`;
        }).join("") + (turnoAtual ? "</optgroup>" : "");
        if (hs.some((h) => String(h.valor) === antes)) $("ag-hora").value = antes;
        atualizarPrevisao();
    };
    document.querySelectorAll(".quando-btn").forEach((b) => b.addEventListener("click", () => { if (b.disabled) return; quando = b.dataset.quando; prepararQuando(); }));
    $("ag-dia").addEventListener("change", preencherHoras);
    $("ag-hora").addEventListener("change", atualizarPrevisao);
    function textoQuando() {
        if (quando === "agora") return "O quanto antes";
        const op = $("ag-dia").selectedOptions[0];
        return op && $("ag-hora").value ? `${op.textContent} às ${horaBonita(Number($("ag-hora").value))}` : "";
    }
    function atualizarPrevisao() {
        const el = $("previsao");
        const [a, b] = tipo === "entrega" ? config.tempoEntrega || [40, 60] : config.tempoRetirada || [20, 30];
        el.classList.remove("alerta");
        if (quando === "agora") {
            const agora = new Date(), m = agora.getHours() * 60 + agora.getMinutes();
            el.innerHTML = tipo === "entrega"
                ? `🛵 Previsão: chega entre <b>${horaBonita(m + a)}</b> e <b>${horaBonita(m + b)}</b> (${a} a ${b} min).`
                : `🏠 Previsão: fica pronto entre <b>${horaBonita(m + a)}</b> e <b>${horaBonita(m + b)}</b>. A Rose te avisa no WhatsApp quando estiver pronto.`;
        } else if (textoQuando()) {
            el.innerHTML = `📅 ${tipo === "entrega" ? "Entrega" : "Retirada"} agendada para <b>${esc(textoQuando())}</b>.`;
        } else {
            el.innerHTML = "Não temos horário livre para agendar nos próximos dias. Chame a Rose no WhatsApp 🙂"; el.classList.add("alerta");
        }
        if (!horario().aberto && quando === "agendar") el.innerHTML = `⏰ ${esc(horario().texto)}. ` + el.innerHTML;
    }

    // Pagamento e dados
    $("cli-tel").addEventListener("input", (e) => { e.target.value = formatarTelefone(e.target.value); e.target.classList.remove("erro"); });
    $("cli-nome").addEventListener("input", () => { $("cli-nome").classList.remove("erro"); renderResumo(); });
    document.querySelectorAll('input[name="pag"]').forEach((r) => r.addEventListener("change", () => {
        $("pagamentos").classList.remove("erro");
        $("campo-troco").hidden = r.value !== "Dinheiro";
        renderResumo();
    }));
    $("troco").addEventListener("input", () => renderResumo());
    const pagamentoTexto = () => {
        const p = document.querySelector('input[name="pag"]:checked')?.value || "";
        const troco = Number(String($("troco").value).replace(/[^\d,.]/g, "").replace(",", "."));
        return p === "Dinheiro" && troco > 0 ? `Dinheiro (troco para ${moeda(troco)})` : p;
    };
    function renderResumo() {
        const c = calcular();
        const b = (config.bairros || [])[$("bairro").value];
        $("resumo").innerHTML = `<h4>📋 Resumo</h4>
            <p>${sacola.map((i) => `${i.qtd}x ${esc(i.nome)}`).join(", ")}</p>
            <p>${tipo === "entrega" ? `🛵 Entrega em ${esc(b?.nome || "")}: ${esc($("endereco").value)}` : `🏠 Retirada: ${esc(config.endereco || "")}`}</p>
            <p>⏰ ${esc(textoQuando())}</p>
            <p><b>Total: ${moeda(c.total)}</b></p>`;
        atualizarBotao();
    }

    // Validação de cada etapa
    const marcar = (el) => { el.classList.add("erro"); el.focus(); };
    const validarEtapa2 = () => {
        if (tipo === "entrega") {
            if ($("bairro").value === "") { marcar($("bairro")); toast("Escolha o seu bairro 🙂"); return false; }
            if ($("endereco").value.trim().length < 5) { marcar($("endereco")); toast("Coloque a rua e o número para a entrega."); return false; }
        }
        if (!textoQuando()) { toast("Escolha o dia e o horário."); return false; }
        return true;
    };
    const validarEtapa3 = () => {
        if ($("cli-nome").value.trim().length < 2) { marcar($("cli-nome")); toast("Como podemos te chamar?"); return false; }
        if (!celularValido($("cli-tel").value)) { marcar($("cli-tel")); toast("Confira o WhatsApp: DDD + 9 dígitos."); return false; }
        if (!document.querySelector('input[name="pag"]:checked')) { $("pagamentos").classList.add("erro"); toast("Escolha a forma de pagamento."); return false; }
        return true;
    };

    $("sc-avancar").addEventListener("click", async () => {
        if (etapa === 1) { if (sacola.length) irEtapa(2); return; }
        if (etapa === 2) { if (validarEtapa2()) irEtapa(3); return; }
        if (!validarEtapa3() || !validarEtapa2()) return;
        // Abre o WhatsApp já no clique (o celular não bloqueia) e grava o pedido para o painel
        const pedido = await montarPedido();
        const url = linkZap(mensagemPedido(pedido));
        window.open(url, "_blank");
        $("ok-codigo").textContent = pedido.codigo;
        $("ok-zap").href = url;
        try { await Dados.salvar("pedidos", pedido.codigo, pedido); } catch (e) { console.warn(e); }
        try { localStorage.setItem("amor_cliente", JSON.stringify({ nome: pedido.cliente, tel: pedido.telefone, bairro: $("bairro").value, endereco: $("endereco").value, referencia: $("referencia").value })); } catch (e) { /* ok */ }
        sacola = []; atualizarSacola(); fecharSacola();
        $("modal-ok").classList.add("aberto"); $("fundo-ok").classList.add("aberto"); travar();
    });
    const fecharOk = () => { $("modal-ok").classList.remove("aberto"); $("fundo-ok").classList.remove("aberto"); destravar(); irEtapa(1); };
    $("ok-fechar").addEventListener("click", fecharOk);
    $("fundo-ok").addEventListener("click", fecharOk);

    let ultimoNumero = 1042;
    const montarPedido = async () => {
        try { const ps = await Dados.listar("pedidos"); ps.forEach((p) => { const n = Number(String(p.codigo).replace(/\D/g, "")); if (n > ultimoNumero) ultimoNumero = n; }); } catch (e) { /* ok */ }
        const c = calcular();
        const b = (config.bairros || [])[$("bairro").value];
        return {
            codigo: `AP-${++ultimoNumero}`, status: "novo", criadoEm: new Date().toISOString(),
            cliente: $("cli-nome").value.trim(), telefone: formatarTelefone($("cli-tel").value),
            tipo, bairro: tipo === "entrega" ? b?.nome || "" : "", endereco: tipo === "entrega" ? $("endereco").value.trim() : "",
            referencia: tipo === "entrega" ? $("referencia").value.trim() : "", quando: textoQuando(),
            pagamento: pagamentoTexto(),
            itens: sacola.map((i) => ({ id: i.id, nome: i.nome, detalhe: detalhe(i), obs: i.obs, qtd: i.qtd, preco: i.preco })),
            subtotal: c.sub, taxa: c.taxa, total: c.total,
        };
    };
    const mensagemPedido = (p) => {
        const linha = "━━━━━━━━━━━━";
        const itens = p.itens.map((i) => `*${i.qtd}x ${i.nome}* — ${moeda(i.preco * i.qtd)}${i.detalhe ? `\n   ${i.detalhe}` : ""}${i.obs ? `\n   📝 ${i.obs}` : ""}`).join("\n");
        const [a, b] = tipo === "entrega" ? config.tempoEntrega || [40, 60] : config.tempoRetirada || [20, 30];
        return [
            `🧡 *Pedido ${p.codigo} — Amor na Panela*`, linha, itens, linha,
            `Subtotal: ${moeda(p.subtotal)}`,
            p.tipo === "entrega" ? `Entrega (${p.bairro}): ${p.taxa ? moeda(p.taxa) : "grátis"}` : "",
            `*Total: ${moeda(p.total)}*`, linha,
            p.tipo === "entrega" ? `🛵 *Entrega* — ${p.bairro}\n📍 ${p.endereco}${p.referencia ? ` (${p.referencia})` : ""}` : `🏠 *Vou buscar* — ${config.endereco || ""}`,
            `⏰ *Quando:* ${p.quando}${p.quando === "O quanto antes" ? ` (previsão de ${a} a ${b} min)` : ""}`,
            `💳 *Pagamento:* ${p.pagamento}`,
            `👤 ${p.cliente} · ${p.telefone}`,
        ].filter(Boolean).join("\n");
    };

    // Dados da última compra (a cliente não precisa digitar tudo de novo)
    try {
        const ult = JSON.parse(localStorage.getItem("amor_cliente") || "null");
        if (ult) { $("cli-nome").value = ult.nome || ""; $("cli-tel").value = ult.tel || ""; $("endereco").value = ult.endereco || ""; $("referencia").value = ult.referencia || ""; }
        aplicarConfig();
        if (ult && ult.bairro !== undefined) $("bairro").value = ult.bairro;
    } catch (e) { aplicarConfig(); }

    // ─── INÍCIO ──────────────────────────────────────────────────────────────
    renderDoDia(); renderChips(); renderCardapio(); atualizarSacola();
    if (tipo === "retirada") document.querySelector('.alt-btn[data-tipo="retirada"]').click();
    const abrirPeloLink = () => { const m = location.hash.match(/^#prato-(\d+)/); if (m) abrirPrato(Number(m[1])); };
    abrirPeloLink();
    window.addEventListener("hashchange", abrirPeloLink);

    // Confere a cada 30 s se a Rose pausou, mudou o cardápio do dia ou o horário virou
    setInterval(async () => {
        if (document.querySelector(".modal.aberto, .sacola.aberto")) return;
        try { await carregar(); } catch (e) { return; }
        aplicarConfig(); renderDoDia(); renderChips(); renderCardapio(); atualizarBotao();
    }, 30000);
});
