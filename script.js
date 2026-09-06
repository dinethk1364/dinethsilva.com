/* ---------- Theme toggle ---------- */
const body = document.body;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

function applyTheme(theme) {
  body.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
  localStorage.setItem('theme', theme);
}

applyTheme(localStorage.getItem('theme') || 'dark');

themeToggle.addEventListener('click', () => {
  const next = body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

/* ---------- Spotlight + mouse-trail particles (native cursor kept) ---------- */
const spotlight = document.getElementById('spotlight');
const fine = window.matchMedia('(pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;

if (fine) {
  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    document.documentElement.style.setProperty('--sx', mouseX + 'px');
    document.documentElement.style.setProperty('--sy', mouseY + 'px');
  });
}

const particleCanvas = document.getElementById('particleCanvas');

if (particleCanvas && fine && !reducedMotion) {
  const ctx = particleCanvas.getContext('2d');
  const LINK_DIST = 120;
  const MAX_LINKS = 3; // cap connections per particle so it never tangles into a knot
  const MOUSE_RADIUS = 170;
  const DENSITY = 24000; // one particle per this many px^2 (fewer, calmer particles)
  const MAX_PARTICLES = 55;

  let width, height, particles;

  function accentRgb() {
    const hex = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#e6b800';
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const num = parseInt(full, 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
  let [ar, ag, ab] = accentRgb();

  function initParticles() {
    const count = Math.min(MAX_PARTICLES, Math.round((width * height) / DENSITY));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
    }));
  }

  function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    particleCanvas.width = width * devicePixelRatio;
    particleCanvas.height = height * devicePixelRatio;
    particleCanvas.style.width = width + 'px';
    particleCanvas.style.height = height + 'px';
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    initParticles();
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  window.addEventListener('mouseleave', () => { mouseX = -9999; mouseY = -9999; });

  // pick up theme changes so the particle color follows the accent
  const themeObserver = new MutationObserver(() => { [ar, ag, ab] = accentRgb(); });
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });

  function tickParticles() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x <= 0 || p.x >= width) p.vx *= -1;
      if (p.y <= 0 || p.y >= height) p.vy *= -1;

      const dx = mouseX - p.x, dy = mouseY - p.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (dist < MOUSE_RADIUS) {
        const comfortDist = 55; // preferred orbit distance from the cursor
        const nx = dx / dist, ny = dy / dist;
        const radialPull = (dist - comfortDist) / MOUSE_RADIUS * 0.014;
        const swirl = 0.018 * (1 - dist / MOUSE_RADIUS); // gentle tangential drift = soft orbit, not a knot
        p.vx += nx * radialPull - ny * swirl;
        p.vy += ny * radialPull + nx * swirl;
        p.vx *= 0.97;
        p.vy *= 0.97;
      }

      const speed = Math.hypot(p.vx, p.vy);
      const maxSpeed = 0.5;
      if (speed > maxSpeed) {
        p.vx = (p.vx / speed) * maxSpeed;
        p.vy = (p.vy / speed) * maxSpeed;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.8)`;
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i++) {
      const neighbors = [];
      for (let j = 0; j < particles.length; j++) {
        if (i === j) continue;
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < LINK_DIST) neighbors.push({ j, dist });
      }
      neighbors.sort((a, b) => a.dist - b.dist);
      neighbors.slice(0, MAX_LINKS).forEach(({ j, dist }) => {
        if (j < i) return; // each link drawn once
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${0.14 * (1 - dist / LINK_DIST)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      const dxm = particles[i].x - mouseX, dym = particles[i].y - mouseY;
      const distm = Math.hypot(dxm, dym);
      if (distm < MOUSE_RADIUS) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(mouseX, mouseY);
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, ${0.3 * (1 - distm / MOUSE_RADIUS)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    requestAnimationFrame(tickParticles);
  }
  tickParticles();
}

/* ---------- Magnetic buttons ---------- */
if (fine && !reducedMotion) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - rect.left - rect.width / 2;
      const relY = e.clientY - rect.top - rect.height / 2;
      el.style.transform = `translate(${relX * 0.25}px, ${relY * 0.25}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = 'translate(0, 0)'; });
  });
}

/* ---------- Mobile hamburger nav ---------- */
const navToggle = document.getElementById('navToggle');
const navLinksEl = document.getElementById('navLinks');
const navOverlay = document.getElementById('navOverlay');

function setNavOpen(open) {
  navLinksEl.classList.toggle('open', open);
  navOverlay.classList.toggle('open', open);
  navToggle.classList.toggle('active', open);
  navToggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}

