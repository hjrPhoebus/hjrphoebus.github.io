const menu = document.querySelector('.menu');
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) menu.setAttribute('aria-expanded', 'false');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});

// With JavaScript disabled, the complete text bibliography remains visible.
const papers = document.querySelector('.papers');
const filters = document.querySelector('.filters');
const buttons = filters.querySelectorAll('button');

function selectView(view) {
  if (papers.dataset.view === view) return;
  papers.dataset.view = view;
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  if (view === 'all') {
    for (const button of papers.querySelectorAll('.switch button:first-child')) button.click();
  }
}
function revealAnchor() {
  const item = document.getElementById(location.hash.slice(1));
  if (item?.matches('.additional')) {
    selectView('all');
    item.scrollIntoView();
  }
}
for (const button of buttons) button.addEventListener('click', () => selectView(button.dataset.view));
selectView('selected');
filters.hidden = false;
window.addEventListener('hashchange', revealAnchor);
revealAnchor();

const viewer = document.querySelector('.viewer');
const enlarged = viewer.querySelector('img');
viewer.addEventListener('click', event => {
  if (event.target !== enlarged) viewer.close();
});
for (const link of papers.querySelectorAll('.diagram')) {
  link.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    enlarged.src = link.href;
    enlarged.alt = link.querySelector('img').alt;
    viewer.showModal();
  });
}

// Only load a clip after its demo is selected. Pause hidden clips without seeking.
const demos = new Map();
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) demos.get(entry.target)(entry.isIntersecting);
});
document.addEventListener('visibilitychange', () => {
  for (const update of demos.values()) update();
});

for (const preview of papers.querySelectorAll('.preview')) {
  const diagram = preview.querySelector('.frame > .diagram');
  const example = preview.querySelector('.example');
  const [pipeline, demo] = preview.querySelectorAll('.switch button');
  const clips = [...example.querySelectorAll('video')];
  let visible = false;

  function update(inView = visible) {
    visible = inView;
    for (const clip of clips) {
      if (!visible || document.hidden || example.hidden) {
        clip.pause();
        continue;
      }
      if (!clip.poster) clip.poster = clip.dataset.poster;
      clip.play().catch(() => {
        // On browsers that restrict autoplay, clicking Demo retries playback.
      });
    }
  }
  function select(showDemo) {
    diagram.hidden = showDemo;
    example.hidden = !showDemo;
    pipeline.setAttribute('aria-pressed', String(!showDemo));
    demo.setAttribute('aria-pressed', String(showDemo));
    update();
  }
  pipeline.addEventListener('click', () => select(false));
  demo.addEventListener('click', () => select(true));

  if (!clips.length) continue;
  demos.set(preview, update);
  observer.observe(preview);
  const [mainClip, original] = clips;
  if (original) {
    const slider = example.querySelector('input');
    slider.addEventListener('input', () => slider.parentElement.style.setProperty('--split', slider.value + '%'));
    mainClip.addEventListener('timeupdate', () => {
      if (original.readyState && Math.abs(mainClip.currentTime - original.currentTime) > 0.1) {
        original.currentTime = mainClip.currentTime;
      }
    });
  }
}

// The Semantic Forcing excerpt plays at twice the source speed.
const stream = document.querySelector('#semantic-forcing video');
const promptLabel = document.querySelector('#semantic-forcing .prompt');
stream?.addEventListener('timeupdate', () => {
  const t = stream.currentTime;
  promptLabel.textContent = t < 7.25 ? 'Set down the cup' : t < 11 ? 'Look to the left'
    : t < 18.5 ? 'Face forward and rub your hands' : 'Rest your hands on the table';
});

const contacts = document.querySelectorAll('.contact details');
for (const contact of contacts) {
  const value = contact.querySelector('.contact-value');
  const copy = contact.querySelector('.copy-id');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(value.textContent.trim());
      copy.textContent = 'Copied!';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(value);
      copy.textContent = 'Selected';
    }
  });
  contact.addEventListener('toggle', () => { copy.textContent = 'Copy'; });
  document.addEventListener('click', event => {
    if (!contact.contains(event.target)) contact.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && contact.open) {
      contact.open = false;
      contact.querySelector('summary').focus();
    }
  });
}

// Use the saved counts offline or if GitHub rate-limits requests.
async function updateStars(link) {
  try {
    const response = await fetch('https://api.github.com/repos' + link.pathname, {
      credentials: 'omit', referrerPolicy: 'no-referrer'
    });
    if (!response.ok) return;
    const { stargazers_count: count } = await response.json();
    if (Number.isInteger(count) && count >= 0) {
      link.querySelector('.star-count').textContent = count.toLocaleString('en-US');
    }
  } catch {
    // The static link and star count still work without a connection.
  }
}
if (location.protocol === 'https:' || location.protocol === 'http:') {
  document.querySelectorAll('a.repo').forEach(updateStars);
}
