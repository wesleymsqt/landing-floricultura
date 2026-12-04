/* =========================================================
   Ouro Verde Floricultura · orquestração da página
   Three.js (cena) + GSAP/ScrollTrigger (timelines) + Lenis (scroll)
   ========================================================= */
import { createBouquetScene } from './scene.js';

/* ---------- Configuração da floricultura (troque aqui) ---------- */
const CONFIG = {
  // WhatsApp: DDI + DDD + número, só dígitos (tirado do link "Fale Conosco" do bio.site)
  whatsapp: '5588992830488',
  catalogo: 'https://canva.link/4fikpded2apxum3',
  instagram: 'https://www.instagram.com/floriculturaouroverde_/',
  instagramIbiapina: 'https://www.instagram.com/floriculturaouroverde_ibiapina/',
  biosite: 'https://bio.site/OuroVerdeBoques',
  // true depois de colocar as fotos reais em assets/fotos/ (nomes no README)
  photos: false,
};

const { gsap, ScrollTrigger, Lenis } = window;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 768px)').matches;
const lowPower = (navigator.hardwareConcurrency || 8) <= 4;

const cleanups = [];
const on = (target, type, fn, opts) => {
  target.addEventListener(type, fn, opts);
  cleanups.push(() => target.removeEventListener(type, fn, opts));
};

/* ---------- Links: WhatsApp, catálogo, Instagram ---------- */
const waLink = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
const external = (a, href) => { a.href = href; a.target = '_blank'; a.rel = 'noopener'; };
document.querySelectorAll('[data-whatsapp]').forEach((a) => external(a, waLink(a.dataset.whatsapp)));
document.querySelectorAll('[data-link]').forEach((a) => {
  const href = CONFIG[a.dataset.link];
  if (href) external(a, href);
});
// Telefone formatado a partir do CONFIG: 55 88 99283-0488 → (88) 99283-0488
const d = CONFIG.whatsapp.replace(/^55/, '');
const phone = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
document.querySelectorAll('[data-phone]').forEach((el) => { el.textContent = `WhatsApp ${phone}`; });

/* ---------- Fotos reais (opcional) por cima das ilustrações ---------- */
if (CONFIG.photos) {
  document.querySelectorAll('[data-photo]').forEach((box) => {
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = box.dataset.alt || '';
    img.onload = () => box.querySelector('.bq__art')?.remove();
    img.onerror = () => img.remove();
    img.src = box.dataset.photo;
    box.prepend(img);
  });
}

/* ---------- Cena 3D ---------- */
let scene3d = null;
const canvas = document.getElementById('scene');
try {
  scene3d = createBouquetScene(canvas, { isMobile, lowPower, reducedMotion });
} catch (err) {
  console.warn('WebGL indisponível, usando ilustração estática.', err);
  document.body.classList.add('no-webgl');
  canvas.remove();
}

/* ---------- Lenis + ScrollTrigger (um único loop: ticker do GSAP) ---------- */
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reducedMotion) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
}

let heroVisible = true;
let pageVisible = !document.hidden;
let needsRender = true;

const tick = (time, deltaTime) => {
  lenis?.raf(time * 1000);
  if (!scene3d || !heroVisible || !pageVisible) return;
  if (reducedMotion && !needsRender) return; // render sob demanda
  scene3d.render(Math.min(deltaTime / 1000, 0.05));
  needsRender = false;
};
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);
cleanups.push(() => gsap.ticker.remove(tick));

on(document, 'visibilitychange', () => { pageVisible = !document.hidden; });

const hero = document.getElementById('hero');
const heroObserver = new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
}, { threshold: 0 });
heroObserver.observe(hero);
cleanups.push(() => heroObserver.disconnect());

let resizeRaf;
on(window, 'resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    scene3d?.resize();
    needsRender = true;
  });
});

// O buquê gira para o lado do cursor (ou do dedo, no toque)
if (!reducedMotion) {
  const onPointer = (e) => {
    if (!heroVisible) return;
    scene3d?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  };
  on(window, 'pointermove', onPointer, { passive: true });
  on(hero, 'pointerdown', onPointer, { passive: true });
  on(document.documentElement, 'pointerleave', () => scene3d?.setPointer(0, 0));
}

