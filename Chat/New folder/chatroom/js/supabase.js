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
  return {
    id: r.id, cloud: true,
    sender: r.sender, role: r.role || 'Student',
    time: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    text: r.text, isSelf: r.user_id === currentUserId, reactions: {},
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
}

const _openConversation = openConversation;
openConversation = function (id) {
  _openConversation(id);
  cloudLoadMessages(id);
};

/* ---------- Restore session on page load ---------- */
document.addEventListener('DOMContentLoaded', async () => {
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
});
