// Peer-to-peer video / voice calls (WebRTC mesh) signalled over Supabase Realtime. Loaded after supabase.js.
const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};
let call = null;          // active call state
let lobby = null;         // global channel used to announce calls
let incomingTimer = null;

const callable = (id) => typeof isSyncedConv === 'function' && isSyncedConv(id) && !!state.conversations[id];
const myName = () => (state.user && state.user.fullName) || 'Student';
const initialsOf = (n) => String(n || '?').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

function buildCallUI() {
  if (document.getElementById('callOverlay')) return;
  document.body.insertAdjacentHTML('beforeend', `
  <div id="callOverlay" class="call-overlay hidden">
    <div class="call-top">
      <div class="min-w-0"><p id="callTitle" class="font-extrabold text-white truncate"></p>
        <p class="text-xs text-slate-300"><span id="callCount">1</span> in call &bull; <span id="callTimer">00:00</span></p></div>
      <button type="button" onclick="minimizeCall()" class="seg-btn" style="padding:8px 14px"><i class="fa-solid fa-down-left-and-up-right-to-center"></i><span>Minimize</span></button>
    </div>
    <div id="callGrid" class="call-grid"></div>
    <div class="call-controls">
      <button type="button" id="callMicBtn" onclick="toggleMic()" class="call-btn" title="Mute / unmute"><i class="fa-solid fa-microphone"></i></button>
      <button type="button" id="callCamBtn" onclick="toggleCam()" class="call-btn" title="Camera on / off"><i class="fa-solid fa-video"></i></button>
      <button type="button" id="callShareBtn" onclick="toggleShare()" class="call-btn" title="Share screen"><i class="fa-solid fa-display"></i></button>
      <button type="button" onclick="leaveCall()" class="call-btn call-leave" title="Leave call"><i class="fa-solid fa-phone-slash"></i></button>
    </div>
  </div>
  <button type="button" id="callReturn" onclick="showCallOverlay()" class="call-return hidden"><i class="fa-solid fa-video"></i><span>Return to call</span></button>
  <div id="incomingCall" class="incoming-call hidden"></div>`);
}

/* ---------- Tiles ---------- */
function ensureTile(id, name, isLocal) {
  const grid = document.getElementById('callGrid');
  let t = document.getElementById('tile-' + id);
  if (!t) {
    t = document.createElement('div');
    t.id = 'tile-' + id;
    t.className = 'call-tile' + (isLocal ? ' local' : '') + ' no-video';
    t.innerHTML = `<video autoplay playsinline ${isLocal ? 'muted' : ''}></video>
      <div class="call-avatar">${escapeHTML(initialsOf(name))}</div>
      <div class="call-name"><i class="fa-solid fa-microphone-slash mic-off hidden"></i><span>${escapeHTML(name)}${isLocal ? ' (You)' : ''}</span></div>`;
    grid.appendChild(t);
  }
  updateCount();
  return t;
}
function updateCount() {
  const n = document.querySelectorAll('#callGrid .call-tile').length;
  const c = document.getElementById('callCount'); if (c) c.textContent = n;
  const grid = document.getElementById('callGrid'); if (grid) grid.dataset.n = Math.min(n, 6);
}
function setTile(id, { stream, cam, mic } = {}) {
  const t = document.getElementById('tile-' + id); if (!t) return;
  const v = t.querySelector('video');
  if (stream && v.srcObject !== stream) v.srcObject = stream;
  if (cam !== undefined) t.classList.toggle('no-video', !cam);
  if (mic !== undefined) t.querySelector('.mic-off').classList.toggle('hidden', mic);
}

/* ---------- Signalling ---------- */
function send(payload) {
  if (!call || !call.channel) return;
  call.channel.send({ type: 'broadcast', event: 'sig', payload: { from: currentUserId, name: myName(), ...payload } });
}
function sendState() { send({ type: 'state', mic: call.mic, cam: call.cam || call.sharing }); }