navToggle.addEventListener('click', () => setNavOpen(!navLinksEl.classList.contains('open')));
navOverlay.addEventListener('click', () => setNavOpen(false));

navLinksEl.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    setNavOpen(false);
    if (target) {
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 280);
    }
  });
});

navLinksEl.querySelectorAll('.nav-terminal-btn').forEach((btn) => {
  btn.addEventListener('click', () => setNavOpen(false));
});

/* ---------- Fixed nav scrolled state + active link ---------- */
const siteNav = document.getElementById('siteNav');
window.addEventListener('scroll', () => {
  siteNav.classList.toggle('scrolled', window.scrollY > 20);
});

/* ---------- Scroll reveal ---------- */
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
revealEls.forEach((el) => revealObserver.observe(el));

/* ---------- Hero role typing effect ---------- */
const roles = ['small tools.', 'C projects.', 'web front ends.', 'my portfolio.'];
const roleText = document.getElementById('roleText');
let roleIndex = 0, charIndex = 0, deleting = false;

function typeLoop() {
  const current = roles[roleIndex];
  if (!deleting) {
    charIndex++;
    roleText.textContent = current.slice(0, charIndex);
    if (charIndex === current.length) { deleting = true; setTimeout(typeLoop, 1400); return; }
  } else {
    charIndex--;
    roleText.textContent = current.slice(0, charIndex);
    if (charIndex === 0) { deleting = false; roleIndex = (roleIndex + 1) % roles.length; }
  }
  setTimeout(typeLoop, deleting ? 40 : 70);
}
typeLoop();

/* ---------- Popup terminal ---------- */
const terminalModal = document.getElementById('terminalModal');
const terminalBody = document.getElementById('terminalBody');
const terminalInput = document.getElementById('terminalInput');
const terminalInputRow = document.getElementById('terminalInputRow');
let history = [];
let historyIndex = -1;

function setTerminalState(state) {
  terminalModal.classList.remove('state-docked', 'state-maximized', 'state-minimized', 'state-closed');
  terminalModal.classList.add(`state-${state}`);
  terminalModal.setAttribute('aria-hidden', state === 'closed' ? 'true' : 'false');
  if (state === 'maximized') setTimeout(() => terminalInput.focus(), 260);
}

function openTerminal() { setTerminalState('maximized'); }
function closeTerminal() { setTerminalState('closed'); }
function minimizeTerminal() { setTerminalState('minimized'); }
function restoreDocked() { setTerminalState('docked'); }
function toggleMaximize() {
  const isMaximized = terminalModal.classList.contains('state-maximized');
  setTerminalState(isMaximized ? 'docked' : 'maximized');
}

document.querySelectorAll('[data-action="open-terminal"]').forEach((el) => {
  el.addEventListener('click', openTerminal);
});
document.querySelectorAll('[data-action="close-terminal"]').forEach((el) => {
  el.addEventListener('click', closeTerminal);
});
document.querySelectorAll('[data-action="minimize-terminal"]').forEach((el) => {
  el.addEventListener('click', minimizeTerminal);
});
document.querySelectorAll('[data-action="maximize-terminal"]').forEach((el) => {
  el.addEventListener('click', toggleMaximize);
});
document.querySelectorAll('[data-action="dismiss-terminal"]').forEach((el) => {
  el.addEventListener('click', restoreDocked);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && terminalModal.classList.contains('state-maximized')) restoreDocked();
  if (e.key.toLowerCase() === 't' && !terminalModal.classList.contains('state-maximized')) {
    const active = document.activeElement;
    const typing = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA');
    if (!typing) openTerminal();
  }
});

document.querySelectorAll('.terminal-quickrow button').forEach((btn) => {
  btn.addEventListener('click', () => {
    terminalInput.value = btn.dataset.cmd;
    runCommand(terminalInput.value);
    terminalInput.value = '';
    refreshCmdHighlight();
  });
});

