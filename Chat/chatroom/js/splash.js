// Discord-style loading screen: shows on start, hides when the session check finishes.
(function () {
  const el = document.getElementById('splash');
  if (!el) return;
  const tips = [
    'Type @ai in any chat to ask the AI study tutor.',
    'Tap the green + on the side rail to create your own study group.',
    'Start a video call from the camera icon at the top of any channel.',
    'Share your screen in a call to study together.',
    'Turning your camera off fully releases it, so the camera light goes out.',
    'Use Browse in My Groups to join a classmate\'s group.',
    'Keep and share study notes in the Notes Hub.',
  ];
  const statusEl = document.getElementById('splashStatus');
  const tipEl = document.getElementById('splashTip');
  const setTip = () => { tipEl.textContent = tips[Math.floor(Math.random() * tips.length)]; };
  setTip();

  const started = Date.now();
  const MIN_MS = 1500;
  const hide = () => el.classList.add('hide');

  window.splash = {
    show(msg) { statusEl.textContent = msg || 'Loading...'; setTip(); el.classList.remove('hide'); },
    hide,
  };

  window.addEventListener('app:ready', () => {
    setTimeout(hide, Math.max(0, MIN_MS - (Date.now() - started)));
  }, { once: true });
  setTimeout(hide, 8000); // never get stuck, even offline
})();
