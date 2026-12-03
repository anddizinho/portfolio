# Bio — Media kit lateral

## Conteúdo e origem

- Descrição principal: texto fornecido pelo usuário em 03/12/2026.
- Casas: conferidas visualmente na página 2 do PDF original `public/sites/bio/documents/mediakit-xandrielly-xandon.pdf`.
- Festas e circulação: recuperadas da conversa **Identidade de Xandrielly Xandon**, de 30/11/2026. A referência a Palmas corresponde ao anúncio do Halloween do Lanterna de 2026; a lista é editável no dashboard.
- Biografia: informações fornecidas pelo usuário nesta conversa e nas conversas **Identidade de Xandrielly Xandon** e **Abordagem para show DJ drag**.
- Não foram incorporadas propostas ainda não aprovadas, como novos formatos de contratação, cachês ou números de audiência.

Links recuperados e usados no painel:

- CARAS Brasil: https://www.youtube.com/watch?v=h5GLktqpiuc
- Revista Fórum: https://revistaforum.com.br/lgbtqiap/concurso-de-drag-queens-promete-agitar-sao-paulo/
- Globo / BusinessLand: https://businessland.com.br/case/falas-de-orgulho/
- Reuters: https://www.reutersconnect.com/item/people-celebrate-lgbtq-pride-parade-in-sao-paulo/dGFnOnJldXRlcnMuY29tLDIwMjQ6bmV3c21sX1JDMjAzOEFMSkRCQg
- Associated Press: https://apnews.com/article/27c64e4b89da74b371e5b33fb401103f

O case BusinessLand e o registro Reuters foram reabertos; a matéria Fórum foi localizada novamente na busca. A página AP não permitiu leitura automatizada nesta revisão; seu link foi preservado a partir da conversa anterior. As matérias fotográficas não creditam a artista nominalmente; a associação das imagens à artista foi informada pelo usuário naquela conversa. Não se atribui prêmio individual à artista.

## Assets

As sete fotografias originais foram copiadas sem alteração para `public/sites/bio/press/photo-1.jpg` a `photo-7.jpg`.

Moldura gerada com a ferramenta integrada de imagem, com alpha preservado: `public/sites/bio/press/ink-frame.png`.

Prompt final utilizado:

> Create a production website overlay asset: a vertical portrait photographic border, aspect ratio 2:3, transparent PNG with completely transparent large central opening covering 80% of canvas. Black ink only. Cyber sigilism, techno occultism, analog photocopy glitch. Fine organic curved spikes, long liquid elliptical arcs, mirrored imperfect ink wisps, small stains and xerox grain along four edges, inspired by an abstract black liquid sigil floating on a pale background. No writing, no symbols with known religious meaning, no photographs, no background fill, no shadow box. Thin asymmetric edges with rich analog ink detail; keep center empty and transparent to overlay portrait photography. Border entire perimeter must remain within image with breathing room. Elegant fluid distorted circular strokes rather than angular metal frame. Output a single frame.

Quatro variações reutilizáveis da textura são aplicadas em SVG/CSS, com sementes e deslocamentos diferentes, espelhamento e rotação. As fotos não recebem deformação.

## Comportamento

- Bio sem rolagem, vídeo com `object-fit: cover` e viewport sem zoom por gestos.
- Media kit desloca o centro do fundo até a borda esquerda em todas as resoluções. O canvas tem 200vw e desloca -50% da própria largura; continua preenchendo a tela, sem deformar o vídeo. Os conteúdos sobrepõem o vídeo sem painel branco.
- Área com rolagem própria, seta de retorno no alto à esquerda com a mesma textura de tinta, retorno também por Escape. Não existe retorno no rodapé.
- Vídeo de apresentação flutuante, fixo na tela, com inclinação de -7 graus e moldura. O conteúdo rola por baixo dele.
- Todas as fotos compõem um único mosaico sobreposto, após a biografia; cada foto conserva sua moldura e tem rotação própria.
- Casas têm flip em 3D com inversão de preto/branco. Uma seleção por vez, compatível com toque.
- Vídeo inicial ainda não fornecido: espaço reservado com poster, editável no dashboard.
- O PDF original permanece preservado; o botão principal passa a abrir o painel.
- Nenhuma alteração na estrutura do banco ou nas permissões de acesso.

## Formulário de booking

Campos: nome, e-mail, evento, cidade, data, formato, orçamento opcional e mensagem. Envio via FormSubmit AJAX; não usa tokens e não exige servidor do GitHub Pages. Documentação: https://formsubmit.co/ e https://formsubmit.co/ajax-documentation . O serviço requer ativação do destinatário por e-mail no primeiro uso. Os testes de envio desta sessão receberam 403/timeout; não foi confirmado recebimento no destino. A interface só confirma encaminhamento após resposta positiva do serviço, preserva os campos em caso de falha e oferece link mailto com todos os campos preenchidos. Esse link abre o aplicativo de e-mail do visitante, que conclui o envio manualmente. Não alegar entrega automática validada.

Logos hospedados localmente, sem requests de terceiros durante a exibição:

- CARAS: https://caras.com.br/favicon.ico
- Fórum: https://revistaforum.com.br/wp-content/themes/revistaforum/assets/img/PNG/forum-logo.png
- BusinessLand (editora do case Globo): https://businessland.com.br/wp-content/uploads/2024/12/Logo-Businessland-1.png
- Reuters: https://www.svgrepo.com/show/449201/reuters.svg
- AP: https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/associated-press.svg
