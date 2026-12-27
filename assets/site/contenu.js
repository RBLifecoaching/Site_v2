// Lit les articles et les textes légaux dans Sanity, comme avant : ce que Rachida publie apparaît tout de suite.
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'article';
const date = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
const sur = (u) => (/^(https?:|mailto:|tel:|#|\/|\.\.?\/|[\w-]+(\/|\.html))/i.test(u || '') ? u : '#');

function texteRiche(blocs, adresse) {
  const enligne = (b) => (b.children || []).map((c) => {
    let t = h(c.text).replace(/\n/g, '<br>');
    for (const m of c.marks || []) {
      if (m === 'strong') t = `<strong>${t}</strong>`;
      else if (m === 'em') t = `<em>${t}</em>`;
      else if (m === 'underline') t = `<u>${t}</u>`;
      else { const d = (b.markDefs || []).find((x) => x._key === m); if (d?.href) t = `<a href="${h(sur(adresse(d.href)))}">${t}</a>`; }
    }
    return t;
  }).join('');
  let out = '', liste = '';
  const fermer = () => { if (liste) { out += `</${liste}>`; liste = ''; } };
  for (const b of blocs || []) {
    if (b._type === 'image' && b.asset?._ref) {
      fermer(); const [, id, dim, ext] = b.asset._ref.split('-');
      out += `<figure><img loading="lazy" alt="${h(b.alt)}" src="https://cdn.sanity.io/images/eqczuptd/production/${id}-${dim}.${ext}?w=1200&amp;auto=format">${b.caption ? `<figcaption class="petit">${h(b.caption)}</figcaption>` : ''}</figure>`; continue;
    }
    if (b._type !== 'block') continue;
    const t = enligne(b); if (!t.replace(/<[^>]*>/g, '').trim()) continue;
    if (b.listItem) { const l = b.listItem === 'number' ? 'ol' : 'ul'; if (liste !== l) { fermer(); out += `<${l}>`; liste = l; } out += `<li>${t}</li>`; continue; }
    fermer();
    const e = { h2: 'h2', h3: 'h3', blockquote: 'blockquote' }[b.style] || 'p';
    out += `<${e}>${t}</${e}>`;
  }
  fermer(); return out;
}

// Chaque article a sa propre constellation, toujours la même, tirée de son titre.
const hasard = (graine) => { let a = 2166136261; for (const c of String(graine)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const etoiles = (graine, n, w, H, max = 1.5) => { const r = hasard(graine); let s = ''; for (let i = 0; i < n; i++) s += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.4 + r() ** 3 * max).toFixed(2)}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`; return s; };
function constellation(graine, w = 480, H = 270) {
  const r = hasard(graine + '*'), n = 5 + Math.floor(r() * 3), pts = [];
  for (let i = 0; i < n; i++) pts.push([w * (0.12 + (0.76 * (i + 0.2 + r() * 0.6)) / n), H * (0.18 + r() * 0.64)]);
  const f = Math.floor(r() * n), p = (a) => a.map((v) => v.toFixed(1)).join(',');
  return `<svg viewBox="0 0 ${w} ${H}" aria-hidden="true"><g fill="#F4EFE6">${etoiles(graine, 60, w, H)}</g><polyline points="${pts.map(p).join(' ')}" fill="none" stroke="#9DB0C8" stroke-width="1.2" opacity=".75"/>${pts.map((q, i) => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${i === f ? 7 : 3.4}" fill="${i === f ? '#D6A24E' : '#F4EFE6'}"/>`).join('')}</svg>`;
}

// Espaces insécables à la française, dans le texte seulement (jamais dans les balises).
const typo = (html) => html.split(/(<[^>]*>)/).map((t, i) => (i % 2 ? t : t.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/ ([?!;:])(?=\s|$|\u00a0)/g, '\u202f$1').replace(/(\d) (ans|€|h|minutes|mois|jours)(?![\p{L}])/gu, '$1\u00a0$2').replace(/h (\d)/g, 'h\u00a0$1'))).join('');

const API='https://eqczuptd.api.sanity.io/v2024-01-01/data/query/production';
const lire=async(q,p={})=>{const u=new URL(API);u.searchParams.set('query',q);for(const [k,v] of Object.entries(p))u.searchParams.set('$'+k,JSON.stringify(v));const r=await fetch(u);if(!r.ok)throw new Error('Sanity '+r.status);return (await r.json()).result;};
const $=(s)=>document.querySelector(s);
const image=(m,w)=>{const [,id,dim,ext]=(m?.asset?._ref||'').split('-');return id?`https://cdn.sanity.io/images/eqczuptd/production/${id}-${dim}.${ext}?w=${w}&auto=format`:'';};
const debut=(p)=>{if(p.excerpt?.trim())return p.excerpt.trim();const m=(p.body||[]).filter((b)=>b._type==='block').map((b)=>(b.children||[]).map((c)=>c.text||'').join('')).join(' ').replace(/\s+/g,' ').trim().split(' ');return m.length>28?m.slice(0,28).join(' ')+'…':m.join(' ');};
const carte=(p,t='h2')=>`<article><a href="post.html?slug=${encodeURIComponent(p.slug)}">${constellation(p.slug)}<time datetime="${h((p.publishedAt||'').slice(0,10))}">${p.publishedAt?date(p.publishedAt):''}</time><${t}>${h(p.title)}</${t}><p>${h(debut(p))}</p></a></article>`;
const CHAMPS='title,"slug":slug.current,publishedAt,excerpt,"body":body[0...6]';

const billets=$('#billets');
if(billets) lire(`*[_type=="post" && defined(slug.current)]|order(publishedAt desc){${CHAMPS}}`).then((r)=>{if(r?.length)billets.innerHTML=typo(r.map((p)=>carte(p)).join(''));}).catch(console.error);

const article=$('#article');
if(article){
  const slug=new URLSearchParams(location.search).get('slug');
  const absent=(t,x)=>{$('#titre').textContent=t;$('#quand').textContent=x;};
  (async()=>{
    const p=slug&&await lire('*[_type=="post" && slug.current==$slug][0]{title,publishedAt,mainImage,excerpt,body,references}',{slug});
    if(!p)return absent('Article introuvable','L’adresse a peut-être changé.');
    document.title=p.title+' | Rachida Blanchard';
    $('meta[name=description]').content=debut(p);
    const c=document.createElement('link');c.rel='canonical';c.href='https://je-reussis-ma-transition.com/post.html?slug='+encodeURIComponent(slug);document.head.append(c);
    $('#titre').innerHTML=typo(h(p.title));$('#quand').textContent=p.publishedAt?date(p.publishedAt):'';
    const src=image(p.mainImage,1600);
    if(src){const i=new Image();i.src=src;i.alt=p.mainImage.alt||'';$('#couverture').append(i);$('#couverture').hidden=false;}
    const refs=(p.references||[]).map((r)=>`<li>${h(r.description||'')} ${r.linkUrl?`<a href="${h(sur(r.linkUrl))}">${h(r.linkText||r.linkUrl)}</a>`:''}</li>`).join('');
    article.innerHTML=typo(texteRiche(p.body,(u)=>u)+(refs?`<h2>Références</h2><ul>${refs}</ul>`:''))+'<p><a href="blog.html">Voir tous les articles</a></p>';
    const s=await lire(`*[_type=="post" && defined(slug.current) && slug.current!=$slug]|order(publishedAt desc)[0...3]{${CHAMPS}}`,{slug});
    if(s?.length){$('#suite').innerHTML='<h2>À lire aussi</h2><div class="billets">'+typo(s.map((x)=>carte(x,'h3')).join(''))+'</div>';$('#suite').hidden=false;}
  })().catch((e)=>{console.error(e);absent('L’article ne se charge pas','Recharge la page dans un instant.');});
}

const legal=$('[data-legal]');
if(legal){
  const type=legal.dataset.legal;
  if(type==='mentionsLegales') lire('*[_type=="mentionsLegales"][0]').then((d)=>{if(!d)return;
    const mettre=(id,v,avant='')=>{const e=document.getElementById(id);if(e&&v)e.textContent=avant+v;};
    mettre('ml-adresse',d.adresse,'Adresse : ');mettre('ml-email',d.email,'Email : ');mettre('ml-telephone',d.telephone,'Téléphone : ');mettre('ml-siret',d.siret,'SIRET : ');mettre('ml-forme',d.formeJuridique,'Forme juridique : ');mettre('ml-email-rgpd',d.email);mettre('ml-credits-photos',d.creditsPhotos);if(d.dateMiseAJour)mettre('ml-date',date(d.dateMiseAJour));}).catch(console.error);
  else lire('*[_type==$type][0]{contenu}',{type}).then((d)=>{if(d?.contenu?.length)legal.innerHTML=typo(texteRiche(d.contenu,(u)=>u));}).catch(console.error);
}