const commands = {
  help: () => `<span class="cmd">help</span> — show this list
<span class="cmd">whoami</span> — quick intro
<span class="cmd">about</span> — who I am
<span class="cmd">skills</span> — tech I work with
<span class="cmd">projects</span> — what I've built
<span class="cmd">experience</span> — where I've studied / worked
<span class="cmd">goto &lt;section&gt;</span> — jump to a page section
<span class="cmd">contact</span> — reach out
<span class="cmd">cv</span> — request my CV
<span class="cmd">social</span> — find me online
<span class="cmd">neofetch</span> — system info
<span class="cmd">theme</span> — toggle light / dark
<span class="cmd">ls</span> — list page sections
<span class="cmd">pwd</span> — print working "directory"
<span class="cmd">cat &lt;file&gt;</span> — print a section as a file
<span class="cmd">echo &lt;text&gt;</span> — repeat text back
<span class="cmd">date</span> — current date and time
<span class="cmd">uname -a</span> — system identification
<span class="cmd">hostname</span> — print the hostname
<span class="cmd">uptime</span> — how long this "session" has been up
<span class="cmd">top</span> — a very honest process list
<span class="cmd">cd &lt;section&gt;</span> — jump to a section, cd-style
<span class="cmd">history</span> — commands you've run this session
<span class="cmd">man &lt;command&gt;</span> — manual page for a command
<span class="cmd">sudo &lt;anything&gt;</span> — try it and see
<span class="cmd">mkdir</span> / <span class="cmd">touch</span> / <span class="cmd">rm</span> / <span class="cmd">curl</span> — all politely refuse
<span class="cmd">exit</span> / <span class="cmd">logout</span> — close the terminal
<span class="cmd">clear</span> — clear the screen`,

  whoami: () => 'visitor — but you\'re here to learn about Dineth, a Computer Science student.',
  about: () => 'First-year Computer Science undergraduate at the University of Colombo School of Computing (UCSC). Exploring Full-Stack Development, Linux environments, Cloud Engineering, and modern software workflows.',
  skills: () => 'Languages: C, JavaScript, Python, HTML/CSS\nCoursework: software engineering, digital electronics, discrete mathematics, linear algebra\nTools: Git, GitHub, VS Code',
  projects: () => '1. Monopoly-LK — Monopoly-style simulation in C\n2. E-commerce site — HTML/CSS/JS storefront\nType "goto projects" to see the full section.',
  experience: () => 'BSc in Computer Science, your university (2024 — present).\nType "goto experience" for the full timeline.',
  contact: () => 'Email: youremail@example.com\nType "goto contact" to use the contact form.',
  cv: () => 'CV requests: email youremail@example.com with the subject "CV request".',
  social: () => 'GitHub: github.com/yourusername\nLinkedIn: linkedin.com/in/yourusername',
  blog: () => 'No articles published yet — check back soon.',
  articles: () => 'No articles published yet — check back soon.\nType "goto articles" to see the section.',
  neofetch: () => `dinethsilva@web
-------------------------
OS: DinethOS (student build)
Languages: C, JavaScript, Python
Currently: BSc Computer Science
Uptime: still learning
Shell: this terminal`,
  theme: () => {
    const next = body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    return `theme set to ${next}`;
  },
  clear: () => {
    Array.from(terminalBody.children).forEach((child) => {
      if (child !== terminalInputRow) child.remove();
    });
    return null;
  },

  pwd: () => '/home/dinethsilva/portfolio',

  ls: () => 'about.txt  skills.txt  projects.txt  articles.txt  experience.txt  contact.txt',

  cat: (args) => {
    const fileMap = { about: 'about', skills: 'skills', projects: 'projects', articles: 'articles', experience: 'experience', contact: 'contact' };
    const file = (args[0] || '').toLowerCase().replace(/\.txt$/, '');
    if (!file) return 'usage: cat <file>';
    if (fileMap[file]) return commands[fileMap[file]]();
    return `cat: ${escapeHtml(args[0])}: No such file or directory`;
  },

  echo: (args) => args.join(' '),

  date: () => new Date().toString(),

  'uname': () => 'DinethOS 1.0 portfolio-terminal x86_64',

  history: () => (history.length ? history.map((h, i) => `${i + 1}  ${h}`).join('\n') : 'no commands yet'),

  man: (args) => {
    const key = (args[0] || '').toLowerCase();
    const pages = {
      help: 'help — lists every available command in this terminal.',
      goto: 'goto <section> — scrolls the page to the given section (about, skills, projects, articles, experience, contact).',
      ls: 'ls — lists the page sections as if they were files.',
      cat: 'cat <file> — prints the content of a section "file", e.g. cat about.txt',
      echo: 'echo <text> — prints the text you give it back to the terminal.',
      sudo: 'sudo <command> — attempts to run a command as root. Almost certainly won\'t work here.',
    };
    if (!key) return 'usage: man <command>';
    return pages[key] || `No manual entry for ${escapeHtml(key)}`;
  },

  sudo: () => 'dinethsilva is not in the sudoers file. This incident will be reported. (not really.)',

  hostname: () => 'web',

  uptime: () => 'up since you opened this page — still learning, 0 crashes today',

  top: () => 'PID   COMMAND\n1     studying\n2     debugging\n3     drinking coffee\n4     this terminal',

  cd: (args) => {
    const target = (args[0] || '').toLowerCase().replace(/^~\/?/, '');
    if (!target || target === '~') return commands.pwd();
    const el = document.getElementById(target);
    if (el) {
      minimizeTerminal();
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 150);
      return `cd: moved to ${target}`;
    }
    return `cd: no such directory: ${escapeHtml(args[0] || '')}`;
  },

  mkdir: () => 'mkdir: cannot create directory — this filesystem is read-only (it\'s just a portfolio).',
  touch: () => 'touch: cannot touch — read-only filesystem.',
  rm: (args) => (args.join(' ').includes('-rf') ? 'nice try — this isn\'t a real filesystem.' : 'rm: read-only filesystem.'),
  curl: () => 'curl: (6) could not resolve host — no real network access from this terminal.',

  exit: () => { minimizeTerminal(); return 'logging out...'; },
  logout: () => { minimizeTerminal(); return 'logging out...'; },
};

