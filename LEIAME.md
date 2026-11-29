# Amor na Panela — catálogo + painel (demonstração)

Catálogo de marmitas da **Rose (Amor na Panela)**, feito pela **TF Solutions**.
HTML/JS puro, igual aos outros catálogos da TF: abre direto no navegador, sem instalar nada.

## Como mostrar para a Rose
1. Publique a pasta `catalogo` (Cloudflare Pages ou GitHub Pages) ou abra o `index.html` no navegador.
2. **Site da cliente:** `index.html`
3. **Painel da Rose:** `admin.html` (ou `/painel`) — senha da demonstração: **1234**
4. Faça um pedido no site e abra o painel **no mesmo celular**: o pedido aparece lá com "plim".
   (Na demonstração tudo fica salvo no próprio aparelho. Em Ajustes tem "Restaurar a demonstração".)

## O que tem no site
- **Cardápio do dia** em destaque, no estilo das postagens amarelas dela (acompanhamentos, opções de carne com acréscimo e os 3 preços)
- Aberto/fechado pelo horário (almoço 11h–15h e janta 19h–22h, seg a sáb). Fechado: dá para **agendar**
- Cardápio completo com busca fixa, categorias, "Os mais pedidos" e "Acabou hoje"
- Montar o prato: tamanho, opção (carne/acompanhamento), observação e quantidade
- Sacolinha em 3 passos: Itens → Entrega (bairro com taxa, previsão de horário) → Pagamento (troco)
- Validação do WhatsApp (só números, 11 dígitos, formata sozinho)
- Pedido pronto no WhatsApp da Rose, com código (AP-1043)
- Link próprio de cada prato (`#prato-2`) e botão para mandar o prato para alguém
- Prévia do link no WhatsApp (`images/previa-link.jpg`, 1200×630)

## O que tem no painel
- **Início:** vendido hoje/mês, pedidos para confirmar, gráfico da semana, pratos mais pedidos
- **Pedidos:** Confirmar → Na panela → Saiu/Pronto → Entregue, com botão "💬 Avisar" (mensagem pronta para a cliente)
- **Pausar pedidos** no topo (o site avisa as clientes na hora)
- **Do dia:** troca acompanhamentos (com sugestões), liga/desliga carnes, preços e foto do dia
- **Post do dia:** gera a imagem do cardápio do dia (feed 4:5 ou status 9:16) + texto pronto para os grupos
- **Cardápio:** Acabou hoje, No site/Fora do site, ⭐ mais pedidos, Editar, **Duplicar**, foto (Preencher / Foto inteira)
- **Ajustes:** WhatsApp, endereço, bairros e taxas, tempos, dias e horários, aviso no topo
- App na tela inicial: Chrome → "Instalar app" (nome "Amor na Panela Painel")

## Antes de publicar de verdade
- Trocar `amornapanela.tfsolutions.com.br` nas tags `og:` do `index.html` e do `admin.html` pelo endereço final
- Ligar o Firebase (projeto na conta da cliente, lista de admins, regras) — mesma estrutura do Açaí da Bru/Olimpo
- Ao mudar `.js`/`.css`, trocar a versão `?v=20261128a` nas páginas

A versão antiga (Next.js + Postgres e a `versao-html`) continua na pasta, sem mudanças.