/* ---------- Header ---------- */
const header = document.querySelector('.site-header');
const onScrollHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
on(window, 'scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------- Âncoras com Lenis ---------- */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  on(a, 'click', (e) => {
    if (a.target === '_blank') return; // já virou link externo
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: id === '#topo' ? 0 : -60 });
    else el.scrollIntoView();
    if (id !== '#topo') history.replaceState(null, '', id);
  });
});

/* ---------- Animações ---------- */
if (!reducedMotion) {
  // Intro: o buquê sobe girando e os textos aparecem
  if (scene3d) {
    scene3d.rig.intro = 1;
    gsap.to(scene3d.rig, { intro: 0, duration: 2.6, ease: 'power3.out' });
  }
  gsap.from('.hero__content > *', { y: 36, opacity: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, delay: 0.15 });
  gsap.from('.hero__perks li, .hero__hint', { y: 20, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.7 });

  // Scroll do hero: buquê gira e sobe, pétalas aceleram, o texto sai
  ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom top',
    scrub: true,
    onUpdate: (self) => scene3d?.setScroll(self.progress),
  });
  gsap.to('.hero__inner', {
    yPercent: -18, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: true },
  });

  // Revelação em lote
  gsap.set('[data-reveal]', { opacity: 0, y: 34 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });

  // Ocasiões entram em cascata, os ícones com um leve giro
  gsap.from('.occ', {
    y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.occ-grid', start: 'top 85%', once: true },
  });
  gsap.from('.occ__ico svg', {
    rotate: -25, scale: 0.6, duration: 1.1, ease: 'back.out(2)', stagger: 0.07,
    scrollTrigger: { trigger: '.occ-grid', start: 'top 85%', once: true },
  });

  // Ilustrações dos buquês com leve parallax
  gsap.utils.toArray('.bq__art, .gl .bq__art').forEach((art) => {
    gsap.fromTo(art, { yPercent: 6 }, {
      yPercent: -6, ease: 'none',
      scrollTrigger: { trigger: art.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // Linha do passo a passo desenhada pelo scroll
  gsap.to('.steps__line span', {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 55%', scrub: true },
  });

  // Marca d'água do logo gira devagar na faixa de entregas
  gsap.fromTo('.delivery__art', { rotate: -14 }, {
    rotate: 10, ease: 'none',
    scrollTrigger: { trigger: '.delivery', start: 'top bottom', end: 'bottom top', scrub: true },
  });
}

/* ---------- Formulário → WhatsApp ---------- */
const form = document.getElementById('order-form');
const dateInput = form.elements.data;
dateInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
on(form, 'submit', (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const nome = String(fd.get('nome') || '').trim();
  const input = form.elements.nome;
  const note = form.querySelector('.form-note');
  const valid = nome.length > 1;
  input.setAttribute('aria-invalid', String(!valid));
  if (!valid) {
    input.focus();
    note.textContent = 'Informe seu nome para continuar.';
    return;
  }
  const lines = [
    `Olá! Meu nome é ${nome} e gostaria de fazer um pedido.`,
    `Ocasião: ${fd.get('ocasiao')}`,
    `Flores: ${fd.get('flores')}`,
    `Cidade: ${fd.get('cidade')}`,
  ];
  const data = String(fd.get('data') || '');
  if (data) lines.push(`Para: ${data.split('-').reverse().join('/')}`);
  const cartao = String(fd.get('cartao') || '').trim();
  if (cartao) lines.push(`Mensagem do cartão: ${cartao}`);
  window.open(waLink(lines.join('\n')), '_blank', 'noopener');
  note.textContent = 'Abrimos o WhatsApp em uma nova aba. É só enviar a mensagem.';
});

document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Limpeza ao sair da página ---------- */
function destroy() {
  ScrollTrigger.getAll().forEach((t) => t.kill());
  gsap.killTweensOf('*');
  lenis?.destroy();
  cleanups.forEach((fn) => fn());
  scene3d?.dispose();
  scene3d = null;
}
on(window, 'pagehide', (e) => { if (!e.persisted) destroy(); });

// Exposto para depuração no console
window.__ouroVerde = { destroy };