function runCommand(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return;

  history.push(trimmed);
  historyIndex = history.length;

  const [cmd, ...args] = trimmed.split(/\s+/);
  const key = cmd.toLowerCase();
  const isKnown = key === 'goto' || Object.prototype.hasOwnProperty.call(commands, key);
  const echo = document.createElement('div');
  echo.className = 'terminal-line';
  echo.innerHTML = `<span class="prompt"><span class="prompt-user">dinethsilva</span><span class="prompt-sep">@</span><span class="prompt-user">web</span><span class="prompt-sep">:</span><span class="prompt-dir">~</span><span class="prompt-sep">$</span></span> <span class="${isKnown ? 'echo-cmd-valid' : 'echo-cmd-invalid'}">${escapeHtml(trimmed)}</span>`;
  terminalBody.insertBefore(echo, terminalInputRow);

  if (key === 'goto') {
    const target = (args[0] || '').toLowerCase();
    const el = document.getElementById(target);
    if (el) {
      minimizeTerminal();
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 150);
      appendLine(`jumping to "${target}"...`);
    } else {
      appendLine(`no section named "${target}". try: about, skills, projects, experience, contact`);
    }
  } else if (commands[key]) {
    const output = commands[key](args);
    if (output) appendLine(output);
  } else {
    appendLine(`command not found: ${escapeHtml(cmd)}. Type "help" for available commands.`);
  }

  terminalBody.scrollTop = terminalBody.scrollHeight;
}

function appendLine(text) {
  const line = document.createElement('div');
  line.className = 'terminal-line';
  line.innerHTML = text;
  terminalBody.insertBefore(line, terminalInputRow);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function refreshCmdHighlight() {
  const firstWord = terminalInput.value.trim().split(/\s+/)[0];
  const key = (firstWord || '').toLowerCase();
  const isKnown = !!key && (key === 'goto' || Object.prototype.hasOwnProperty.call(commands, key));
  terminalInput.classList.toggle('cmd-invalid', !!key && !isKnown);
  terminalInput.classList.toggle('cmd-valid', isKnown);
}

terminalInput.addEventListener('input', refreshCmdHighlight);

terminalInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    runCommand(terminalInput.value);
    terminalInput.value = '';
    refreshCmdHighlight();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (historyIndex > 0) { historyIndex--; terminalInput.value = history[historyIndex] || ''; refreshCmdHighlight(); }
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (historyIndex < history.length - 1) { historyIndex++; terminalInput.value = history[historyIndex] || ''; }
    else { historyIndex = history.length; terminalInput.value = ''; }
    refreshCmdHighlight();
  }
});

terminalBody.addEventListener('click', () => terminalInput.focus());

/* ---------- Rotating tag sphere (hero) ---------- */
const skillCloud = document.getElementById('heroCloud');
const skillData = [
  { name: 'TypeScript' }, { name: 'React' }, { name: 'Next.js' },
  { name: 'JavaScript' }, { name: 'Java' }, { name: 'Python' },
  { name: 'Node.js' }, { name: 'Tailwind' }, { name: 'SQL' },
  { name: 'MongoDB' }, { name: 'AWS' }, { name: 'Jenkins' },
  { name: 'Argo CD' }, { name: 'Kubernetes' }, { name: 'Terraform' },
  { name: 'ServiceNow' }, { name: 'GitHub' }, { name: 'Docker' }, { name: 'Git' },
];

