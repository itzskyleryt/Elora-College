const STORAGE_KEY = 'chatroom_space_hub_v4';

const BANNER_CLASSES = {
  space: 'bg-gradient-to-r from-space-950 via-space-800 to-space-600',
  emerald: 'bg-gradient-to-r from-emerald-950 via-teal-800 to-emerald-600',
  violet: 'bg-gradient-to-r from-indigo-950 via-violet-800 to-purple-600',
  amber: 'bg-gradient-to-r from-amber-950 via-orange-800 to-amber-600',
};

const PRESENCE_META = {
  online: { label: 'Online', dot: 'bg-emerald-400' },
  studying: { label: 'In Study Mode', dot: 'bg-sky-400' },
  idle: { label: 'Idle', dot: 'bg-amber-400' },
  dnd: { label: 'Do Not Disturb', dot: 'bg-rose-500' },
};

const flaggedWords = ['stupid', 'idiot', 'dumb', 'shut up', 'fool'];

function createDefaultState() {
  return {
    savedAccount: null,
    user: {
      signedIn: false,
      fullName: 'Student Name',
      username: 'student',
      regNo: 'EC/24/25/001',
      email: '',
      selectedClass: 'SSS1',
      presence: 'online',
      customStatus: 'Ready to study',
      bio: 'Focused on mastering sciences, mathematics, and exam prep together.',
      bannerTheme: 'space',
    },
    activeServer: 'school',
    activeConvId: 'general-hub',
    voiceRoom: null,
    isMuted: false,
    editingNoteId: null,
    pendingDeleteMsgId: null,
    notesHub: [
      {
        id: 'note-math-1',
        title: 'Quadratic Equations & Factoring',
        subject: 'Mathematics',
        body: 'Standard form: ax² + bx + c = 0 (a ≠ 0).\nQuadratic formula: x = [-b ± √(b² - 4ac)] / 2a.\nDiscriminant Δ = b² - 4ac shows nature of roots.',
      },
      {
        id: 'note-phy-1',
        title: "Newton's Laws of Motion",
        subject: 'Physics',
        body: '1st Law: Inertia keeps state unless acted on by net force.\n2nd Law: F = m × a.\n3rd Law: Action and reaction are equal and opposite.',
      },
      {
        id: 'note-chem-1',
        title: 'Mole Concept & Stoichiometry',
        subject: 'Chemistry',
        body: '1 mole contains Avogadro number (6.022 × 10²³) particles.\nMoles (n) = Mass (g) / Molar Mass (g/mol).',
      },
      {
        id: 'note-eng-1',
        title: 'Active Study & Essay Structure',
        subject: 'English & Study',
        body: 'Use active recall and spaced repetition.\nStructure essays with a clear thesis, topic sentences, evidence, and concise conclusion.',
      },
    ],
    conversations: {
      'general-hub': {
        title: '# general-hub',
        badge: 'School Hub',
        desc: 'Main school & class hub conversation stream',
        icon: 'fa-hashtag',
        privacy: 'ChatGuard Bot Active • Friendly student hub',
        messages: [
          {
            id: 'm-1',
            sender: 'Head Prefect (SS3)',
            role: 'Prefect',
            time: '08:30 AM',
            text: 'Welcome to CHATROOM! Click your profile anytime to customize your status, bio, and banner.',
            isSelf: false,
            reactions: { '🚀': 3, '👏': 2 },
          },
          {
            id: 'm-2',
            sender: 'AI Study Tutor',
            role: 'AI Bot',
            time: '08:35 AM',
            text: 'Need help breaking down a topic or making a study plan? Switch to #ai-study-tutor anytime!',
            isSelf: false,
            isBot: true,
            reactions: { '🤖': 4 },
          },
        ],
      },
      'ai-tutor': {
        title: '# ai-study-tutor',
        badge: 'AI Tutor',
        desc: 'Ask study questions, get explanations, and generate practice problems',
        icon: 'fa-robot',
        isAiChannel: true,
        privacy: 'AI Study Assistant • Instant explanations & study tips',
        messages: [
          {
            id: 'ai-welcome-1',
            sender: 'AI Study Tutor',
            role: 'AI Bot',
            time: 'Now',
            text: 'Hi! Ask me any study question in Math, Science, English, or exam prep—or tap one of the quick prompt chips above.',
            isSelf: false,
            isBot: true,
            reactions: { '✨': 2 },
          },
        ],
      },
      'class-announcements': {
        title: '# class-announcements',
        badge: 'Official',
        desc: 'School notices, exam schedules, and academic updates',
        icon: 'fa-bullhorn',
        privacy: 'Official Notices • Keep announcements clear',
        messages: [
          {
            id: 'ann-1',
            sender: 'Academic Coordinator',
            role: 'Staff',
            time: '09:00 AM',
            text: 'Continuous assessment and study group notes are available inside the Notes Hub.',
            isSelf: false,
            reactions: { '📌': 5 },
          },
        ],
      },
      'homework-help': {
        title: '# homework-help',
        badge: 'Academic',
        desc: 'Solve assignments together and share study notes',
        icon: 'fa-hashtag',
        privacy: 'Class Study Channel • Auto-Mod Active',
        messages: [
          {
            id: 'hw-1',
            sender: 'Aisha B.',
            role: 'Student',
            time: '10:15 AM',
            text: 'Anyone free to review simultaneous equations and physics motion graphs today?',
            isSelf: false,
            reactions: { '📚': 2 },
          },
        ],
      },
      'grp-science': {
        title: 'Science Study Group',
        badge: 'Group Chat',
        desc: 'Physics, Chemistry & Biology study squad',
        icon: 'fa-flask',
        privacy: 'Student Study Group',
        messages: [
          {
            id: 'sci-1',
            sender: 'Zainab M.',
            role: 'Student',
            time: '11:05 AM',
            text: 'I added a Newton Laws note to the Notes Hub—feel free to share it into chat!',
            isSelf: false,
            reactions: { '🔬': 3 },
          },
        ],
      },
      'dm-aisha': {
        title: 'Aisha B.',
        badge: 'Online',
        desc: 'Direct Message • Classmate',
        icon: 'fa-user',
        privacy: 'Direct Message • Private student chat',
        messages: [
          {
            id: 'dm-1',
            sender: 'Aisha B.',
            role: 'Student',
            time: '11:20 AM',
            text: 'Hey! Ready for today’s study session?',
            isSelf: false,
            reactions: {},
          },
        ],
      },
      'grp-examprep': {
        title: 'Exam Prep Team',
        badge: 'Study Squad',
        desc: 'Revision sprints & practice questions',
        icon: 'fa-graduation-cap',
        privacy: 'Private Study Squad',
        messages: [
          {
            id: 'ex-1',
            sender: 'Tolu K.',
            role: 'Student',
            time: '12:10 PM',
            text: 'Let’s do a quick 20-minute revision round before logging off.',
            isSelf: false,
            reactions: { '🔥': 2 },
          },
        ],
      },
    },
  };
}

