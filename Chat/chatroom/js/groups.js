// Create / browse / join / leave groups (stored in Supabase). Loaded after supabase.js.
const GROUP_ICONS = ['fa-users', 'fa-flask', 'fa-book', 'fa-calculator', 'fa-code', 'fa-music', 'fa-gamepad', 'fa-futbol', 'fa-palette', 'fa-rocket'];
let selectedGroupIcon = GROUP_ICONS[0];

const gConvId = (id) => 'g_' + id;
const isGroupConv = (id) => String(id).startsWith('g_');

function addGroupConv(g) {
  state.conversations[gConvId(g.id)] = {
    ...(state.conversations[gConvId(g.id)] || { messages: [] }),
    title: g.name,
    badge: 'Group',
    desc: g.description || 'Study group',
    icon: g.icon || 'fa-users',
    privacy: 'Group • Members only',
    isGroup: true,
    groupId: g.id,
    createdBy: g.created_by,
  };
}

function renderMyGroups() {
  const list = document.getElementById('myGroupsList');
  if (!list) return;
  const ids = Object.keys(state.conversations).filter(isGroupConv);
  if (!ids.length) {
    list.innerHTML = '<p class="px-3 py-3 text-[11px] text-slate-400 leading-relaxed">No groups yet. Tap <b>New</b> to create one, or <b>Browse</b> to join a friend\'s group.</p>';
    return;
  }
  list.innerHTML = ids.map((cid) => {
    const c = state.conversations[cid];
    const last = c.messages[c.messages.length - 1];
    return `<button type="button" onclick="openConversation('${cid}')" data-conv="${cid}" data-search="${escapeAttr((c.title + ' ' + (c.desc || '')).toLowerCase())}" class="conv-item filterable-item w-full flex items-center gap-2.5 p-2.5 rounded-2xl text-left text-slate-300 transition">
      <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-space-500 to-space-400 text-white flex items-center justify-center text-xs shrink-0"><i class="fa-solid ${escapeAttr(c.icon || 'fa-users')}"></i></div>
      <div class="min-w-0 flex-1"><p class="text-xs font-bold text-white truncate">${escapeHTML(c.title)}</p>
      <p class="text-[10px] text-slate-300 truncate">${last ? escapeHTML(last.sender + ': ' + last.text) : escapeHTML(c.desc || 'Group')}</p></div></button>`;
  }).join('');
  const active = document.querySelector(`.conv-item[data-conv="${state.activeConvId}"]`);
  if (active) { active.classList.add('bg-white/15', 'text-white'); active.classList.remove('text-slate-300'); }
}

async function loadMyGroups() {
  if (!currentUserId) return;
  const { data, error } = await sb.from('group_members').select('group_id, groups(*)').eq('user_id', currentUserId);
  if (error) { console.warn('Groups not loaded (did you run schema_v2.sql?):', error.message); renderMyGroups(); return; }
  const keep = new Set();
  data.forEach((r) => { if (r.groups) { addGroupConv(r.groups); keep.add(gConvId(r.groups.id)); } });
  Object.keys(state.conversations).filter(isGroupConv).forEach((k) => { if (!keep.has(k)) delete state.conversations[k]; });
  renderMyGroups();
}