function initHeroSphere(container) {
  if (!container) return;

  const els = skillData.map((item) => {
    const el = document.createElement('span');
    el.className = 'cloud-tag';
    el.textContent = item.name;
    container.appendChild(el);
    return el;
  });

  const n = els.length;
  const points = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    points.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }

  let rotX = 0.25, rotY = 0;
  let tiltX = 0, tiltY = 0;
  let w = 0, h = 0, cx = 0, cy = 0, sphereR = 0, focal = 0;

  function measure() {
    w = container.clientWidth || 320;
    h = container.clientHeight || 320;
    cx = w / 2;
    cy = h / 2;
    sphereR = Math.min(w, h) * 0.42;
    focal = sphereR * 2.6;
  }
  measure();
  window.addEventListener('resize', measure);

  container.addEventListener('mousemove', (e) => {
    const rect = container.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width * 2 - 1;
    const ny = (e.clientY - rect.top) / rect.height * 2 - 1;
    tiltY = nx * 0.9;
    tiltX = ny * -0.6;
  });
  container.addEventListener('mouseleave', () => { tiltX = 0; tiltY = 0; });

  const autoSpin = reducedMotion ? 0 : 0.0022;

  function frame() {
    rotY += autoSpin + tiltY * 0.012;
    rotX += (tiltX - rotX) * 0.03;

    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    points.forEach((p, i) => {
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.x * sinY + p.z * cosY;
      const y1 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      const scale = focal / (focal - z2 * sphereR);
      const sx = cx + x1 * sphereR * scale;
      const sy = cy + y1 * sphereR * scale;
      const depth = (z2 + 1) / 2;

      const el = els[i];
      el.style.left = sx + 'px';
      el.style.top = sy + 'px';
      el.style.fontSize = (11 + depth * 19) + 'px';
      el.style.opacity = (0.3 + depth * 0.7).toFixed(2);
      el.style.zIndex = Math.round(depth * 100);
      el.style.color = depth > 0.55 ? 'var(--accent)' : 'var(--text-soft)';
    });

    requestAnimationFrame(frame);
  }
  frame();
}

initHeroSphere(skillCloud);

/* ---------- Project card tilt ---------- */
if (fine && !reducedMotion) {
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(600px) rotateX(${-py * 6}deg) rotateY(${px * 6}deg) translateY(-2px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = 'perspective(600px) rotateX(0) rotateY(0) translateY(0)';
    });
  });
}

/* ---------- Project filter ---------- */
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    projectCards.forEach((card) => {
      const tags = card.dataset.tags.split(' ');
      card.style.display = (filter === 'all' || tags.includes(filter)) ? '' : 'none';
    });
  });
});

/* ---------- Scrollspy nav ---------- */
const navLinks = document.querySelectorAll('.nav-links a[data-nav]');
const sections = document.querySelectorAll('main section[id]');

const spyObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      navLinks.forEach((link) => link.classList.remove('active'));
      const active = document.querySelector(`.nav-links a[data-nav="${entry.target.id}"]`);
      if (active) active.classList.add('active');
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });

sections.forEach((s) => spyObserver.observe(s));

/* ---------- Back to top ---------- */
const backToTop = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  backToTop.classList.toggle('visible', window.scrollY > 500);
});
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Contact form (mailto, no backend needed) ---------- */
const contactForm = document.getElementById('contactForm');
const formNote = document.getElementById('formNote');

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('cName').value.trim();
  const email = document.getElementById('cEmail').value.trim();
  const message = document.getElementById('cMessage').value.trim();

  const subject = encodeURIComponent(`Portfolio contact from ${name}`);
  const mailBody = encodeURIComponent(`${message}\n\n— ${name} (${email})`);
  window.location.href = `mailto:youremail@example.com?subject=${subject}&body=${mailBody}`;
  formNote.textContent = 'Opening your email app...';
});

/* ---------- Copy email ---------- */
const copyEmailBtn = document.getElementById('copyEmail');
copyEmailBtn.addEventListener('click', () => {
  const email = 'youremail@example.com';
  navigator.clipboard.writeText(email).then(() => {
    const original = copyEmailBtn.innerHTML;
    copyEmailBtn.innerHTML = `${email} <span class="copy-hint">copied!</span>`;
    setTimeout(() => { copyEmailBtn.innerHTML = original; }, 1500);
  });
});

/* ---------- Footer year ---------- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Hide the floating terminal near the footer, so it doesn't sit on top of it ---------- */
const siteFooterEl = document.getElementById('siteFooter');
if (siteFooterEl && 'IntersectionObserver' in window) {
  const footerObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      terminalModal.classList.toggle('near-footer', entry.isIntersecting);
    });
  }, { threshold: 0 });
  footerObserver.observe(siteFooterEl);
}

/* ---------- Init ---------- */
