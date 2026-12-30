const CLE = 'tantana-v1';
const DEP = {
  'Alimentation': ['Yaourt','Œufs','Frites','Goûter','Flocon','Rezega','Poulet','Steak'],
  'Séance sport': ['Séance de la semaine'],
  'Crédit Yas': ['Dépôt Mbola','Carte crédit'],
  'Mets': ['Mets de la semaine'],
  'Autres': ['Autre dépense']
};
const REC = { 'Budget': ['Budget de la semaine'], 'Kandra': ['Kandra du mois'], 'Autres recettes': ['Autre recette'] };

let data = { ops: [], perso: [] };
try { data = JSON.parse(localStorage.getItem(CLE)) || data; } catch (e) {}

const ICO = {'Alimentation':['🍲','#1e88e5'],'Séance sport':['🏋️','#43a047'],'Crédit Yas':['📱','#f9a825'],'Mets':['🍛','#fb6a3c'],'Autres':['🛍️','#8e44ad'],'Budget':['💵','#00897b'],'Kandra':['💼','#3949ab'],'Autres recettes':['➕','#546e7a']};
const rond = c => `<span class="rond" style="background:${(ICO[c] || ICO.Autres)[1]}">${(ICO[c] || ICO.Autres)[0]}</span>`;
let choix = null, message = '', saisis = 0;
let vue = 'bord', periode = 's', ref = new Date(), type = 'd', edition = null;
const $ = s => document.querySelector(s);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const ar = n => Math.round(n).toLocaleString('fr-FR') + ' Ar';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const jolie = d => new Date(d + 'T12:00').toLocaleDateString('fr-FR', { day:'numeric', month:'short' });
const somme = (ops, t) => ops.filter(o => o.t === t).reduce((s, o) => s + o.q * o.m, 0);
function sauver() {
  try { localStorage.setItem(CLE, JSON.stringify(data)); }
  catch (e) { alert('Enregistrement impossible : mémoire du navigateur pleine ou bloquée.'); }
}

// Début et fin de la période affichée (la semaine commence le lundi)
function bornes(p = periode, d = ref) {
  let a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(a);
  if (p === 's') { a.setDate(a.getDate() - (a.getDay() + 6) % 7); b = new Date(a); b.setDate(a.getDate() + 6); }
  if (p === 'm') { a.setDate(1); b = new Date(a.getFullYear(), a.getMonth() + 1, 0); }
  return [iso(a), iso(b)];
}
const dans = ([a, b]) => data.ops.filter(o => o.d >= a && o.d <= b);

function groupes(ops, de, a) {
  const cats = {};
  ops.forEach(o => {
    const c = cats[o.t + '|' + o.c] ||= { t: o.t, c: o.c, total: 0, art: {} };
    const x = c.art[o.n] ||= { q: 0, v: 0 };
    x.q += o.q; x.v += o.q * o.m; c.total += o.q * o.m;
  });
  const liste = Object.values(cats).sort((x, y) => x.t.localeCompare(y.t) || y.total - x.total);
  if (!liste.length) return '<p class="doux">Aucune opération.</p>';
  return liste.map(c => `<div class="bloc"><div class="tete">${rond(c.c)}<b>${esc(c.c)}</b><b class="${c.t === 'r' ? 'plus' : 'moins'}">${c.t === 'r' ? '+' : '−'}${ar(c.total)}</b></div>
  <table><tr><th>Article</th><th class="n">Qté</th><th class="n">Montant</th><th></th></tr>${Object.entries(c.art).map(([n, x]) =>
    `<tr><td>${esc(n)}</td><td class="n">${x.q}</td><td class="n">${ar(x.v)}</td><td class="n"><button class="suppr" data-grp="${esc([c.t, c.c, n].join('|'))}" data-de="${de}" data-a="${a}" aria-label="Supprimer ${esc(n)}">Supprimer</button></td></tr>`).join('')}</table></div>`).join('');
}

