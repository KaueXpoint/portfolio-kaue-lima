# Portfólio em movimento

Portfólio estático em português com cinco páginas. A implementação parte da captura fornecida no Google Drive e dos recursos públicos do portfólio de [Luke Baffait](https://lukebaffait.fr/). O perfil e o retrato vêm do [Dev011](https://dev011.netlify.app/). Os trabalhos de Kauê Lima com endereço público têm links diretos. Para exibir um projeto somente na galeria e no índice, omita os campos `link` e `linkLabel`.

## Abrir no computador

Na pasta que contém este arquivo, execute:

```sh
python3 -m http.server 8080 --directory dist
```

Abra `http://localhost:8080/`. No Windows, use `py` no lugar de `python3`. As rotas de trabalhos, apresentação, serviços e contato ficam em `/works/`, `/info/`, `/servicos/` e `/contact/`.

## Adaptar o conteúdo

Edite `dist/portfolio.js` para personalizar a apresentação. Coloque suas imagens em `dist/assets/` e indique o caminho no conteúdo. Os recursos de animação, imagens, fontes e bibliotecas são servidos pelo próprio site.

## Publicar

Use `dist/` como raiz do seu domínio em uma hospedagem estática que sirva `index.html` em cada diretório. O projeto dispensa compilação.

A produção na Vercel usa `vercel.json` e o comando `node scripts/publicar.mjs`. O diretório gerado é `public/`. A compilação prepara URLs canônicas, o mapa das cinco páginas e os dados estruturados a partir do domínio de produção. Ao mudar de domínio, defina `SITE_URL`. Para servir os mesmos arquivos em um subdiretório, configure `SITE_BASE_PATH`, por exemplo `/portfolio-kaue-lima/`. Os links canônicos apontam para a versão principal na Vercel.

O endereço principal é [kaueink.vercel.app](https://kaueink.vercel.app/). O endereço anterior redireciona para a mesma página no domínio principal.

A navegação usa documentos HTML independentes e o histórico nativo do navegador. As animações usam GSAP e ScrollTrigger 3.12.5, Lenis 1.1.13 e a adaptação em azul royal de [Warp · Live Ink](https://21st.dev/@paper-design/components/warp-live-ink) do Paper Shaders, com licença Apache 2.0 em `dist/assets/live-ink/`. A abertura usa uma prévia em WebP ao rolar e exibe a imagem em resolução integral ao parar. O build atribui nomes com hash aos scripts e estilos de entrada para reaproveitar o cache entre páginas.

O mapa para o Google Search Console está em [sitemap.xml](https://kaueink.vercel.app/sitemap.xml).

## Busca e compartilhamento

A página de serviços contém as descrições e as perguntas que o build transforma em dados estruturados. O índice de projetos usa `dist/portfolio.js`. O build usa os mesmos destinos na galeria, no índice e na versão sem JavaScript. Depois de editar, execute `node scripts/publicar.mjs --sync-metadata` para sincronizar os metadados das páginas de origem e `node scripts/verificar.mjs` para testar a saída de produção.

O guia opcional `llms.txt` aponta para o conteúdo público. O arquivo de nome hexadecimal na raiz é a prova pública de controle do domínio para o IndexNow. O Google usa o sitemap anunciado em `robots.txt`. Acompanhe a indexação no Search Console da propriedade de produção.

Para a propriedade de prefixo de URL do Google Search Console, use `https://kaueink.vercel.app/`. O build aceita a variável `GOOGLE_SITE_VERIFICATION` com o valor de `content` fornecido pelo Google. A tag vai no HTML inicial da página principal, fora de prévias e subdiretórios. Mantenha a variável após a confirmação de propriedade.

## Carregamento no celular

Até 768 px de largura, o nome, o fundo e os links aparecem na primeira tela, com uma entrada curta e sem bloquear a rolagem. A versão de desktop mantém a abertura em etapas. A imagem estática aparece enquanto o WebGL inicia e permanece quando o visitante prefere movimento reduzido. A resolução do efeito se adapta ao tempo dos quadros.

Os arquivos em `dist/assets/optimized/` são versões para a web das fontes, do retrato e das imagens originais. A sequência em retrato contém os mesmos 48 quadros da prévia horizontal, recortados com foco em 63% da largura. A imagem em alta resolução é carregada quando a rolagem para. Ao trocar um recurso com cache longo, use outro nome de arquivo e atualize suas referências.

Em aparelhos sem WebGL 2 acelerado, a imagem inicial do Live Ink se move com animação CSS e acompanha o toque ou o cursor sem calcular o shader na CPU. O navegador mantém a imagem estática se o usuário preferir movimento reduzido.
