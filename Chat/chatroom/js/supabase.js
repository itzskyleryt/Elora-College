// Supabase auth, profile sync and realtime chat. Loaded after app.js.
const sb = window.supabase.createClient(
  window.APP_CONFIG.SUPABASE_URL,
  window.APP_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

let currentUserId = null;
let realtimeChannel = null;
let profileTimer = null;

const isSyncedConv = (id) => id !== 'ai-tutor' && !String(id).startsWith('dm-');

/* ---------- Auth ---------- */
async function handleAuthSubmit(event) {
  event.preventDefault();
  const email = document.getElementById('emailInput').value.trim();
  const password = document.getElementById('passwordInput').value;
  const notice = document.getElementById('authNotice');

  if (!email.includes('@')) {
    showToast('Email Required', 'Please use your email address to continue.', 'warn');
    return;
  }

  if (authMode === 'forgot') {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href });
    if (error) return showToast('Could not send', error.message, 'warn');
    notice.textContent = `If ${email} has an account, a reset link is on its way.`;
    notice.classList.remove('hidden');
    return;
  }

  if (password.length < 6) {
    showToast('Short Password', 'Use at least 6 characters.', 'warn');
    return;
  }

  if (authMode === 'register') {
    const fullName = document.getElementById('fullNameInput').value.trim();
    if (fullName.length < 2) return showToast('Full Name Required', 'Please enter your full name.', 'warn');
    const regNo = (document.getElementById('regNoInput').value.trim() || 'EC/24/25/012').toUpperCase();
    const username = document.getElementById('usernameInput').value.trim()
      || fullName.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 20) || 'student';

    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { data: { full_name: fullName, username, reg_no: regNo } },
    });
    if (error) return showToast('Sign-up failed', error.message, 'warn');
    if (!data.session) {
      notice.textContent = `Check ${email} for a confirmation link, then sign in.`;
      notice.classList.remove('hidden');
      return;
    }
    await afterSignIn(data.session, { fullName, username, regNo, email });
    showToast('Account Created', `Welcome, ${fullName}! Select your class to continue.`, 'success');
    return;
  }

  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return showToast('Sign-in failed', error.message, 'warn');
  await afterSignIn(data.session, { email });
  showToast('Signed In', `Welcome back, ${state.user.fullName}!`, 'success');
}

async function afterSignIn(session, fallback = {}) {
  currentUserId = session.user.id;
  const { data: p } = await sb.from('profiles').select('*').eq('id', currentUserId).maybeSingle();
  state.user = {
    ...state.user,
    fullName: p?.full_name || fallback.fullName || state.user.fullName,
    username: p?.username || fallback.username || state.user.username,
    regNo: p?.reg_no || fallback.regNo || state.user.regNo,
    email: session.user.email,
    selectedClass: p?.selected_class || state.user.selectedClass,
    presence: p?.presence || state.user.presence,
    customStatus: p?.custom_status || state.user.customStatus,
    bio: p?.bio || state.user.bio,
    bannerTheme: p?.banner_theme || state.user.bannerTheme,
    signedIn: true,
  };
  state.savedAccount = { ...state.user, signedIn: undefined };
  persistState();
  renderSavedAccountBar();
  startRealtime();
  openClassSelection();
}

const _signOut = signOut;
signOut = async function () {
  await sb.auth.signOut();
  if (realtimeChannel) { sb.removeChannel(realtimeChannel); realtimeChannel = null; }
  window.dispatchEvent(new Event('app:signed-out'));
  currentUserId = null;
  _signOut();
};

// Quick-resume only if the Supabase session is still valid
quickResumeSavedAccount = async function () {
  const { data } = await sb.auth.getSession();
  if (data.session) return afterSignIn(data.session);
  showToast('Session expired', 'Please sign in again.', 'warn');
};

/* ---------- Profile sync (debounced on every persistState) ---------- */
const _persistState = persistState;
persistState = function () {
  _persistState();
  if (!currentUserId || !state.user.signedIn) return;
  clearTimeout(profileTimer);
  profileTimer = setTimeout(async () => {
    const u = state.user;
    const { error } = await sb.from('profiles').upsert({
      id: currentUserId,
      full_name: u.fullName, username: u.username, reg_no: u.regNo,
      selected_class: u.selectedClass, presence: u.presence,
      custom_status: u.customStatus, bio: u.bio, banner_theme: u.bannerTheme,
      updated_at: new Date().toISOString(),
    });
    if (error) console.warn('Profile sync failed:', error.message);
  }, 1000);
};

/* ---------- Realtime chat ---------- */
function rowToMessage(r) {
  const isBot = r.role === 'AI Bot';
  return {
    id: r.id, cloud: true,
    sender: r.sender, role: r.role || 'Student',
    time: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: r.text, isSelf: !isBot && r.user_id === currentUserId, isBot, reactions: {},
  };
}

async function cloudSendMessage(convId, msg) {
  if (!currentUserId || !isSyncedConv(convId) || !msg) return;
  const { error } = await sb.from('messages').insert({
    id: msg.id, conv_id: convId, user_id: currentUserId,
    sender: msg.sender, role: msg.role, text: msg.text,
  });
  if (error) showToast('Not delivered', error.message, 'warn');
  else msg.cloud = true;
}