let state = createDefaultState();
let authMode = 'login';
let toastTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    state = {
      ...base,
      ...parsed,
      user: { ...base.user, ...(parsed.user || {}) },
      conversations: { ...base.conversations, ...(parsed.conversations || {}) },
      notesHub: Array.isArray(parsed.notesHub) && parsed.notesHub.length ? parsed.notesHub : base.notesHub,
      pendingDeleteMsgId: null,
    };
  } catch (err) {
    console.warn('Could not load saved state:', err);
  }
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist state:', err);
  }
}

function showToast(title, message, type = 'info') {
  const banner = document.getElementById('toastBanner');
  const titleEl = document.getElementById('toastTitle');
  const msgEl = document.getElementById('toastMessage');
  const iconEl = document.getElementById('toastIcon');

  titleEl.textContent = title;
  msgEl.textContent = message;

  if (type === 'warn') {
    iconEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-amber-600"></i>';
  } else if (type === 'success') {
    iconEl.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-600"></i>';
  } else {
    iconEl.innerHTML = '<i class="fa-solid fa-circle-info text-space-600"></i>';
  }

  banner.classList.remove('hidden');
  requestAnimationFrame(() => {
    banner.classList.remove('translate-y-[-10px]', 'opacity-0');
  });

  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 3600);
}

function hideToast() {
  const banner = document.getElementById('toastBanner');
  banner.classList.add('translate-y-[-10px]', 'opacity-0');
  setTimeout(() => banner.classList.add('hidden'), 250);
}

function goToStep(step) {
  document.getElementById('stepLogin').classList.add('hidden');
  document.getElementById('stepClassSelect').classList.add('hidden');
  document.getElementById('stepChatroom').classList.add('hidden');

  if (step === 'login') document.getElementById('stepLogin').classList.remove('hidden');
  else if (step === 'class') document.getElementById('stepClassSelect').classList.remove('hidden');
  else if (step === 'chatroom') document.getElementById('stepChatroom').classList.remove('hidden');
}