function conseils() {
  const auj = new Date(), mois = dans(bornes('m', auj)), sem = dans(bornes('s', auj));
  const reste = somme(mois, 'r') - somme(mois, 'd');
  const jours = new Date(auj.getFullYear(), auj.getMonth() + 1, 0).getDate() - auj.getDate() + 1;
  const manque = ['Séance sport','Crédit Yas','Mets','Budget'].filter(c => !sem.some(o => o.c === c));
  if (!mois.some(o => o.c === 'Kandra')) manque.push('Kandra (mois)');
  return `<div class="bloc">${reste >= 0
    ? `Reste ce mois : <b>${ar(reste)}</b>, soit <b>${ar(reste / jours)}</b> par jour pendant ${jours} jour(s).`
    : `<b class="moins">Attention : vos dépenses du mois dépassent vos recettes de ${ar(-reste)}.</b>`}
    ${manque.length ? `<p class="doux">Pas encore saisi : ${manque.join(', ')}.</p>` : ''}</div>`;
}

const tuiles = (t, cats) => Object.keys(cats).map(c => `<button data-cat="${c}" data-type="${t}">${rond(c)}${c}</button>`).join('');
function bord() {
  const [a, b] = bornes(), ops = dans([a, b]), r = somme(ops, 'r'), d = somme(ops, 'd');
  const fin = iso(new Date()) < b ? iso(new Date()) : b;
  const nb = fin < a ? 0 : Math.round((new Date(fin) - new Date(a)) / 864e5) + 1;
  return `<div class="carte-solde"><div>Solde de la période</div><div class="solde">${ar(r - d)}</div></div>
  <div class="duo"><div class="bloc">Recettes<br><b class="plus">${ar(r)}</b></div><div class="bloc">Dépenses<br><b class="moins">${ar(d)}</b></div></div>
  ${periode !== 'j' && nb ? `<p class="doux">Dépense moyenne : ${ar(d / nb)} par jour.</p>` : ''}
  <h2>Nouvelle dépense</h2><div class="grille">${tuiles('d', DEP)}</div><h2>Nouvelle recette</h2><div class="grille">${tuiles('r', REC)}</div>
  <h2>Opérations</h2>${groupes(ops, a, b)}
  ${conseils()}`;
}

function articles() {
  const l = [];
  Object.entries(type === 'd' ? DEP : REC).forEach(([c, ns]) => ns.forEach(n => l.push([c, n])));
  data.perso.filter(x => x.t === type).forEach(x => l.push([x.c, x.n]));
  return l;
}

function duJour() {
  const j = iso(new Date()), l = dans([j, j]);
  return l.length ? `<h2>Saisies d’aujourd’hui</h2>${groupes(l, j, j)}` : '';
}