async function cloudLoadMessages(convId) {
  const conv = state.conversations[convId];
  if (!currentUserId || !conv || !isSyncedConv(convId)) return;
  const { data, error } = await sb.from('messages').select('*')
    .eq('conv_id', convId).order('created_at', { ascending: false }).limit(100);
  if (error) return console.warn('Load messages failed:', error.message);
  const local = conv.messages.filter((m) => !m.cloud);
  conv.messages = [...local, ...data.reverse().map(rowToMessage)];
  if (state.activeConvId === convId) renderMessages();
}

function startRealtime() {
  if (realtimeChannel) return;
  realtimeChannel = sb.channel('public:messages')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
      const r = payload.new;
      const conv = state.conversations[r.conv_id];
      if (!conv || conv.messages.some((m) => m.id === r.id)) return;
      conv.messages.push(rowToMessage(r));
      if (state.activeConvId === r.conv_id) renderMessages();
    })
    .subscribe();
  window.dispatchEvent(new Event('app:signed-in'));
}

const _openConversation = openConversation;
openConversation = function (id) {
  _openConversation(id);
  cloudLoadMessages(id);
};

/* ---------- Restore session on page load ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const { data } = await sb.auth.getSession();
    if (data.session) {
      currentUserId = data.session.user.id;
      startRealtime();
      if (state.user.signedIn) cloudLoadMessages(state.activeConvId);
    } else if (state.user.signedIn) {
      state.user.signedIn = false;
      _persistState();
      goToStep('login');
    }
  } catch (e) {
    console.warn('Session check failed:', e);
  } finally {
    window.dispatchEvent(new Event('app:ready'));
  }
});

// Show the loading screen if sign-in / sign-up takes more than a moment
const _handleAuthSubmit = handleAuthSubmit;
handleAuthSubmit = async function (event) {
  const t = setTimeout(() => window.splash && window.splash.show('Signing you in...'), 350);
  try { await _handleAuthSubmit(event); }
  finally { clearTimeout(t); if (window.splash) window.splash.hide(); }
};


/* ---------- Profile dashboard: real account details ---------- */
const _acctFmt = (iso, withTime) => iso
  ? new Date(iso).toLocaleString(undefined, withTime
      ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: 'numeric', month: 'short', year: 'numeric' })
  : '\u2014';
const _setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

async function renderAccountDetails() {
  const u = state.user || {};
  _setText('acctEmail', u.email || '\u2014');
  _setText('acctUsername', u.username ? '@' + u.username : '\u2014');
  _setText('acctReg', u.regNo || '\u2014');
  _setText('acctClass', u.selectedClass || '\u2014');
  ['acctSince', 'acctLast', 'acctGroups', 'acctMsgs'].forEach((id) => _setText(id, '\u2026'));
  _setText('acctId', currentUserId || 'Not signed in');
  const verified = document.getElementById('acctVerified');
  if (verified) verified.classList.add('hidden');
  if (!currentUserId) { ['acctSince', 'acctLast', 'acctGroups', 'acctMsgs'].forEach((id) => _setText(id, '\u2014')); return; }

  const { data } = await sb.auth.getUser();
  const au = data && data.user;
  if (au) {
    _setText('acctEmail', au.email || '\u2014');
    _setText('acctId', au.id);
    _setText('acctSince', _acctFmt(au.created_at, false));
    _setText('acctLast', _acctFmt(au.last_sign_in_at, true));
    if (verified && au.email_confirmed_at) verified.classList.remove('hidden');
  }
  const [g, m] = await Promise.all([
    sb.from('group_members').select('*', { count: 'exact', head: true }).eq('user_id', currentUserId),
    sb.from('messages').select('*', { count: 'exact', head: true }).eq('user_id', currentUserId).neq('role', 'AI Bot'),
  ]);
  _setText('acctGroups', g.error ? '\u2014' : String(g.count ?? 0));
  _setText('acctMsgs', m.error ? '\u2014' : String(m.count ?? 0));
}

function copyAcct(id) {
  const el = document.getElementById(id);
  const text = el ? el.textContent.trim() : '';
  if (!text || text === '\u2014') return;
  navigator.clipboard.writeText(text.replace(/^@/, ''))
    .then(() => showToast('Copied', 'Copied to your clipboard.', 'success'))
    .catch(() => showToast('Copy failed', 'Select the text and copy it manually.', 'warn'));
}

async function changePassword() {
  const input = document.getElementById('newPasswordInput');
  const pw = input.value;
  if (!currentUserId) return showToast('Sign in required', 'Sign in to change your password.', 'warn');
  if (pw.length < 6) return showToast('Too short', 'Use at least 6 characters.', 'warn');
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) return showToast('Could not update password', error.message, 'warn');
  input.value = '';
  showToast('Password updated', 'Use your new password next time you sign in.', 'success');
}

const _openProfileModal = openProfileModal;
openProfileModal = function () { _openProfileModal(); renderAccountDetails(); };