/* ---------- Modals (built once) ---------- */
function buildGroupModals() {
  if (document.getElementById('createGroupModal')) return;
  document.body.insertAdjacentHTML('beforeend', `
  <div id="createGroupModal" class="fixed inset-0 z-50 hidden flex items-center justify-center p-4" onclick="if(event.target===this)closeGroupModal('createGroupModal')">
    <div class="glass-light w-full max-w-md rounded-3xl p-6">
      <div class="flex items-center justify-between mb-4"><h3 class="text-lg font-extrabold text-white">Create a group</h3>
        <button type="button" onclick="closeGroupModal('createGroupModal')" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Close"><i class="fa-solid fa-xmark text-xs"></i></button></div>
      <p class="text-xs text-slate-300 mb-4">Make a space for your study squad. Others can find it with Browse and join.</p>
      <label class="auth-label" for="groupNameInput">Group name</label>
      <input id="groupNameInput" maxlength="40" placeholder="e.g. Physics Revision Squad" class="w-full px-4 py-3 text-sm mb-3" />
      <label class="auth-label" for="groupDescInput">Description (optional)</label>
      <input id="groupDescInput" maxlength="120" placeholder="What is this group about?" class="w-full px-4 py-3 text-sm mb-3" />
      <p class="auth-label">Icon</p>
      <div id="groupIconPicker" class="flex flex-wrap gap-2 mb-5"></div>
      <button type="button" onclick="createGroup()" class="btn-glow w-full py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2"><i class="fa-solid fa-plus"></i><span>Create group</span></button>
    </div>
  </div>
  <div id="browseGroupsModal" class="fixed inset-0 z-50 hidden flex items-center justify-center p-4" onclick="if(event.target===this)closeGroupModal('browseGroupsModal')">
    <div class="glass-light w-full max-w-lg rounded-3xl p-6 max-h-[85vh] flex flex-col">
      <div class="flex items-center justify-between mb-3"><h3 class="text-lg font-extrabold text-white">Browse groups</h3>
        <button type="button" onclick="closeGroupModal('browseGroupsModal')" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white" aria-label="Close"><i class="fa-solid fa-xmark text-xs"></i></button></div>
      <input id="browseGroupsSearch" oninput="renderBrowseList()" placeholder="Search groups..." class="w-full px-4 py-2.5 text-sm mb-3" />
      <div id="browseGroupsList" class="overflow-y-auto space-y-2 pr-1"></div>
    </div>
  </div>`);
  document.getElementById('groupIconPicker').innerHTML = GROUP_ICONS.map((ic, i) =>
    `<button type="button" data-icon="${ic}" onclick="pickGroupIcon('${ic}')" class="seg-btn ${i === 0 ? 'seg-active' : ''}" style="width:42px;height:42px;padding:0"><i class="fa-solid ${ic}"></i></button>`).join('');
}
function pickGroupIcon(ic) {
  selectedGroupIcon = ic;
  document.querySelectorAll('#groupIconPicker button').forEach((b) => b.classList.toggle('seg-active', b.dataset.icon === ic));
}
function closeGroupModal(id) { document.getElementById(id).classList.add('hidden'); }
function openCreateGroupModal() {
  if (!currentUserId) return showToast('Sign in required', 'Please sign in to create a group.', 'warn');
  buildGroupModals();
  document.getElementById('groupNameInput').value = '';
  document.getElementById('groupDescInput').value = '';
  document.getElementById('createGroupModal').classList.remove('hidden');
  setTimeout(() => document.getElementById('groupNameInput').focus(), 50);
}

async function createGroup() {
  const name = document.getElementById('groupNameInput').value.trim();
  const description = document.getElementById('groupDescInput').value.trim();
  if (name.length < 2) return showToast('Name too short', 'Give your group a name (2–40 characters).', 'warn');
  const id = crypto.randomUUID();
  const g = { id, name, description, icon: selectedGroupIcon, created_by: currentUserId };
  const { error } = await sb.from('groups').insert(g);
  if (error) return showToast('Could not create group', error.message.includes('relation') ? 'Run supabase/schema_v2.sql in Supabase first.' : error.message, 'warn');
  const { error: e2 } = await sb.from('group_members').insert({ group_id: id, user_id: currentUserId, role: 'owner' });
  if (e2) return showToast('Could not add you', e2.message, 'warn');
  addGroupConv(g);
  renderMyGroups();
  closeGroupModal('createGroupModal');
  openConversation(gConvId(id));
  showToast('Group created', `“${name}” is ready. Invite friends to Browse and join it.`, 'success');
}

let browseCache = { groups: [], mine: new Set() };
async function openBrowseGroups() {
  if (!currentUserId) return showToast('Sign in required', 'Please sign in to browse groups.', 'warn');
  buildGroupModals();
  document.getElementById('browseGroupsModal').classList.remove('hidden');
  document.getElementById('browseGroupsList').innerHTML = '<p class="text-xs text-slate-300 p-2">Loading…</p>';
  const [{ data: groups, error }, { data: mine }] = await Promise.all([
    sb.from('groups').select('*').order('created_at', { ascending: false }).limit(60),
    sb.from('group_members').select('group_id').eq('user_id', currentUserId),
  ]);
  if (error) { document.getElementById('browseGroupsList').innerHTML = `<p class="text-xs text-rose-300 p-2">${escapeHTML(error.message)}</p>`; return; }
  browseCache = { groups: groups || [], mine: new Set((mine || []).map((m) => m.group_id)) };
  renderBrowseList();
}
function renderBrowseList() {
  const q = (document.getElementById('browseGroupsSearch').value || '').toLowerCase();
  const rows = browseCache.groups.filter((g) => (g.name + ' ' + (g.description || '')).toLowerCase().includes(q));
  document.getElementById('browseGroupsList').innerHTML = rows.length ? rows.map((g) => {
    const joined = browseCache.mine.has(g.id);
    return `<div class="info-person" style="padding:10px 12px;background:rgba(255,255,255,.05);border-radius:16px">
      <span class="info-av" style="background:linear-gradient(135deg,#8b5cf6,#38bdf8);border-radius:12px"><i class="fa-solid ${escapeAttr(g.icon || 'fa-users')}"></i></span>
      <div class="min-w-0"><p class="text-sm font-semibold text-white truncate">${escapeHTML(g.name)}</p><p class="text-[11px] text-slate-400 truncate">${escapeHTML(g.description || 'Study group')}</p></div>
      <button type="button" onclick="${joined ? `closeGroupModal('browseGroupsModal');openConversation('${gConvId(g.id)}')` : `joinGroup('${g.id}')`}" class="${joined ? 'seg-btn' : 'btn-glow text-white'} text-xs font-bold px-4 py-2 rounded-xl shrink-0">${joined ? 'Open' : 'Join'}</button></div>`;
  }).join('') : '<p class="text-xs text-slate-300 p-2">No groups found. Create the first one!</p>';
}