function makePeer(id, name) {
  if (call.peers.has(id)) return call.peers.get(id);
  const pc = new RTCPeerConnection(ICE_CONFIG);
  const peer = { pc, name, makingOffer: false, ignoreOffer: false, polite: currentUserId > id, queue: [], state: { mic: true, cam: false } };
  call.peers.set(id, peer);
  ensureTile(id, name, false);
  call.localStream.getTracks().forEach((t) => pc.addTrack(t, call.localStream));
  if (call.screen) call.screen.getVideoTracks().forEach((t) => pc.addTrack(t, call.screen));

  pc.onnegotiationneeded = async () => {
    try {
      peer.makingOffer = true;
      await pc.setLocalDescription();
      send({ type: 'desc', to: id, description: pc.localDescription });
    } catch (e) { console.warn('negotiation failed', e); } finally { peer.makingOffer = false; }
  };
  pc.onicecandidate = ({ candidate }) => { if (candidate) send({ type: 'ice', to: id, candidate }); };
  pc.ontrack = ({ streams }) => {
    const s = streams[0]; if (!s) return;
    setTile(id, { stream: s, cam: peer.state.cam && s.getVideoTracks().length > 0 });
    s.onaddtrack = s.onremovetrack = () => setTile(id, { cam: peer.state.cam && s.getVideoTracks().length > 0 });
  };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { showToast('Connection issue', `Could not connect to ${name}. A strict network may need a TURN server.`, 'warn'); } };
  return peer;
}

async function onDesc(from, name, description) {
  const peer = makePeer(from, name);
  const pc = peer.pc;
  const collision = description.type === 'offer' && (peer.makingOffer || pc.signalingState !== 'stable');
  peer.ignoreOffer = !peer.polite && collision;
  if (peer.ignoreOffer) return;
  if (collision) await Promise.all([pc.setLocalDescription({ type: 'rollback' })]).catch(() => {});
  await pc.setRemoteDescription(description);
  for (const c of peer.queue.splice(0)) { try { await pc.addIceCandidate(c); } catch (e) { /* ignore */ } }
  if (description.type === 'offer') {
    await pc.setLocalDescription();
    send({ type: 'desc', to: from, description: pc.localDescription });
  }
}
async function onIce(from, name, candidate) {
  const peer = makePeer(from, name);
  if (!peer.pc.remoteDescription) { peer.queue.push(candidate); return; }
  try { await peer.pc.addIceCandidate(candidate); } catch (e) { if (!peer.ignoreOffer) console.warn(e); }
}
function removePeer(id) {
  const p = call && call.peers.get(id);
  if (p) { p.pc.close(); call.peers.delete(id); }
  const t = document.getElementById('tile-' + id); if (t) t.remove();
  updateCount();
}
function onSignal(p) {
  if (!call || p.from === currentUserId || (p.to && p.to !== currentUserId)) return;
  if (p.type === 'join') { makePeer(p.from, p.name); sendState(); }
  else if (p.type === 'desc') onDesc(p.from, p.name, p.description).catch(console.warn);
  else if (p.type === 'ice') onIce(p.from, p.name, p.candidate);
  else if (p.type === 'state') {
    const peer = makePeer(p.from, p.name);
    peer.state = { mic: p.mic, cam: p.cam };
    const s = document.querySelector('#tile-' + p.from + ' video');
    setTile(p.from, { cam: p.cam && !!(s && s.srcObject && s.srcObject.getVideoTracks().length), mic: p.mic });
  } else if (p.type === 'leave') removePeer(p.from);
}