function switchLoginRole(role) {
  const studentBtn = document.getElementById('tabStudentBtn');
  const operatorBtn = document.getElementById('tabOperatorBtn');
  const studentPanel = document.getElementById('studentLoginPanel');
  const operatorPanel = document.getElementById('operatorLoginPanel');

  if (role === 'student') {
    studentBtn.className = 'seg-btn seg-active';
    operatorBtn.className = 'seg-btn';
    studentPanel.classList.remove('hidden');
    operatorPanel.classList.add('hidden');
  } else {
    operatorBtn.className = 'seg-btn seg-active';
    studentBtn.className = 'seg-btn';
    operatorPanel.classList.remove('hidden');
    studentPanel.classList.add('hidden');
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const notice = document.getElementById('authNotice');
  notice.classList.add('hidden');

  document.querySelectorAll('#authForm [data-modes]').forEach((el) => {
    const allowed = (el.dataset.modes || '').split(' ');
    el.classList.toggle('hidden', !allowed.includes(mode));
  });

  const submitLabel = document.getElementById('authSubmitLabel');
  const passLabel = document.getElementById('passLabel');
  const linkA = document.getElementById('linkA');
  const linkB = document.getElementById('linkB');

  if (mode === 'login') {
    submitLabel.textContent = 'Sign in';
    passLabel.textContent = 'Password';
    linkA.textContent = 'New student? Register';
    linkA.onclick = () => setAuthMode('register');
    linkB.textContent = 'Forgot password?';
    linkB.onclick = () => setAuthMode('forgot');
  } else if (mode === 'register') {
    submitLabel.textContent = 'Create Student Account';
    passLabel.textContent = 'Password';
    linkA.textContent = 'Have an account? Sign in';
    linkA.onclick = () => setAuthMode('login');
    linkB.textContent = '';
  } else if (mode === 'forgot') {
    submitLabel.textContent = 'Send Reset Notice';
    passLabel.textContent = 'Password';
    linkA.textContent = 'Back to Sign in';
    linkA.onclick = () => setAuthMode('login');
    linkB.textContent = '';
  }

  const heads = {
    login: ['Welcome back', 'Sign in with your school email.'],
    register: ['Create your account', 'Join your class in under a minute.'],
    forgot: ['Reset password', "We'll email you a reset link."],
  };
  const h = heads[mode] || heads.login;
  const hEl = document.getElementById('authHeading');
  const sEl = document.getElementById('authSub');
  if (hEl) hEl.textContent = h[0];
  if (sEl) sEl.textContent = h[1];
  const tl = document.getElementById('authTabLogin');
  const tr = document.getElementById('authTabRegister');
  if (tl) tl.className = 'seg-btn' + (mode === 'login' ? ' seg-active' : '');
  if (tr) tr.className = 'seg-btn' + (mode === 'register' ? ' seg-active' : '');
}

function togglePasswordVisibility() {
  const input = document.getElementById('passwordInput');
  const icon = document.getElementById('passwordEyeIcon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

function renderSavedAccountBar() {
  const bar = document.getElementById('savedAccountBar');
  const label = document.getElementById('savedAccountLabel');
  if (state.savedAccount && state.savedAccount.fullName) {
    label.textContent = `${state.savedAccount.fullName} (${state.savedAccount.regNo || 'Student'})`;
    bar.classList.remove('hidden');
    const emailInput = document.getElementById('emailInput');
    if (!emailInput.value.trim()) {
      emailInput.value = state.savedAccount.email || state.savedAccount.regNo || '';
    }
  } else {
    bar.classList.add('hidden');
  }
}

function quickResumeSavedAccount() {
  if (!state.savedAccount) return;
  state.user = {
    ...state.user,
    ...state.savedAccount,
    signedIn: true,
  };
  persistState();
  openClassSelection();
}

function openClassSelection() {
  document.getElementById('classRegBadge').textContent = state.user.regNo || 'EC/24/25/001';
  document.getElementById('greetingStudentName').textContent = state.user.fullName || 'Student';
  goToStep('class');
  if (state.user.selectedClass) {
    selectClass(state.user.selectedClass);
  }
}

function selectClass(className) {
  state.user.selectedClass = className;
  persistState();

  document.querySelectorAll('.class-card').forEach((card) => {
    card.classList.remove('border-space-950', 'bg-white', 'ring-2', 'ring-space-600/30');
    card.classList.add('border-slate-200/90', 'bg-white/80');
  });

  const activeCard = document.querySelector(`.class-card[data-class="${className}"]`);
  if (activeCard) {
    activeCard.classList.remove('border-slate-200/90', 'bg-white/80');
    activeCard.classList.add('border-space-950', 'bg-white', 'ring-2', 'ring-space-600/30');
  }

  const btn = document.getElementById('enterChatroomBtn');
  btn.disabled = false;
  btn.className = 'w-full py-4 px-6 rounded-full bg-space-950 hover:bg-space-800 active:scale-[0.99] text-white font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 cursor-pointer';
  btn.innerHTML = `<span>Enter ${escapeHTML(className)} CHATROOM</span> <i class="fa-solid fa-rocket text-space-400"></i>`;
}

function enterChatroom() {
  state.user.signedIn = true;
  persistState();
  syncUserIdentityUI();
  goToStep('chatroom');
  switchServer(state.activeServer || 'school');
  openConversation(state.activeConvId || 'general-hub');
}

function signOut() {
  state.user.signedIn = false;
  persistState();
  document.getElementById('passwordInput').value = '';
  renderSavedAccountBar();
  goToStep('login');
  showToast('Signed Out', 'Your account and study workspace remain saved for next time.', 'info');
}

function getInitials(name) {
  const parts = (name || 'ST').trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '')).toUpperCase() || 'ST';
}

function syncUserIdentityUI() {
  const cls = state.user.selectedClass || 'SSS1';
  const name = state.user.fullName || 'Student';
  const presence = PRESENCE_META[state.user.presence] || PRESENCE_META.online;
  const statusLine = state.user.customStatus ? `${presence.label} • ${state.user.customStatus}` : presence.label;

  document.getElementById('railClassLabel').textContent = cls;
  document.getElementById('sidebarClassPill').textContent = cls;
  document.getElementById('footerAvatar').textContent = getInitials(name);
  document.getElementById('footerStudentName').textContent = name;
  document.getElementById('footerStatusText').textContent = statusLine;

  const dot = document.getElementById('footerPresenceDot');
  dot.className = `absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ${presence.dot} border-2 border-space-950`;
}

// Profile Modal
function openProfileModal() {
  document.getElementById('profileNameInput').value = state.user.fullName || '';
  document.getElementById('profilePresenceSelect').value = state.user.presence || 'online';
  document.getElementById('profileStatusInput').value = state.user.customStatus || '';
  document.getElementById('profileBioInput').value = state.user.bio || '';
  document.getElementById('profileBannerSelect').value = state.user.bannerTheme || 'space';

  syncProfilePreview();
  document.getElementById('profileModal').classList.remove('hidden');
}

function closeProfileModal() {
  document.getElementById('profileModal').classList.add('hidden');
}

function syncProfilePreview() {
  const name = document.getElementById('profileNameInput').value.trim() || state.user.fullName || 'Student';
  const presenceKey = document.getElementById('profilePresenceSelect').value;
  const bannerKey = document.getElementById('profileBannerSelect').value;
  const pMeta = PRESENCE_META[presenceKey] || PRESENCE_META.online;
  const bannerClass = BANNER_CLASSES[bannerKey] || BANNER_CLASSES.space;

  document.getElementById('profileModalNameDisplay').textContent = name;
  document.getElementById('profileModalRegDisplay').textContent = state.user.regNo || 'EC/24/25/001';
  document.getElementById('profileModalClassDisplay').textContent = state.user.selectedClass || 'SSS1';
  document.getElementById('profileModalAvatar').textContent = getInitials(name);
  document.getElementById('profileModalDot').className = `absolute -bottom-1 -right-1 w-4 h-4 rounded-full ${pMeta.dot} border-2 border-white`;
  document.getElementById('profileModalBanner').className = `h-20 w-full ${bannerClass} px-5 flex items-center justify-between text-white shrink-0`;
}

function saveProfileChanges() {
  const fullName = document.getElementById('profileNameInput').value.trim();
  if (!fullName) {
    showToast('Name Required', 'Display name cannot be empty.', 'warn');
    return;
  }

  state.user.fullName = fullName;
  state.user.presence = document.getElementById('profilePresenceSelect').value;
  state.user.customStatus = document.getElementById('profileStatusInput').value.trim();
  state.user.bio = document.getElementById('profileBioInput').value.trim();
  state.user.bannerTheme = document.getElementById('profileBannerSelect').value;

  if (state.savedAccount) {
    state.savedAccount = { ...state.savedAccount, ...state.user };
  }

  persistState();
  syncUserIdentityUI();
  renderMessages();
  closeProfileModal();
  showToast('Profile Updated', 'Your profile card, status, and theme are saved.', 'success');
}

// Server & Conversation Navigation
function switchServer(serverKey) {
  state.activeServer = serverKey;
  persistState();

  document.querySelectorAll('.rail-btn').forEach((btn) => {
    btn.classList.remove('ring-2', 'ring-space-400', 'bg-space-600');
  });
  const activeRail = document.getElementById(`rail-${serverKey}`);
  if (activeRail) {
    activeRail.classList.add('ring-2', 'ring-space-400', 'bg-space-600');
  }

  const titleEl = document.getElementById('sidebarServerTitle');
  const subEl = document.getElementById('sidebarServerSubtitle');
  const chSec = document.getElementById('channelsSection');
  const waSec = document.getElementById('whatsappChatsSection');

  if (serverKey === 'school') {
    titleEl.textContent = 'School Hub';
    subEl.textContent = 'Official Campus & Class Network';
    chSec.classList.remove('hidden');
    waSec.classList.remove('hidden');
  } else if (serverKey === 'class') {
    titleEl.textContent = `${state.user.selectedClass} Server`;
    subEl.textContent = 'Class Channels & Homework Help';
    chSec.classList.remove('hidden');
    waSec.classList.add('hidden');
    openConversation('homework-help');
  } else if (serverKey === 'clubs') {
    titleEl.textContent = 'Study Clubs';
    subEl.textContent = 'Science, Revision & Prep Groups';
    chSec.classList.add('hidden');
    waSec.classList.remove('hidden');
    openConversation('grp-science');
  } else if (serverKey === 'dms') {
    titleEl.textContent = 'Direct Messages';
    subEl.textContent = 'Private Chats & Study Squads';
    chSec.classList.add('hidden');
    waSec.classList.remove('hidden');
    openConversation('dm-aisha');
  }
}

function filterSidebarItems() {
  const q = (document.getElementById('sidebarFilterInput').value || '').trim().toLowerCase();
  document.querySelectorAll('.filterable-item').forEach((el) => {
    const hay = (el.dataset.search || el.textContent || '').toLowerCase();
    el.classList.toggle('hidden', Boolean(q && !hay.includes(q)));
  });
}

function updateInfoPanel(conv) {
  const set = (id, fn) => { const el = document.getElementById(id); if (el) fn(el); };
  set('infoTitle', (el) => (el.textContent = conv.title));
  set('infoDesc', (el) => (el.textContent = conv.desc || ''));
  set('infoIcon', (el) => (el.innerHTML = `<i class="fa-solid ${conv.icon || 'fa-hashtag'}"></i>`));
  const name = (state.user && state.user.fullName) || 'You';
  set('infoYouName', (el) => (el.textContent = name));
  set('infoYouAv', (el) => (el.textContent = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'ME'));
}

function openConversation(convId) {
  const conv = state.conversations[convId];
  if (!conv) return;

  state.activeConvId = convId;
  persistState();

  document.querySelectorAll('.conv-item').forEach((item) => {
    item.classList.remove('bg-white/15', 'text-white');
    item.classList.add('text-slate-300');
  });
  const current = document.querySelector(`.conv-item[data-conv="${convId}"]`);
  if (current) {
    current.classList.add('bg-white/15', 'text-white');
    current.classList.remove('text-slate-300');
  }

  document.getElementById('chatHeaderTitle').textContent = conv.title;
  document.getElementById('chatHeaderBadge').textContent = conv.badge || state.user.selectedClass;
  document.getElementById('chatHeaderDesc').textContent = conv.desc;
  updateInfoPanel(conv);
  document.getElementById('chatHeaderIcon').innerHTML = `<i class="fa-solid ${conv.icon || 'fa-hashtag'} text-sm text-space-400"></i>`;
  document.getElementById('privacyNoticeText').innerHTML = `<i class="fa-solid fa-shield-cat text-space-600 shrink-0"></i><span class="truncate">${escapeHTML(conv.privacy)}</span>`;
  document.getElementById('messageInput').placeholder = convId === 'ai-tutor' || conv.isAiChannel
    ? 'Ask AI Study Tutor a question...'
    : `Message ${conv.title}... (type @ai to ask the AI)`;

  const aiBar = document.getElementById('aiQuickPromptsBar');
  aiBar.classList.toggle('hidden', !(convId === 'ai-tutor' || conv.isAiChannel));

  if (window.innerWidth < 768) {
    document.getElementById('middleSidebar').classList.add('hidden');
    document.getElementById('mainChatArea').classList.remove('hidden');
    document.getElementById('mainChatArea').classList.add('flex');
  }

  renderMessages();
}

function showMobileSidebar() {
  document.getElementById('middleSidebar').classList.remove('hidden');
  document.getElementById('mainChatArea').classList.add('hidden');
  document.getElementById('mainChatArea').classList.remove('flex');
}

function insertStudyTag() {
  const input = document.getElementById('messageInput');
  const prefix = '[Study Note] ';
  if (!input.value.startsWith(prefix)) {
    input.value = prefix + input.value;
  }
  input.focus();
}

function useAiPrompt(promptText) {
  const input = document.getElementById('messageInput');
  input.value = promptText;
  input.focus();
  sendMessage(new Event('submit'));
}

// Messages Rendering, Reactions & Deletion
function msgAvatar(msg) {
  const colors = ['#5865f2', '#3ba55d', '#eb459e', '#faa61a', '#ed4245', '#1abc9c', '#9b59b6'];
  let h = 0;
  for (const c of String(msg.sender || '?')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const bg = msg.isBot ? '#5865f2' : colors[h % colors.length];
  const label = msg.isBot ? '<i class="fa-solid fa-robot"></i>' : escapeHTML(String(msg.sender || '?').trim().charAt(0).toUpperCase());
  return `<div class="msg-avatar" style="background:${bg}">${label}</div>`;
}

function renderMessages() {
  const container = document.getElementById('messagesContainer');
  const conv = state.conversations[state.activeConvId];
  if (!conv) return;

  container.innerHTML = '<div class="day-divider"><span>Today</span></div>';
  if (!conv.messages.length) {
    container.insertAdjacentHTML('beforeend', `<div class="empty-state"><div class="info-hero"><i class="fa-solid ${conv.icon || 'fa-hashtag'}"></i></div><p class="font-extrabold text-white mt-3">Welcome to ${escapeHTML(conv.title)}</p><p class="text-xs text-slate-300 mt-1">No messages yet &mdash; say hello and start the conversation.</p></div>`);
  }

  conv.messages.forEach((msg) => {
    const row = document.createElement('div');
    row.className = `msg-row flex items-end gap-2.5 ${msg.isSelf ? 'flex-row-reverse' : ''}`;

    const reactionsObj = msg.reactions || {};
    const reactionChips = Object.entries(reactionsObj)
      .filter(([, count]) => count > 0)
      .map(
        ([emoji, count]) =>
          `<button type="button" onclick="toggleReaction('${escapeAttr(msg.id)}', '${escapeAttr(emoji)}')" class="px-2 py-0.5 rounded-full bg-white/90 hover:bg-white border border-slate-200 text-[11px] font-bold text-space-950 shadow-2xs transition">${emoji} ${count}</button>`
      )
      .join('');

    const bubbleClass = msg.isBot ? 'bubble-bot' : msg.isSelf ? 'bubble-self' : 'bubble-other';

    const authorButton = msg.isSelf
      ? `<button type="button" onclick="openProfileModal()" class="text-sm font-semibold text-space-950 hover:underline cursor-pointer">${escapeHTML(msg.sender)} (${escapeHTML(state.user.selectedClass)})</button>`
      : `<span class="text-sm font-semibold text-space-950">${escapeHTML(msg.sender)}</span>`;

    row.innerHTML = `
      ${msgAvatar(msg)}
      <div class="min-w-0 max-w-[82%] sm:max-w-xl flex flex-col ${msg.isSelf ? 'items-end' : 'items-start'}">
        <div class="flex items-center ${msg.isSelf ? 'justify-end' : 'justify-start'} gap-2 mb-1 flex-wrap">
          ${authorButton}
          ${msg.role ? `<span class="px-1.5 py-0.5 rounded-md bg-slate-200/80 text-space-800 text-[10px] font-bold">${escapeHTML(msg.role)}</span>` : ''}
          <span class="text-[10px] text-slate-500">${escapeHTML(msg.time)}</span>
        </div>

        <div class="relative group">
          <div class="${bubbleClass}">
            <div class="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line break-words">${escapeHTML(msg.text)}</div>
          </div>

          <div class="msg-actions flex items-center gap-1 mt-1 ${msg.isSelf ? 'justify-end' : 'justify-start'}">
            <button type="button" onclick="toggleReaction('${escapeAttr(msg.id)}', '👍')" title="React 👍" class="px-2 py-0.5 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-[11px] transition">👍</button>
            <button type="button" onclick="toggleReaction('${escapeAttr(msg.id)}', '💡')" title="React 💡" class="px-2 py-0.5 rounded-full bg-white/85 hover:bg-white border border-slate-200 text-[11px] transition">💡</button>
            <button type="button" onclick="requestDeleteMessage('${escapeAttr(msg.id)}')" title="Delete message" aria-label="Delete message" class="px-2 py-0.5 rounded-full bg-white/85 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-rose-600 text-[11px] transition">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </div>

        ${reactionChips ? `<div class="flex items-center gap-1.5 mt-1.5 flex-wrap ${msg.isSelf ? 'justify-end' : 'justify-start'}">${reactionChips}</div>` : ''}
      </div>
    `;

    container.appendChild(row);
  });

  container.scrollTop = container.scrollHeight;
}

function toggleReaction(msgId, emoji) {
  const conv = state.conversations[state.activeConvId];
  if (!conv) return;
  const target = conv.messages.find((m) => m.id === msgId);
  if (!target) return;

  target.reactions = target.reactions || {};
  target.reactions[emoji] = (target.reactions[emoji] || 0) + 1;
  persistState();
  renderMessages();
}

function requestDeleteMessage(msgId) {
  state.pendingDeleteMsgId = msgId;
  document.getElementById('deleteConfirmModal').classList.remove('hidden');
}

function closeDeleteConfirmModal() {
  state.pendingDeleteMsgId = null;
  document.getElementById('deleteConfirmModal').classList.add('hidden');
}

function confirmDeleteMessage() {
  const msgId = state.pendingDeleteMsgId;
  const conv = state.conversations[state.activeConvId];
  if (msgId && conv) {
    conv.messages = conv.messages.filter((m) => m.id !== msgId);
    persistState();
    renderMessages();
    showToast('Message Deleted', 'The message was removed.', 'info');
  }
  closeDeleteConfirmModal();
}

async function sendMessage(event) {
  event.preventDefault();
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (!text) return;

  const convId = state.activeConvId;
  const conv = state.conversations[convId];
  if (!conv) return;

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const lower = text.toLowerCase();

  if (flaggedWords.some((word) => lower.includes(word))) {
    input.value = '';
    conv.messages.push({
      id: `mod-${Date.now()}`,
      sender: 'ChatGuard Bot',
      role: 'Moderation',
      time: now,
      text: `Message blocked to keep ${conv.title} respectful and focused.`,
      isSelf: false,
      isBot: true,
      reactions: {},
    });
    persistState();
    renderMessages();
    showToast('ChatGuard Notice', 'Message blocked by channel safety filter.', 'warn');
    return;
  }

  input.value = '';
  conv.messages.push({
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender: state.user.fullName || 'Student',
    role: 'Student',
    time: now,
    text,
    isSelf: true,
    reactions: {},
  });
  const sentMsg = conv.messages[conv.messages.length - 1];
  persistState();
  renderMessages();
  if (typeof cloudSendMessage === 'function') cloudSendMessage(convId, sentMsg);

  if (convId === 'ai-tutor' || conv.isAiChannel) {
    await generateAiTutorReply(text, convId);
  } else if (/(^|\s)(@ai|@tutor)\b|^\s*\/ask\b/i.test(text)) {
    await generateChannelAiReply(convId, text);
  }
}

function insertAiMention() {
  const input = document.getElementById('messageInput');
  if (!/(^|\s)@ai\b/i.test(input.value)) input.value = '@ai ' + input.value;
  input.focus();
}

// AI inside normal channels and groups: type "@ai <question>" and the AI answers for everyone.
let lastChannelAiAt = 0;
async function generateChannelAiReply(convId, rawText) {
  const conv = state.conversations[convId];
  if (!conv) return;
  const question = rawText.replace(/(^|\s)(@ai|@tutor)\b/gi, ' ').replace(/^\s*\/ask\b/i, '').trim();
  if (!question) {
    showToast('Ask something', 'Type your question after @ai, for example: @ai explain photosynthesis.', 'info');
    return;
  }
  if (typeof sb === 'undefined' || !currentUserId) {
    showToast('Sign in required', 'Sign in to ask the AI in chat.', 'warn');
    return;
  }
  if (Date.now() - lastChannelAiAt < 5000) {
    showToast('Slow down', 'Wait a few seconds between AI questions.', 'warn');
    return;
  }
  lastChannelAiAt = Date.now();

  const typingId = `typing-${Date.now()}`;
  conv.messages.push({ id: typingId, sender: 'AI Study Tutor', role: 'AI Bot', time: 'Thinking...', text: 'Thinking about your question...', isSelf: false, isBot: true, reactions: {} });
  renderMessages();

  const asker = state.user.fullName || 'A student';
  const history = conv.messages
    .filter((m) => m.id !== typingId && m.text && !String(m.id).startsWith('ai-welcome'))
    .slice(0, -1)
    .slice(-8)
    .map((m) => (m.role === 'AI Bot' ? { role: 'assistant', content: m.text } : { role: 'user', content: `${m.sender}: ${m.text}` }));

  let reply = '';
  let failed = false;
  try {
    const { data, error } = await sb.functions.invoke('ai-tutor', {
      body: { question: `${asker} asks: ${question}`, classLevel: state.user.selectedClass || 'SSS1', history },
    });
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);
    reply = (data && data.reply) || '';
  } catch (err) {
    console.warn('Channel AI unavailable:', err);
  }
  if (!reply) {
    failed = true;
    reply = "Sorry, I couldn't reach the AI right now. Please try again in a moment.";
  }

  conv.messages = conv.messages.filter((m) => m.id !== typingId);
  const aiMsg = {
    id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender: 'AI Study Tutor',
    role: 'AI Bot',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: reply,
    isSelf: false,
    isBot: true,
    reactions: {},
  };
  conv.messages.push(aiMsg);
  persistState();
  renderMessages();
  if (!failed && typeof cloudSendMessage === 'function') cloudSendMessage(convId, aiMsg);
}

// AI Study Tutor (real AI via the Supabase Edge Function 'ai-tutor', with offline study-tips fallback)
async function generateAiTutorReply(userQuestion, convId) {
  const conv = state.conversations[convId];
  if (!conv) return;

  const typingId = `typing-${Date.now()}`;
  conv.messages.push({
    id: typingId,
    sender: 'AI Study Tutor',
    role: 'AI Bot',
    time: 'Thinking...',
    text: 'Reviewing your study question and preparing a clear explanation...',
    isSelf: false,
    isBot: true,
    reactions: {},
  });
  renderMessages();

  let replyText = '';
  let usedFallback = false;

  try {
    if (typeof sb === 'undefined' || !currentUserId) throw new Error('Sign in to use the live AI tutor.');
    const history = conv.messages
      .filter((m) => m.id !== typingId && m.text && !String(m.id).startsWith('ai-welcome'))
      .slice(0, -1)
      .slice(-10)
      .map((m) => ({ role: m.isSelf ? 'user' : 'assistant', content: m.text }));
    const { data, error } = await sb.functions.invoke('ai-tutor', {
      body: { question: userQuestion, classLevel: state.user.selectedClass || 'SSS1', history },
    });
    if (error) throw error;
    if (data && data.error) throw new Error(data.error);
    replyText = (data && data.reply) || '';
  } catch (err) {
    console.warn('Live AI tutor unavailable, using offline fallback:', err);
    showToast('AI tutor offline', 'Showing built-in study tips instead. The live AI is not connected yet.', 'warn');
    usedFallback = true;
  }

  if (!replyText) {
    replyText = buildLocalTutorFallback(userQuestion, state.user.selectedClass || 'SSS1') + (usedFallback ? '\n\n(Offline study mode: the live AI tutor is not connected right now.)' : '');
  }

  conv.messages = conv.messages.filter((m) => m.id !== typingId);
  conv.messages.push({
    id: `ai-${Date.now()}`,
    sender: 'AI Study Tutor',
    role: 'AI Bot',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: replyText,
    isSelf: false,
    isBot: true,
    reactions: { '💡': 1 },
  });
  persistState();
  renderMessages();
}

function buildLocalTutorFallback(question, classLevel) {
  const q = question.toLowerCase();
  if (q.includes('quadratic')) {
    return `Quadratic Summary (${classLevel}):\n1. Standard form: ax² + bx + c = 0.\n2. Factoring or formula x = [-b ± √(b² - 4ac)] / 2a finds the roots.\n3. Practice: Solve x² - 5x + 6 = 0 (hint: two numbers multiplying to +6 and adding to -5).`;
  }
  if (q.includes('newton')) {
    return `Newton's Laws (${classLevel}):\n1. Inertia: Objects keep their velocity unless a net force acts.\n2. Acceleration: F = ma (larger mass needs more force for same acceleration).\n3. Action-Reaction: Forces come in equal and opposite pairs on different bodies.`;
  }
  if (q.includes('timetable') || q.includes('study plan') || q.includes('exam')) {
    return `Study Plan (${classLevel}):\n• Block 1 (40m): Core concept notes + 10m active recall.\n• Block 2 (40m): Past/practice questions without peeking.\n• Block 3 (20m): Review mistakes & save a summary in Notes Hub.`;
  }
  return `Study Breakdown (${classLevel}) for "${question}":\n• Break the topic into definitions, formulas/rules, and worked examples.\n• Write a short summary in Notes Hub and test yourself with 2 practice questions.\n• Ask a follow-up if you want step-by-step practice!`;
}

// Notes Hub & Note Editor
function openNotesHubModal() {
  renderNotesHubList();
  document.getElementById('notesHubModal').classList.remove('hidden');
}

function closeNotesHubModal() {
  document.getElementById('notesHubModal').classList.add('hidden');
}

function renderNotesHubList() {
  const listEl = document.getElementById('notesHubList');
  if (!listEl) return;

  const query = (document.getElementById('notesHubSearchInput')?.value || '').trim().toLowerCase();
  const subject = document.getElementById('notesHubSubjectFilter')?.value || 'all';

  const filtered = (state.notesHub || []).filter((note) => {
    const matchesSub = subject === 'all' || (note.subject || '') === subject;
    if (!matchesSub) return false;
    if (!query) return true;
    return (
      (note.title || '').toLowerCase().includes(query) ||
      (note.subject || '').toLowerCase().includes(query) ||
      (note.body || '').toLowerCase().includes(query)
    );
  });

  if (!filtered.length) {
    listEl.innerHTML = `
      <div class="md:col-span-2 p-6 rounded-2xl bg-white/75 border border-slate-200 text-center text-xs text-slate-600">
        No matching study notes found. Click <strong>New Note</strong> or <strong>Import</strong> to add one.
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered
    .map(
      (note) => `
      <div class="p-4 rounded-2xl bg-white/85 border border-slate-200/90 flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <span class="px-2 py-0.5 rounded-full bg-space-900/10 text-space-950 text-[10px] font-bold">${escapeHTML(note.subject || 'Study')}</span>
          </div>
          <h4 class="text-sm font-extrabold text-space-950">${escapeHTML(note.title)}</h4>
          <p class="text-xs text-slate-600 mt-1 line-clamp-3 whitespace-pre-line leading-relaxed">${escapeHTML(note.body)}</p>
        </div>
        <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button type="button" onclick="openNoteEditor('${escapeAttr(note.id)}')" class="text-xs font-bold text-space-800 hover:underline">Edit</button>
          <div class="flex items-center gap-2">
            <button type="button" onclick="sendNoteToActiveChat('${escapeAttr(note.id)}')" class="px-3 py-1 rounded-full bg-space-950 hover:bg-space-800 text-white text-[11px] font-bold transition">Share to Chat</button>
            <button type="button" onclick="deleteNoteFromHub('${escapeAttr(note.id)}')" aria-label="Delete note" class="px-2 py-1 rounded-full text-rose-600 hover:bg-rose-50 text-xs transition"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        </div>
      </div>
    `
    )
    .join('');
}

function createNoteFromHub() {
  state.editingNoteId = null;
  document.getElementById('noteEditorTitle').value = '';
  document.getElementById('noteEditorSubject').value = 'Mathematics';
  document.getElementById('noteEditorBody').value = '';
  document.getElementById('noteEditorModal').classList.remove('hidden');
}

function openNoteEditor(noteId) {
  const note = (state.notesHub || []).find((n) => n.id === noteId);
  if (!note) return;
  state.editingNoteId = note.id;
  document.getElementById('noteEditorTitle').value = note.title || '';
  document.getElementById('noteEditorSubject').value = note.subject || 'Mathematics';
  document.getElementById('noteEditorBody').value = note.body || '';
  document.getElementById('noteEditorModal').classList.remove('hidden');
}

function closeNoteEditorModal() {
  document.getElementById('noteEditorModal').classList.add('hidden');
}

function saveNoteFromEditor() {
  const title = document.getElementById('noteEditorTitle').value.trim() || 'Untitled Study Note';
  const subject = document.getElementById('noteEditorSubject').value || 'Mathematics';
  const body = document.getElementById('noteEditorBody').value.trim();

  if (!body) {
    showToast('Empty Note', 'Write some note content before saving.', 'warn');
    return;
  }

  if (state.editingNoteId) {
    const idx = state.notesHub.findIndex((n) => n.id === state.editingNoteId);
    if (idx !== -1) {
      state.notesHub[idx] = { ...state.notesHub[idx], title, subject, body };
    }
  } else {
    state.notesHub.unshift({
      id: `note-${Date.now()}`,
      title,
      subject,
      body,
    });
  }

  persistState();
  renderNotesHubList();
  closeNoteEditorModal();
  showToast('Note Saved', `"${title}" is saved in Notes Hub.`, 'success');
}

function deleteNoteFromHub(noteId) {
  state.notesHub = (state.notesHub || []).filter((n) => n.id !== noteId);
  persistState();
  renderNotesHubList();
  showToast('Note Removed', 'Study note removed from Notes Hub.', 'info');
}

function sendNoteToActiveChat(noteId) {
  const note = (state.notesHub || []).find((n) => n.id === noteId);
  if (!note) return;
  const conv = state.conversations[state.activeConvId];
  if (!conv) return;

  conv.messages.push({
    id: `msg-${Date.now()}`,
    sender: state.user.fullName || 'Student',
    role: 'Student',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: `📘 [${note.subject}] ${note.title}\n${note.body}`,
    isSelf: true,
    reactions: { '📚': 1 },
  });

  persistState();
  closeNotesHubModal();
  renderMessages();
  showToast('Shared to Chat', `"${note.title}" posted to ${conv.title}.`, 'success');
}

function shareCurrentEditorNoteToChat() {
  const title = document.getElementById('noteEditorTitle').value.trim() || 'Study Note';
  const subject = document.getElementById('noteEditorSubject').value || 'Study';
  const body = document.getElementById('noteEditorBody').value.trim();
  if (!body) {
    showToast('Empty Note', 'Add note text first before sharing.', 'warn');
    return;
  }
  saveNoteFromEditor();
  const latest = state.notesHub.find((n) => n.title === title && n.subject === subject);
  if (latest) sendNoteToActiveChat(latest.id);
}

// File Import & Workspace Export
function triggerFileImport() {
  document.getElementById('fileImportInput').click();
}

function handleFileImport(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const content = String(reader.result || '').trim();
    if (!content) {
      showToast('Empty File', 'The selected file has no readable text.', 'warn');
      return;
    }

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const data = JSON.parse(content);
        if (Array.isArray(data.notesHub)) {
          state.notesHub = [...data.notesHub, ...state.notesHub];
        }
        if (data.user && typeof data.user === 'object') {
          state.user = { ...state.user, ...data.user };
        }
        persistState();
        syncUserIdentityUI();
        renderNotesHubList();
        showToast('Backup Imported', `Imported data from ${file.name}.`, 'success');
        return;
      } catch {
        // Fall through to treating as plain text note
      }
    }

    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    state.notesHub.unshift({
      id: `imp-${Date.now()}`,
      title: cleanTitle,
      subject: 'Imported',
      body: content,
    });
    persistState();
    renderNotesHubList();
    showToast('File Imported', `Added "${cleanTitle}" to Notes Hub.`, 'success');
  };
  reader.readAsText(file);
  event.target.value = '';
}

function exportWorkspaceJson() {
  const blob = new Blob([JSON.stringify({ user: state.user, notesHub: state.notesHub }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chatroom-${(state.user.regNo || 'student').toLowerCase().replace(/[^a-z0-9]/g, '-')}-backup.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup Downloaded', 'Your profile and notes backup JSON has been downloaded.', 'success');
}

// Live Voice Room Controls
function toggleVoiceRoom(roomName) {
  state.voiceRoom = roomName;
  persistState();
  document.getElementById('activeVoiceRoomName').textContent = `${roomName} (${state.user.selectedClass})`;
  document.getElementById('activeVoiceBanner').classList.remove('hidden');
  showToast('Voice Connected', `Joined ${roomName}.`, 'success');
}

function leaveVoiceRoom() {
  state.voiceRoom = null;
  persistState();
  document.getElementById('activeVoiceBanner').classList.add('hidden');
  showToast('Left Voice', 'Disconnected from voice room.', 'info');
}

function toggleMute() {
  state.isMuted = !state.isMuted;
  const btn = document.getElementById('muteBtn');
  if (state.isMuted) {
    btn.classList.add('bg-rose-500', 'text-white');
    btn.innerHTML = '<i class="fa-solid fa-microphone-slash"></i>';
  } else {
    btn.classList.remove('bg-rose-500', 'text-white');
    btn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
  }
}

function handleBackdropClose(event, modalId, closeFn) {
  if (event.target && event.target.id === modalId) {
    closeFn();
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

function escapeAttr(str) {
  return String(str ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  setAuthMode('login');
  renderSavedAccountBar();
  syncUserIdentityUI();

  if (state.user.signedIn) {
    goToStep('chatroom');
    switchServer(state.activeServer || 'school');
    openConversation(state.activeConvId || 'general-hub');
  } else {
    goToStep('login');
  }
});
  
