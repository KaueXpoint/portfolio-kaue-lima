import {readFile} from 'node:fs/promises';

export const pages = [['', 'WebPage'], ['works/', 'CollectionPage'], ['info/', 'ProfilePage'],
  ['contact/', 'ContactPage'], ['servicos/', 'WebPage']];
const raw = await readFile(new URL('../dist/portfolio.js', import.meta.url), 'utf8');
const profile = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
const name = profile.nome + ' ' + profile.sobrenome;
const language = 'pt-BR';
const reference = id => ({'@id': id});
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const textOnly = html => html.replace(/<[^>]+>/g, '').trim();

export function metadata(html, route, type, url) {
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
  const author = reference(url('#kaue-lima'));
  const site = reference(url('#website'));
  const image = url('assets/images/kaue-social.jpg');
  const alt = 'Kauê Lima — Desenvolvimento web e automações para empresas';
  const page = {
    '@type': type, '@id': url(route + '#pagina'), url: url(route), name: title, description,
    inLanguage: language, isPartOf: site, author, about: author
  };
  const person = {
    '@type': 'Person', ...author, name, url: url('info/'), jobTitle: profile.profissao,
    image: url(profile.imagem), sameAs: ['https://dev011.netlify.app/'],
    knowsAbout: ['Desenvolvimento web', 'Automação de processos', ...profile.areas[0].itens, 'Node.js']
  };
  const graph = [
    {'@type': 'WebSite', ...site, url: url(''), name: 'Portfólio de ' + name, inLanguage: language, author},
    person, page
  ];
  if (type === 'ProfilePage') {
    page.mainEntity = author;
    person.description = profile.bio;
  }
  if (type === 'ContactPage') {
    person.email = profile.email;
    person.contactPoint = {'@type':'ContactPoint', contactType:'Orçamentos', email:profile.email,
      url:profile.redes.find(item => item.nome === 'WhatsApp').url, availableLanguage:language};
  }
  if (type === 'CollectionPage') {
    const links = profile.projetos.map(({id, title, link}) => link ?
      '  <li><a href="' + escape(link) + '" target="_blank" rel="noopener noreferrer">' + escape(title) + '</a></li>' :
      '  <li><span data-project-id="' + escape(id) + '">' + escape(title) + '</span></li>'
    ).join('\n');
    html = html.replace(/<ul data-project-links>[\s\S]*?<\/ul>/g,
      () => '<ul data-project-links>\n' + links + '\n</ul>');
    const firstLink = profile.projetos[0].link;
    html = html.replace(/(<a class="project-visit" id="project-visit")(?: href="[^"]*"| hidden)?/,
      (_, start) => start + (firstLink ? ' href="' + escape(firstLink) + '"' : ' hidden'));
    page.mainEntity = {
      '@type': 'ItemList', name: 'Índice de projetos', numberOfItems: profile.projetos.length,
      itemListElement: profile.projetos.map((project, i) => ({
        '@type': 'ListItem', position: i+1, item: {
          '@type': 'CreativeWork', name: project.title, url: project.link,
          image: url(project.cover), author
        }
      }))
    };
  }
  if (route === 'servicos/') {
    // Generate structured answers from the same visible text as the HTML.
    const services = [...html.matchAll(/<article id="([\w-]+)">\s*<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>/gs)];
    const questions = [...html.matchAll(/<summary>(.*?)<\/summary>\s*<p>(.*?)<\/p>/gs)];
    if (!services.length || !questions.length) throw Error('Verifique as seções de serviços e dúvidas');
    page.mainEntity = services.map(([,id,label,copy]) => ({
      '@type':'Service', '@id':url(route+'#'+id), name:label, serviceType:label, provider:author,
      description:textOnly(copy), url:url(route+'#'+id)
    }));
    page.hasPart = {
      '@type':'WebPageElement', '@id':url(route+'#duvidas'), name:'Dúvidas frequentes',
      mainEntity:questions.map(([,question,answer]) => ({
        '@type':'Question', name:textOnly(question), acceptedAnswer:{'@type':'Answer',text:textOnly(answer)}
      }))
    };
  }
  const meta = [
    '<link rel="canonical" href="' + escape(url(route)) + '">',
    ...Object.entries({'og:url':url(route),'og:title':title,'og:description':description,
      'og:image':image,'og:image:type':'image/jpeg','og:image:width':'1200','og:image:height':'630','og:image:alt':alt,
      'twitter:title':title,'twitter:description':description,'twitter:image':image,'twitter:image:alt':alt
    }).map(([key,value]) => '<meta '+(key.startsWith('og:')?'property':'name')+'="'+key+'" content="'+escape(value)+'">'),
    '<script type="application/ld+json">' + JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c') + '</script>'
  ];
  return html.replace(/<!-- production-metadata -->[\s\S]*?<!-- end-metadata -->/,
    '<!-- production-metadata -->\n  ' + meta.join('\n  ') + '\n  <!-- end-metadata -->');
}