/* ---------- Start / join / leave ---------- */
async function startCall(mode = 'video') {
  if (call) return showCallOverlay();
  const convId = state.activeConvId;
  if (!currentUserId) return showToast('Sign in required', 'Please sign in to start a call.', 'warn');
  if (!callable(convId)) return showToast('Calls unavailable here', 'Calls work in shared channels and groups, not the AI tutor or the sample DMs.', 'warn');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return showToast('Calls need a secure page', 'Open the app from localhost or https to use your camera and mic.', 'warn');

  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === 'video' }); }
  catch (e) {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); showToast('Camera unavailable', 'Joined with audio only.', 'warn'); }
    catch (e2) { return showToast('Mic/camera blocked', 'Allow microphone access in your browser and try again.', 'warn'); }
  }

  buildCallUI();
  call = { convId, channel: null, localStream: stream, peers: new Map(), mic: true, cam: stream.getVideoTracks().length > 0, sharing: false, screen: null, startedAt: Date.now(), timer: null };
  document.getElementById('callTitle').textContent = state.conversations[convId].title;
  document.getElementById('callGrid').innerHTML = '';
  ensureTile(currentUserId, myName(), true);
  setTile(currentUserId, { stream, cam: call.cam, mic: true });
  refreshCallButtons();
  showCallOverlay();
  call.timer = setInterval(() => {
    const s = Math.floor((Date.now() - call.startedAt) / 1000);
    document.getElementById('callTimer').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }, 1000);

  call.channel = sb.channel('call:' + convId, { config: { broadcast: { self: false } } });
  call.channel.on('broadcast', { event: 'sig' }, ({ payload }) => onSignal(payload));
  call.channel.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      send({ type: 'join' });
      if (lobby) lobby.send({ type: 'broadcast', event: 'start', payload: { convId, title: state.conversations[convId].title, name: myName(), userId: currentUserId, mode } });
    }
  });
}

function leaveCall() {
  if (!call) return;
  send({ type: 'leave' });
  clearInterval(call.timer);
  call.peers.forEach((p) => p.pc.close());
  call.localStream.getTracks().forEach((t) => t.stop());
  if (call.screen) call.screen.getTracks().forEach((t) => t.stop());
  if (call.channel) sb.removeChannel(call.channel);
  call = null;
  const o = document.getElementById('callOverlay'); if (o) o.classList.add('hidden');
  const r = document.getElementById('callReturn'); if (r) r.classList.add('hidden');
  document.getElementById('callGrid').innerHTML = '';
  refreshCallButtons();
}
function showCallOverlay() { document.getElementById('callOverlay').classList.remove('hidden'); document.getElementById('callReturn').classList.add('hidden'); }
function minimizeCall() { document.getElementById('callOverlay').classList.add('hidden'); if (call) document.getElementById('callReturn').classList.remove('hidden'); }

/* ---------- Controls ---------- */
function refreshCallButtons() {
  const mic = document.getElementById('callMicBtn'), cam = document.getElementById('callCamBtn'), sh = document.getElementById('callShareBtn');
  if (!mic) return;
  mic.classList.toggle('off', !!call && !call.mic);
  mic.innerHTML = `<i class="fa-solid ${call && !call.mic ? 'fa-microphone-slash' : 'fa-microphone'}"></i>`;
  cam.classList.toggle('off', !!call && !call.cam);
  cam.innerHTML = `<i class="fa-solid ${call && !call.cam ? 'fa-video-slash' : 'fa-video'}"></i>`;
  sh.classList.toggle('on', !!call && call.sharing);
}
function toggleMic() {
  if (!call) return;
  call.mic = !call.mic;
  call.localStream.getAudioTracks().forEach((t) => (t.enabled = call.mic));
  setTile(currentUserId, { mic: call.mic });
  refreshCallButtons(); sendState();
}
async function toggleCam() {
  if (!call) return;
  const track = call.localStream.getVideoTracks()[0];
  if (track) {
    // Turn OFF: fully release the camera (stop the track) so the hardware light goes out.
    track.stop();
    call.localStream.removeTrack(track);
    call.cam = false;
    if (!call.sharing) swapVideo(null);
  } else {
    // Turn ON: ask the browser for the camera again.
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      const t = s.getVideoTracks()[0];
      call.localStream.addTrack(t);
      call.cam = true;
      if (!call.sharing) swapVideo(t);
    } catch (e) { return showToast('Camera unavailable', 'Allow camera access and try again.', 'warn'); }
  }
  if (!call.sharing) setTile(currentUserId, { stream: call.localStream, cam: call.cam });
  refreshCallButtons(); sendState();
}
function swapVideo(track) {
  call.peers.forEach(({ pc }) => {
    const tr = pc.getTransceivers().find((t) => t.receiver && t.receiver.track && t.receiver.track.kind === 'video');
    if (tr && (tr.direction === 'sendrecv' || tr.direction === 'sendonly')) tr.sender.replaceTrack(track);
    else if (track) pc.addTrack(track, call.screen || call.localStream);
  });
}
async function toggleShare() {
  if (!call) return;
  if (call.sharing) return stopShare();
  if (!navigator.mediaDevices.getDisplayMedia) return showToast('Not supported', 'Screen sharing is not available in this browser.', 'warn');
  try {
    const s = await navigator.mediaDevices.getDisplayMedia({ video: true });
    const track = s.getVideoTracks()[0];
    call.screen = s; call.sharing = true;
    track.onended = stopShare;
    swapVideo(track);
    setTile(currentUserId, { stream: s, cam: true });
    document.getElementById('tile-' + currentUserId).classList.add('sharing');
    refreshCallButtons(); sendState();
  } catch (e) { /* user cancelled */ }
}
function stopShare() {
  if (!call || !call.sharing) return;
  call.screen.getTracks().forEach((t) => t.stop());
  call.screen = null; call.sharing = false;
  swapVideo(call.localStream.getVideoTracks()[0] || null);
  const tile = document.getElementById('tile-' + currentUserId); if (tile) tile.classList.remove('sharing');
  setTile(currentUserId, { stream: call.localStream, cam: call.cam });
  refreshCallButtons(); sendState();
}