function ajout() {
  const o = data.ops.find(x => x.id === edition);
  const cats = Object.keys(type === 'd' ? DEP : REC);
  const sel = o ? [o.c, o.n] : choix || [];
  return `${message ? `<div class="ok" role="status">${esc(message)}</div>` : ''}<div class="duo"><button data-t="d" class="${type === 'd' ? 'principal' : ''}">Dépense</button><button data-t="r" class="${type === 'r' ? 'principal' : ''}">Recette</button></div>
  <label for="art">Article</label><select id="art">${choix && !choix.length ? '<option value="" selected>Choisir un article…</option>' : ''}${cats.map(c => `<optgroup label="${c}">${articles().filter(x => x[0] === c).map(([, n]) =>
    `<option value="${esc(c + '|' + n)}" ${sel[0] === c && sel[1] === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}<option value="+">Nouvel article…</option></select>
  <div id="nouveau" hidden><label for="cat">Catégorie</label><select id="cat">${cats.map(c => `<option>${c}</option>`).join('')}</select><label for="nom">Nom de l’article</label><input id="nom" maxlength="40"></div>
  <div class="duo"><div><label for="q">Quantité</label><input id="q" type="number" inputmode="decimal" min="0" step="any" value="${o ? o.q : 1}"></div>
  <div><label for="m">Prix unitaire (Ar)</label><input id="m" type="number" inputmode="decimal" min="0" step="any" value="${o ? o.m : ''}"></div></div>
  <label for="d">Date</label><input id="d" type="date" value="${o ? o.d : iso(new Date())}">
  <p>Total : <b id="total"></b></p>${o ? '' : '<button class="second" id="autre">＋ Ajouter un autre</button>'}<button class="principal" id="ok">${o ? 'Modifier' : 'Enregistrer'}</button>
  ${o ? '' : duJour()}`;
}

function jours() {
  const ops = dans(bornes()), l = [...new Set(ops.map(o => o.d))].sort();
  if (!l.length) return '<p class="doux">Aucune saisie sur cette période.</p>';
  const val = (x, t) => somme(x, t) ? ar(somme(x, t)) : '–';
  const date = d => d.split('-').reverse().join('/');
  return `<div class="bloc"><table><tr><th>Date</th><th class="n">Total dépense</th><th class="n">Total recette</th></tr>${l.map(d => {
    const x = ops.filter(o => o.d === d);
    return `<tr><td>${date(d)}</td><td class="n moins">${val(x, 'd')}</td><td class="n plus">${val(x, 'r')}</td></tr>`;
  }).join('')}<tr><th>Total</th><th class="n moins">${val(ops, 'd')}</th><th class="n plus">${val(ops, 'r')}</th></tr></table></div>`;
}

function hist() {
  const ops = dans(bornes()).sort((a, b) => b.d.localeCompare(a.d));
  if (!ops.length) return '<p class="doux">Aucune saisie sur cette période.</p>';
  return ops.map(o => `<div class="bloc"><b class="${o.t === 'r' ? 'plus' : 'moins'}">${o.t === 'r' ? '+' : '−'} ${ar(o.q * o.m)}</b> ${esc(o.n)}
  <div class="doux">${jolie(o.d)}, ${esc(o.c)}, ${o.q} × ${ar(o.m)}</div><button data-mod="${o.id}">Modifier</button> <button data-sup="${o.id}">Supprimer</button></div>`).join('');
}

const reg = () => `<div class="bloc">Vos données restent uniquement sur cet appareil. Faites une sauvegarde chaque semaine.
<button class="principal" id="exp">Sauvegarder (fichier JSON)</button><button class="principal" id="csv">Exporter vers Excel (CSV)</button>
<label for="imp">Restaurer une sauvegarde</label><input id="imp" type="file" accept=".json"></div>`;

function afficher() {
  const [a, b] = bornes();
  $('#titre').textContent = periode === 'j' ? jolie(a) : periode === 's' ? `${jolie(a)} au ${jolie(b)}`
    : ref.toLocaleDateString('fr-FR', { month:'long', year:'numeric' });
  document.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('actif', x.dataset.p === periode));
  document.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('actif', x.dataset.v === vue));
  $('#periodes').hidden = $('#nav-date').hidden = vue === 'ajout' || vue === 'reg';
  $('#periodes').style.display = $('#nav-date').style.display = $('#periodes').hidden ? 'none' : 'flex';
  $('#vue').innerHTML = { bord, ajout, jours, hist, reg }[vue]();
  if (vue === 'ajout') { if (!edition) dernierPrix(); calculer(); }
}

// Calcul automatique : reprend le dernier prix saisi pour l'article choisi
function dernierPrix() {
  const [c, n] = $('#art').value.split('|');
  const o = [...data.ops].reverse().find(x => x.t === type && x.c === c && x.n === n);
  $('#m').value = o ? o.m : '';
}
const calculer = () => $('#total').textContent = ar(($('#q').value || 0) * ($('#m').value || 0));

function enregistrer(suite) {
  // Après « Ajouter un autre », Enregistrer sur un formulaire vide termine la saisie
  if (!suite && !edition && saisis && $('#art').value !== '+' && !$('#m').value) { saisis = 0; choix = null; vue = 'bord'; return afficher(); }
  let [c, n] = $('#art').value.split('|');
  if ($('#art').value === '+') { c = $('#cat').value; n = $('#nom').value.trim().replaceAll('|', ' '); }
  const q = Number($('#q').value), m = Number($('#m').value), d = $('#d').value;
  if (!n || !(q > 0) || !(m > 0) || !d) return alert('Indiquez l’article, la quantité, le prix et la date.');
  if ($('#art').value === '+' && !articles().some(x => x[0] === c && x[1] === n)) data.perso.push({ t: type, c, n });
  const op = { id: edition || Date.now(), t: type, c, n, q, m, d };
  const i = data.ops.findIndex(x => x.id === edition);
  if (i < 0) data.ops.push(op); else data.ops[i] = op;
  sauver(); ref = new Date(d + 'T12:00'); choix = [c, n];
  if (edition || !suite) { edition = null; choix = null; saisis = 0; vue = 'bord'; afficher(); return scrollTo(0, 0); }
  saisis++; choix = [];
  message = `✓ Enregistré : ${n}, ${ar(q * m)}. Saisissez le suivant.`;
  afficher(); $('#d').value = d; scrollTo(0, 0);
}

