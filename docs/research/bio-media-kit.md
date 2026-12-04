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

## Formulário de booking (histórico — removido a pedido do usuário)

Campos: nome, e-mail, evento, cidade, data, formato, orçamento opcional e mensagem. Envio via FormSubmit AJAX; não usa tokens e não exige servidor do GitHub Pages. Documentação: https://formsubmit.co/ e https://formsubmit.co/ajax-documentation . O serviço requer ativação do destinatário por e-mail no primeiro uso. Os testes de envio desta sessão receberam 403/timeout; não foi confirmado recebimento no destino. A interface só confirma encaminhamento após resposta positiva do serviço, preserva os campos em caso de falha e oferece link mailto com todos os campos preenchidos. Esse link abre o aplicativo de e-mail do visitante, que conclui o envio manualmente. Não alegar entrega automática validada.

Logos hospedados localmente, sem requests de terceiros durante a exibição:

- CARAS: https://caras.com.br/favicon.ico
- Fórum: https://revistaforum.com.br/wp-content/themes/revistaforum/assets/img/PNG/forum-logo.png
- BusinessLand (editora do case Globo): https://businessland.com.br/wp-content/uploads/2024/12/Logo-Businessland-1.png
- Reuters: https://www.svgrepo.com/show/449201/reuters.svg
- AP: https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/associated-press.svg

## WhatsApp e circuito unificado

WhatsApp de assessoria recuperado do PDF original e da conversa de booking: `https://wa.me/5511981107495`. Aparece acima do e-mail na Bio e no rodapé do Media kit, além de integrar as seis redes do topo. Link e rótulo editáveis no dashboard. Casas e festas/projetos são exibidos juntos, sem duplicatas, com o mesmo hover e flip e apenas uma seleção persistente por vez.

Ícone em `public/sites/bio/icons/whatsapp-cybersigil.png`, gerado com a ferramenta integrada de imagem, transparência preservada, usando o Instagram existente como referência de família visual. Prompt final:

> Generate one WhatsApp social icon as a new member of the exact icon family in the provided reference image. Replace the recognizable central Instagram camera with the recognizable WhatsApp telephone handset within a speech bubble. Preserve the reference's black ink-only cyber sigilism, fluid thin elliptical arcs and symmetric long organic spikes, analog photocopied grunge, imperfect inky edges, square composition. Clear legible central WhatsApp shape at small size, ornamental edges airy and fine. Entire background genuinely transparent, black ink only, no colored green, no text, no rectangular background, no 3D, no shadow. One isolated centered icon filling about 85% of a square PNG.

## Revisão final de 03/12/2026

- E-mail, confirmação de cópia e número do WhatsApp usam fonte limpa, sem filtro, manchas ou stroke. O rótulo mostra `(11) 98110-7495`; o link mantém `5511981107495`.
- Formulário, integração FormSubmit e alternativa de envio preenchido foram removidos da interface e do código de execução. Contato direto por WhatsApp e cópia do e-mail permanecem.
- Nome do set flutua à esquerda e a chamada fica à direita. Em paisagem compacta, a distribuição preserva o espaço da biografia.
- Vídeo com proporção real 16:9. A sobreposição fica fixa até o mosaico se aproximar da base do vídeo; depois recebe o deslocamento da rolagem, saindo da tela junto com o conteúdo. Ao subir a página, o comportamento se inverte continuamente.
- Cidades acrescentadas pelo usuário: Rio de Janeiro, Aracaju, Ribeirão Preto, Florianópolis e Pouso Alegre.
- Biografia ampliada, formatos de apresentação e quatro marcos históricos. Informações recuperadas da conversa **Identidade de Xandrielly Xandon**, que originou o dossiê. O Word original não foi localizado no sistema de arquivos ou na busca de documentos do Drive; não se afirma ter relido esse arquivo. Não foram acrescentados dados dos documentos privados não relacionados encontrados na busca.
- Não se atribui o Prêmio Caio individualmente à artista. Não há cachês, métricas ou exigências técnicas inventadas.
- Formatos e destaques editáveis no dashboard.
- Validação em navegador: cinco tamanhos sem rolagem na Bio, rótulos do set separados, contatos sem filtros, formulário ausente, proporção CSS 16:9 e vídeo deslocando após alcançar o mosaico.
