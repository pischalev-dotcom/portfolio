'use strict';

// Галерея работ
const works = [...document.querySelectorAll('.work')];
const gallery = document.querySelector('#gallery-dialog');
const galleryImage = document.querySelector('#gallery-image');
const galleryTitle = document.querySelector('#gallery-title');
const galleryCounter = document.querySelector('#gallery-counter');
let current = 0;
let lastTrigger;

function showWork(index) {
  current = (index + works.length) % works.length;
  const tile = works[current];
  const image = tile.querySelector('img');
  galleryImage.src = image.src;
  galleryImage.alt = image.alt;
  galleryTitle.textContent = tile.dataset.title;
  galleryCounter.textContent = `${current + 1} / ${works.length}`;
}
works.forEach((tile, index) => tile.addEventListener('click', () => {
  lastTrigger = tile;
  showWork(index);
  gallery.showModal();
  document.body.classList.add('dialog-open');
}));
document.querySelector('#previous-work').addEventListener('click', () => showWork(current - 1));
document.querySelector('#next-work').addEventListener('click', () => showWork(current + 1));
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); showWork(current - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); showWork(current + 1); }
});

// В макете нет адреса Telegram и указан условный номер. Не подставляем чужие контакты.
const contactDialog = document.querySelector('#contact-dialog');
const contactDetails = {
  telegram: ['Telegram', 'Имя пользователя Telegram в исходном макете не указано. Для связи можно воспользоваться электронной почтой.'],
  phone: ['Телефон', 'В макете указан номер +777-77-77-77. Свяжитесь по указанной электронной почте, пока действительный номер не добавлен.']
};
document.querySelectorAll('[data-contact]').forEach(button => button.addEventListener('click', () => {
  lastTrigger = button;
  const [title,text] = contactDetails[button.dataset.contact];
  document.querySelector('#contact-title').textContent = title;
  document.querySelector('#contact-message').textContent = text;
  contactDialog.showModal();
  document.body.classList.add('dialog-open');
}));
document.querySelector('[data-close="gallery"]').addEventListener('click', () => gallery.close());
document.querySelector('[data-close="contact"]').addEventListener('click', () => contactDialog.close());
for (const dialog of [gallery, contactDialog]) {
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    lastTrigger?.focus({preventScroll:true});
  });
}

// Three.js: интерактивная абстрактная 3D-скульптура в первом экране.
// Остальной сайт работает, даже если CDN или WebGL недоступны.
const stage = document.querySelector('#hero-scene');
const canvas = document.querySelector('#three-canvas');
const pauseButton = document.querySelector('#motion-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

async function initThree() {
  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js');
    const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000,0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38,1,0.1,100);
    camera.position.set(0,0,8.4);
    const sculpture = new THREE.Group();
    scene.add(sculpture);
    const geometry = new THREE.TorusKnotGeometry(1.22,0.35,96,10,2,3);
    const material = new THREE.MeshStandardMaterial({color:0x482d22,metalness:0.45,roughness:0.32,transparent:true,opacity:0.68});
    const knot = new THREE.Mesh(geometry,material);
    sculpture.add(knot);
    const wire = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0xf1dcc3,wireframe:true,transparent:true,opacity:0.20}));
    wire.scale.setScalar(1.004);
    sculpture.add(wire);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.98,0.012,6,100), new THREE.MeshBasicMaterial({color:0x482d22,transparent:true,opacity:0.35}));
    ring.rotation.x = Math.PI / 3;
    ring.rotation.y = Math.PI / 5;
    sculpture.add(ring);
    scene.add(new THREE.HemisphereLight(0xfff0d9,0x382419,2.1));
    const light = new THREE.DirectionalLight(0xffe7ce,3.1);
    light.position.set(-3,4,5);scene.add(light);
    const rim = new THREE.DirectionalLight(0xc99f70,1.4);
    rim.position.set(4,-2,-4);scene.add(rim);

    let paused = reducedMotion.matches;
    let visible = true;
    let frame = 0;
    let prev = 0;
    let elapsed = 0;
    const pointer = {x:0,y:0};
    function resize() {
      const width = Math.max(1,stage.clientWidth);
      const height = Math.max(1,stage.clientHeight);
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }
    function render(time) {
      frame=0;
      const delta=prev?Math.min((time-prev)/1000,0.05):0;
      prev=time;elapsed+=delta;
      sculpture.rotation.x = 0.35 + Math.sin(elapsed*0.6)*0.18 + pointer.y*0.22;
      sculpture.rotation.y = elapsed*0.45 + pointer.x*0.25;
      sculpture.rotation.z = Math.sin(elapsed*0.35)*0.20;
      renderer.render(scene,camera);
      if(!paused&&visible&&!document.hidden) frame=requestAnimationFrame(render);
    }
    function sync() {
      if (frame) cancelAnimationFrame(frame);
      frame=0;prev=0;
      pauseButton.setAttribute('aria-label',paused?'Запустить 3D-анимацию':'Приостановить 3D-анимацию');
      pauseButton.querySelector('span').textContent=paused?'▶':'Ⅱ';
      if(!paused&&visible&&!document.hidden) frame=requestAnimationFrame(render);
    }
    document.querySelector('.hero').addEventListener('pointermove',event=>{
      if(paused||reducedMotion.matches) return;
      const bounds=stage.getBoundingClientRect();
      pointer.x=Math.max(-1,Math.min(1,(event.clientX-bounds.left-bounds.width/2)/bounds.width));
      pointer.y=Math.max(-1,Math.min(1,(event.clientY-bounds.top-bounds.height/2)/bounds.height));
    });
    document.querySelector('.hero').addEventListener('pointerleave',()=>{pointer.x=0;pointer.y=0;});
    pauseButton.addEventListener('click',()=>{paused=!paused;sync();});
    reducedMotion.addEventListener('change',event=>{paused=event.matches;sync();});
    document.addEventListener('visibilitychange',sync);
    new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0.01}).observe(stage);
    new ResizeObserver(resize).observe(stage);
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();paused=true;sync();stage.classList.remove('ready');pauseButton.hidden=true;});
    canvas.addEventListener('webglcontextrestored',()=>{stage.classList.add('ready');pauseButton.hidden=false;resize();sync();});
    resize();sculpture.rotation.set(0.35,0.55,0.1);renderer.render(scene,camera);
    stage.classList.add('ready');pauseButton.hidden=false;sync();
  } catch (error) {
    console.info('3D-анимация недоступна, основной сайт работает.',error.message);
    stage.classList.remove('ready');pauseButton.hidden=true;
  }
}
initThree();