function telecharger(nom, contenu) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenu])); a.download = nom; a.click();
}

document.addEventListener('click', e => {
  const x = e.target.closest('button'); if (!x) return;
  const k = x.dataset;
  if (x.id !== 'ok' && x.id !== 'autre') message = '';
  if (k.grp) {
    const vise = o => [o.t, o.c, o.n].join('|') === k.grp && o.d >= k.de && o.d <= k.a;
    const l = data.ops.filter(vise), q = l.reduce((t, o) => t + o.q, 0), v = l.reduce((t, o) => t + o.q * o.m, 0);
    if (!confirm(`Supprimer ${l[0].n} (quantité ${q}, ${ar(v)}) ?`)) return;
    data.ops = data.ops.filter(o => !vise(o)); sauver(); return afficher();
  }
  if (k.v || k.cat) saisis = 0;
  if (k.cat) { type = k.type; choix = [k.cat, articles().find(a => a[0] === k.cat)[1]]; edition = null; vue = 'ajout'; }
  else if (k.p) periode = k.p;
  else if (k.v) { vue = k.v; edition = null; choix = null; }
  else if (k.t) { type = k.t; edition = null; choix = null; }
  else if (k.mod) { const o = data.ops.find(y => y.id == k.mod); edition = o.id; type = o.t; vue = 'ajout'; }
  else if (k.sup) { if (!confirm('Supprimer cette saisie ?')) return; data.ops = data.ops.filter(y => y.id != k.sup); sauver(); }
  else if (x.id === 'prec' || x.id === 'suiv') {
    const s = x.id === 'prec' ? -1 : 1;
    if (periode === 'm') ref = new Date(ref.getFullYear(), ref.getMonth() + s, 1);
    else ref.setDate(ref.getDate() + s * (periode === 's' ? 7 : 1));
  }
  else if (x.id === 'ok') return enregistrer(false);
  else if (x.id === 'autre') return enregistrer(true);
  else if (x.id === 'exp') return telecharger(`tantana-${iso(new Date())}.json`, JSON.stringify(data));
  else if (x.id === 'csv') return telecharger('tantana.csv', '\ufeffDate;Type;Catégorie;Article;Quantité;Prix;Total\n' +
    data.ops.map(o => [o.d, o.t === 'd' ? 'Dépense' : 'Recette', o.c, /^[=+\-@]/.test(o.n) ? "'" + o.n : o.n, o.q, o.m, o.q * o.m].join(';').replace(/\n/g, ' ')).join('\n'));
  else return;
  afficher();
  if (k.v || k.cat) scrollTo(0, 0);
});
document.addEventListener('input', e => { if (e.target.id === 'q' || e.target.id === 'm') calculer(); });
document.addEventListener('change', async e => {
  if (e.target.id === 'art') { $('#nouveau').hidden = e.target.value !== '+'; dernierPrix(); calculer(); }
  if (e.target.id === 'imp') {
    try {
      const j = JSON.parse(await e.target.files[0].text());
      const ok = Array.isArray(j.ops) && Array.isArray(j.perso) && j.ops.every(o => o.q >= 0 && o.m >= 0 && typeof o.q === 'number' && typeof o.m === 'number' && typeof o.id === 'number' && /^\d{4}-\d\d-\d\d$/.test(o.d));
      if (!ok) throw 0;
      if (!confirm('Remplacer les données actuelles par cette sauvegarde ?')) return;
      data = j; sauver(); vue = 'bord'; afficher();
    } catch (err) { alert('Ce fichier n’est pas une sauvegarde TANTANA valide.'); }
  }
});

afficher();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