/* ---------- Invites (lobby) ---------- */
function showIncoming(p) {
  if (call || !state.conversations[p.convId] || p.userId === currentUserId) return;
  buildCallUI();
  const box = document.getElementById('incomingCall');
  box.innerHTML = `<div class="incoming-ico"><i class="fa-solid ${p.mode === 'video' ? 'fa-video' : 'fa-phone'}"></i></div>
    <div class="min-w-0 flex-1"><p class="text-sm font-bold text-white truncate">${escapeHTML(p.name)} started a ${p.mode === 'video' ? 'video' : 'voice'} call</p><p class="text-xs text-slate-300 truncate">${escapeHTML(p.title)}</p></div>
    <button type="button" id="incomingJoin" class="btn-glow text-white text-xs font-bold px-4 py-2 rounded-xl">Join</button>
    <button type="button" id="incomingNo" class="seg-btn" style="padding:8px 12px" aria-label="Dismiss"><i class="fa-solid fa-xmark"></i></button>`;
  box.classList.remove('hidden');
  const close = () => { box.classList.add('hidden'); clearTimeout(incomingTimer); };
  document.getElementById('incomingNo').onclick = close;
  document.getElementById('incomingJoin').onclick = () => { close(); openConversation(p.convId); startCall(p.mode); };
  clearTimeout(incomingTimer); incomingTimer = setTimeout(close, 45000);
}

function startLobby() {
  if (lobby) return;
  lobby = sb.channel('calls:lobby', { config: { broadcast: { self: false } } });
  lobby.on('broadcast', { event: 'start' }, ({ payload }) => showIncoming(payload)).subscribe();
}

/* Show call buttons only where calls work */
function updateCallButtons(convId) {
  ['callVideoBtn', 'callVoiceBtn'].forEach((id) => { const b = document.getElementById(id); if (b) b.classList.toggle('hidden', !callable(convId)); });
}
const _openConversationC = openConversation;
openConversation = function (id) { _openConversationC(id); updateCallButtons(id); };

window.addEventListener('app:signed-in', () => { buildCallUI(); startLobby(); updateCallButtons(state.activeConvId); });
window.addEventListener('app:signed-out', () => { leaveCall(); if (lobby) { sb.removeChannel(lobby); lobby = null; } });
window.addEventListener('beforeunload', () => { if (call) leaveCall(); });
document.addEventListener('DOMContentLoaded', () => updateCallButtons(state.activeConvId));