async function joinGroup(id) {
  const g = browseCache.groups.find((x) => x.id === id);
  const { error } = await sb.from('group_members').upsert({ group_id: id, user_id: currentUserId, role: 'member' }, { ignoreDuplicates: true });
  if (error) return showToast('Could not join', error.message, 'warn');
  addGroupConv(g);
  browseCache.mine.add(id);
  renderMyGroups();
  closeGroupModal('browseGroupsModal');
  openConversation(gConvId(id));
  showToast('Joined', `You joined “${g.name}”.`, 'success');
}

async function leaveGroup(id) {
  const { error } = await sb.from('group_members').delete().eq('group_id', id).eq('user_id', currentUserId);
  if (error) return showToast('Could not leave', error.message, 'warn');
  delete state.conversations[gConvId(id)];
  persistState(); renderMyGroups(); openConversation('general-hub');
  showToast('Left group', 'You can rejoin any time from Browse.', 'info');
}
async function deleteGroup(id) {
  if (!confirm('Delete this group for everyone? This cannot be undone.')) return;
  const { error } = await sb.from('groups').delete().eq('id', id).eq('created_by', currentUserId);
  if (error) return showToast('Could not delete', error.message, 'warn');
  await sb.from('messages').delete().eq('conv_id', gConvId(id)).eq('user_id', currentUserId);
  delete state.conversations[gConvId(id)];
  persistState(); renderMyGroups(); openConversation('general-hub');
  showToast('Group deleted', 'The group was removed.', 'info');
}

/* ---------- Group info card (right panel) ---------- */
async function renderGroupInfo(convId) {
  const card = document.getElementById('groupInfoCard');
  if (!card) return;
  const conv = state.conversations[convId];
  if (!conv || !conv.isGroup) { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  card.innerHTML = '<p class="info-h">Group members</p><p class="text-xs text-slate-400">Loading…</p>';
  const { data: mem } = await sb.from('group_members').select('user_id, role').eq('group_id', conv.groupId);
  const ids = (mem || []).map((m) => m.user_id);
  const { data: profs } = ids.length ? await sb.from('profiles').select('id, full_name').in('id', ids) : { data: [] };
  const names = Object.fromEntries((profs || []).map((p) => [p.id, p.full_name || 'Student']));
  if (state.activeConvId !== convId) return;
  const isOwner = conv.createdBy === currentUserId;
  card.innerHTML = `<p class="info-h">Group members · ${ids.length}</p>` +
    (mem || []).map((m) => `<div class="info-person"><span class="info-av" style="background:linear-gradient(135deg,#8b5cf6,#38bdf8)">${escapeHTML((names[m.user_id] || 'S').slice(0, 1).toUpperCase())}</span><div class="min-w-0"><p class="text-sm font-semibold text-white truncate">${escapeHTML(names[m.user_id] || 'Student')}${m.user_id === currentUserId ? ' (you)' : ''}</p><p class="text-[11px] text-slate-400">${m.role === 'owner' ? 'Owner' : 'Member'}</p></div></div>`).join('') +
    `<button type="button" onclick="leaveGroup('${conv.groupId}')" class="info-action"><i class="fa-solid fa-right-from-bracket"></i><span>Leave group</span></button>` +
    (isOwner ? `<button type="button" onclick="deleteGroup('${conv.groupId}')" class="info-action" style="color:#fda4af"><i class="fa-solid fa-trash-can" style="color:#fda4af"></i><span>Delete group</span></button>` : '');
}

const _openConversationG = openConversation;
openConversation = function (id) { _openConversationG(id); renderGroupInfo(id); };

window.addEventListener('app:signed-in', () => { buildGroupModals(); loadMyGroups(); });
window.addEventListener('app:signed-out', () => {
  Object.keys(state.conversations).filter(isGroupConv).forEach((k) => delete state.conversations[k]);
  renderMyGroups();
});
document.addEventListener('DOMContentLoaded', renderMyGroups);
