import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { 
  getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  query, where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuGnYELTXKGxnjiJeFJrEQukx9ZqqZlBA",
  authDomain: "automation-hub-db.firebaseapp.com",
  projectId: "automation-hub-db",
  storageBucket: "automation-hub-db.firebasestorage.app",
  messagingSenderId: "1061706114035",
  appId: "1:1061706114035:web:01acbe0d34295fc20b2886",
  measurementId: "G-M9CNSL1B1T"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ================= AUTH GUARD =================
const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
if (!currentUser) {
  window.location.href = 'index.html';
}
const IS_ADMIN = currentUser.username === 'sourav';

document.getElementById('welcomeName').textContent = currentUser.username;
document.getElementById('userDisplay').textContent = currentUser.displayName || currentUser.username;

if (IS_ADMIN) {
  document.getElementById('adminBtn').style.display = 'inline-block';
  document.getElementById('uploadBtn').style.display = 'inline-block';
  document.getElementById('uploadBtnMain').style.display = 'inline-block';
  document.getElementById('detailAdminActions').style.display = 'block';
}

window.logout = function() {
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
};

// ================= SIDEBAR TOGGLE =================
window.toggleSidebar = function() {
  const sb = document.getElementById('sidebar');
  const main = document.getElementById('mainArea');
  if (window.innerWidth <= 900) {
    sb.classList.toggle('open');
  } else {
    sb.classList.toggle('collapsed');
    main.classList.toggle('sidebar-collapsed');
  }
};

// ================= COMMENTS PANEL TOGGLE =================
window.toggleComments = function() {
  const panel = document.getElementById('commentsPanel');
  panel.classList.toggle('hidden');
};

// ================= THEME =================
const savedTheme = localStorage.getItem('theme') || 'dark';
document.documentElement.setAttribute('data-theme', savedTheme);
document.getElementById('themeBtn').textContent = savedTheme === 'dark' ? '☀️' : '🌙';

window.toggleTheme = function() {
  const cur = document.documentElement.getAttribute('data-theme');
  const nxt = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', nxt);
  localStorage.setItem('theme', nxt);
  document.getElementById('themeBtn').textContent = nxt === 'dark' ? '☀️' : '🌙';
};

// ================= AVATAR HELPER =================
function makeInitialAvatar(letter) {
  const ch = (letter || 'U').charAt(0).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">
    <rect width="100%" height="100%" fill="#2563eb"/>
    <text x="50%" y="55%" font-size="20" fill="#fff" font-family="Arial" text-anchor="middle" dominant-baseline="middle">${ch}</text>
  </svg>`;
  return 'data:image/svg+xml;base64,' + btoa(svg);
}

async function loadTopProfile() {
  const nameEl = document.getElementById('userDisplay');
  const avatarEl = document.getElementById('topAvatar');
  const fallbackName = currentUser.displayName || currentUser.username;
  nameEl.textContent = fallbackName;
  avatarEl.src = makeInitialAvatar(fallbackName);

  try {
    const snap = await getDoc(doc(db, "users", currentUser.username));
    if (snap.exists()) {
      const d = snap.data();
      const displayName = d.displayName || currentUser.username;
      nameEl.textContent = displayName;
      avatarEl.src = (d.photo && d.photo.startsWith('data:image')) ? d.photo : makeInitialAvatar(displayName);
      currentUser.displayName = displayName;
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
  } catch (err) {
    console.warn('Profile load failed:', err);
    avatarEl.src = makeInitialAvatar(fallbackName);
  }
}

// ================= DEFAULT SECTIONS =================
const DEFAULT_SECTIONS = [
  {
    id: 'pytest',
    name: 'Pytest Complete Guide',
    icon: '🧪',
    description: 'Day 1 — Pytest A to Z: Setup, Fixtures, Parametrize, Markers, Playwright Integration.',
    content: `
      <div class="hero">
        <h1>🎭 Pytest Complete Guide — Day 1</h1>
        <p>Playwright with Python শেখার জন্য Pytest-এর A–Z কনসেপ্ট।</p>
      </div>
      <section>
        <h2><span class="num">1</span> Pytest ki?</h2>
        <p><b>Pytest</b> হলো Python-এর সবচেয়ে জনপ্রিয় testing framework।</p>
        <div class="box info"><b>💡 সহজ কথায়</b>শুধু <code class="inline">test_</code> দিয়ে function লিখলেই হবে।</div>
        <div class="code-wrap"><button class="copy-btn">📋 Copy</button><pre><code>def test_login():
    assert login("admin", "1234") == True</code></pre></div>
      </section>
    `
  },
  {
    id: 'xpath',
    name: 'XPath Guide',
    icon: '🔍',
    description: 'Basic Syntax, Relationships (Ancestor, Parent, Sibling, Child, Descendant), Dynamic Methods.',
    content: `
      <div class="hero">
        <h1>🔍 XPath Complete Guide</h1>
        <p>Beginner to Advanced — Relationships, Axes, Functions।</p>
      </div>
      <section>
        <h2><span class="num">1</span> XPath Basic & Axes</h2>
        <div class="code-wrap"><button class="copy-btn">📋 Copy</button><pre><code>//div[@id='me']/ancestor::div
//div[@id='me']/following-sibling::div
//button[contains(text(),'Login')]</code></pre></div>
      </section>
    `
  }
];

// ================= FETCH & RENDER SECTIONS =================
let sectionsCache = [];
let currentSectionId = null;

async function loadSections() {
  const container = document.getElementById('cardsContainer');
  try {
    const querySnapshot = await getDocs(collection(db, "sections"));
    sectionsCache = [];
    querySnapshot.forEach((docSnap) => {
      sectionsCache.push({ id: docSnap.id, ...docSnap.data() });
    });

    if (sectionsCache.length === 0) {
      for (const sec of DEFAULT_SECTIONS) {
        await setDoc(doc(db, "sections", sec.id), {
          name: sec.name, icon: sec.icon, description: sec.description, content: sec.content
        });
      }
      return loadSections();
    }
    renderCards();
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="color:#f87171;">⚠️ Error loading sections. Check Firestore rules & internet.</p>';
  }
}

function renderCards() {
  const container = document.getElementById('cardsContainer');
  const navContainer = document.getElementById('dynamicNavLinks');
  container.innerHTML = '';
  navContainer.innerHTML = '';

  sectionsCache.forEach(sec => {
    const card = document.createElement('div');
    card.className = 'big-card';
    card.innerHTML = `
      ${IS_ADMIN ? `
      <div class="card-top-actions">
        <button class="tiny-btn" onclick="event.stopPropagation(); renameSection('${sec.id}')">✏️ Rename</button>
        <button class="tiny-btn del" onclick="event.stopPropagation(); deleteSection('${sec.id}')">🗑️ Delete</button>
      </div>` : ''}
      <div class="card-icon">${sec.icon || '📄'}</div>
      <h2>${sec.name}</h2>
      <p>${sec.description || 'Custom section'}</p>
      <div class="enter-btn">Open Section →</div>
    `;
    card.addEventListener('click', () => openSection(sec.id));
    container.appendChild(card);

    const link = document.createElement('a');
    link.textContent = `${sec.icon || '📄'} ${sec.name}`;
    link.setAttribute('data-nav-id', sec.id);
    link.onclick = () => openSection(sec.id);
    navContainer.appendChild(link);
  });

  attachCopyButtons();
}

window.goHome = function() {
  document.getElementById('dashboardView').classList.add('active');
  document.getElementById('detailView').classList.remove('active');
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
  document.getElementById('navHome').classList.add('active');
  currentSectionId = null;
  window.scrollTo({top: 0, behavior: 'smooth'});
  if (window.innerWidth <= 900) document.getElementById('sidebar').classList.remove('open');
};

window.openSection = function(id) {
  const sec = sectionsCache.find(s => s.id === id);
  if (!sec) return;
  currentSectionId = id;

  document.getElementById('dashboardView').classList.remove('active');
  document.getElementById('detailView').classList.add('active');

  document.getElementById('detailContent').innerHTML = `
    <div class="hero">
      <h1>${sec.icon || '📄'} ${sec.name}</h1>
      <p>${sec.description || ''}</p>
    </div>
    ${sec.content || ''}
  `;

  document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
  const navLink = document.querySelector(`.sidebar a[data-nav-id="${id}"]`);
  if (navLink) navLink.classList.add('active');

  attachCopyButtons();
  loadComments(id);
  window.scrollTo({top: 0, behavior: 'smooth'});
  if (window.innerWidth <= 900) document.getElementById('sidebar').classList.remove('open');
};

// ================= COMMENTS SYSTEM WITH IMAGE =================
let activeCommentsSectionId = null;
let pendingCommentImageBase64 = null;

function escapeHtml(str) {
  return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

window.clearCommentImage = function() {
  pendingCommentImageBase64 = null;
  document.getElementById('commentImageInput').value = '';
  document.getElementById('commentImgPreview').style.display = 'none';
  document.getElementById('removeImgBtn').style.display = 'none';
};

document.getElementById('commentImageInput').addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(ev) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.createElement('canvas');
      const maxW = 500;
      let w = img.width, h = img.height;
      if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      pendingCommentImageBase64 = canvas.toDataURL('image/jpeg', 0.75);
      const preview = document.getElementById('commentImgPreview');
      preview.src = pendingCommentImageBase64;
      preview.style.display = 'block';
      document.getElementById('removeImgBtn').style.display = 'inline';
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

async function loadComments(sectionId) {
  activeCommentsSectionId = sectionId;
  const listEl = document.getElementById('commentsList');
  const countEl = document.getElementById('commentCount');
  listEl.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">Loading comments...</p>';

  try {
    const q = query(collection(db, "comments"), where("sectionId", "==", sectionId));
    const snap = await getDocs(q);
    const comments = [];
    snap.forEach(d => comments.push({ id: d.id, ...d.data() }));

    comments.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    countEl.textContent = `(${comments.length})`;

    if (comments.length === 0) {
      listEl.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">No comments yet. Be the first!</p>';
      return;
    }

    listEl.innerHTML = comments.map(c => {
      const avatar = (c.photo && c.photo.startsWith('data:image')) 
        ? c.photo 
        : makeInitialAvatar(c.authorName || c.username || 'U');
      const timeStr = c.createdAt ? new Date(c.createdAt).toLocaleString() : '';
      const imgHtml = (c.image && c.image.startsWith('data:image')) 
        ? `<img src="${c.image}" class="comment-img" alt="comment image">` 
        : '';
      return `
        <div class="comment-item">
          <div class="comment-header">
            <img src="${avatar}" class="comment-avatar" alt="avatar">
            <span class="comment-author">${escapeHtml(c.authorName || c.username)}</span>
            <span class="comment-time">${timeStr}</span>
            ${IS_ADMIN ? `<button class="comment-del" onclick="deleteComment('${c.id}')" title="Delete">🗑️</button>` : ''}
          </div>
          <div class="comment-text">${escapeHtml(c.text)}</div>
          ${imgHtml}
        </div>
      `;
    }).join('');

    listEl.scrollTop = listEl.scrollHeight;
  } catch (err) {
    console.error(err);
    listEl.innerHTML = '<p style="color:#f87171;font-size:13px;">Failed to load comments.</p>';
  }
}

document.getElementById('commentForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  if (!activeCommentsSectionId) return;
  const input = document.getElementById('commentInput');
  const btn = document.getElementById('commentSubmitBtn');
  const text = input.value.trim();
  if (!text && !pendingCommentImageBase64) return;

  btn.disabled = true;
  btn.textContent = 'Posting...';

  try {
    const newId = 'comment-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
    const authorPhoto = document.getElementById('topAvatar').src || '';
    const payload = {
      sectionId: activeCommentsSectionId,
      username: currentUser.username,
      authorName: currentUser.displayName || currentUser.username,
      photo: authorPhoto,
      text: text,
      createdAt: Date.now()
    };
    if (pendingCommentImageBase64) payload.image = pendingCommentImageBase64;

    await setDoc(doc(db, "comments", newId), payload);
    input.value = '';
    clearCommentImage();
    await loadComments(activeCommentsSectionId);
  } catch (err) {
    alert('Failed to post comment: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Post Comment';
  }
});

window.deleteComment = async function(commentId) {
  if (!IS_ADMIN) return;
  if (!confirm('Delete this comment?')) return;
  try {
    await deleteDoc(doc(db, "comments", commentId));
    await loadComments(activeCommentsSectionId);
  } catch (err) { alert('Delete failed: ' + err.message); }
};

// ================= RENAME / DELETE / UPLOAD / EDIT / USER (same as before) =================
window.renameSection = async function(id) {
  if (!IS_ADMIN) return;
  const sec = sectionsCache.find(s => s.id === id);
  if (!sec) return;
  const newName = prompt('Enter new section name:', sec.name);
  if (!newName || !newName.trim()) return;
  try {
    await updateDoc(doc(db, "sections", id), { name: newName.trim() });
    await loadSections();
    if (currentSectionId === id) openSection(id);
  } catch (err) { alert('Rename failed: ' + err.message); }
};

window.deleteSection = async function(id) {
  if (!IS_ADMIN) return;
  if (!confirm('Are you sure you want to delete this section?')) return;
  try {
    await deleteDoc(doc(db, "sections", id));
    if (currentSectionId === id) goHome();
    await loadSections();
  } catch (err) { alert('Delete failed: ' + err.message); }
};

window.openUploadModal = function() {
  if (!IS_ADMIN) return;
  document.getElementById('uploadModal').classList.add('open');
  document.getElementById('uploadSectionName').value = '';
  document.getElementById('htmlFileInput').value = '';
  document.getElementById('uploadMsg').textContent = '';
};

window.handleHtmlUpload = function() {
  const name = document.getElementById('uploadSectionName').value.trim();
  const fileInput = document.getElementById('htmlFileInput');
  const msg = document.getElementById('uploadMsg');
  if (!name) { msg.textContent = '❌ Please enter a section name'; return; }
  if (!fileInput.files.length) { msg.textContent = '❌ Please select an HTML file'; return; }

  const file = fileInput.files[0];
  const reader = new FileReader();
  reader.onload = async function(e) {
    let bodyContent = e.target.result;
    const bodyMatch = bodyContent.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyMatch) bodyContent = bodyMatch[1];
    const titleMatch = e.target.result.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const desc = titleMatch ? titleMatch[1].trim() : 'Uploaded custom HTML section';
    try {
      const newId = 'custom-' + Date.now();
      await setDoc(doc(db, "sections", newId), {
        name: name, icon: '📄', description: desc, content: bodyContent
      });
      closeModal('uploadModal');
      await loadSections();
      alert('✅ Section uploaded to cloud!');
    } catch (err) { msg.textContent = '❌ Upload failed: ' + err.message; }
  };
  reader.readAsText(file);
};

window.openEditContentModal = function() {
  if (!IS_ADMIN || !currentSectionId) return;
  const sec = sectionsCache.find(s => s.id === currentSectionId);
  if (!sec) return;
  document.getElementById('editTextarea').value = sec.content;
  document.getElementById('editModal').classList.add('open');
};

window.saveEditedContent = async function() {
  if (!IS_ADMIN || !currentSectionId) return;
  const newContent = document.getElementById('editTextarea').value;
  try {
    await updateDoc(doc(db, "sections", currentSectionId), { content: newContent });
    closeModal('editModal');
    await loadSections();
    openSection(currentSectionId);
    alert('✅ Content updated in cloud!');
  } catch (err) { alert('Update failed: ' + err.message); }
};

window.openUserModal = function() {
  if (!IS_ADMIN) return;
  document.getElementById('userModal').classList.add('open');
  renderUserList();
};

window.closeModal = function(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'userModal') document.getElementById('userModalMsg').textContent = '';
};

window.addUser = async function() {
  const u = document.getElementById('newUsername').value.trim();
  const p = document.getElementById('newPassword').value;
  const msg = document.getElementById('userModalMsg');
  if (u.length < 3) { msg.textContent = '❌ Username min 3 chars'; return; }
  if (p.length < 4) { msg.textContent = '❌ Password min 4 chars'; return; }
  try {
    const existing = await getDocs(collection(db, "users"));
    let exists = false;
    existing.forEach(d => { if (d.id === u) exists = true; });
    if (exists) { msg.textContent = '❌ Username already exists'; return; }
    await setDoc(doc(db, "users", u), { username: u, password: p, role: 'user' });
    msg.style.color = '#4ade80';
    msg.textContent = `✅ User "${u}" added to cloud!`;
    document.getElementById('newUsername').value = '';
    document.getElementById('newPassword').value = '';
    renderUserList();
  } catch (err) { msg.textContent = '❌ Error: ' + err.message; }
};

async function renderUserList() {
  const area = document.getElementById('userListArea');
  area.innerHTML = '<p style="color:#94a3b8;font-size:13px;">Loading users...</p>';
  try {
    const snap = await getDocs(collection(db, "users"));
    let html = '<h4 style="font-size:13.5px;margin-bottom:8px;color:#38bdf8;">Existing Users:</h4>';
    let count = 0;
    snap.forEach(d => {
      if (d.id === 'sourav') return;
      count++;
      html += `
        <div class="user-item">
          <span>${d.id} <small style="color:#94a3b8;">(${d.data().role || 'user'})</small></span>
          <button onclick="deleteUser('${d.id}')" style="background:#dc2626;color:#fff;border:none;padding:3px 9px;border-radius:5px;cursor:pointer;font-size:11.5px;">Delete</button>
        </div>`;
    });
    if (count === 0) html += '<p style="color:#94a3b8;font-size:13px;">No additional users yet.</p>';
    area.innerHTML = html;
  } catch (err) {
    area.innerHTML = '<p style="color:#f87171;font-size:13px;">Error loading users</p>';
  }
}

window.deleteUser = async function(u) {
  if (!IS_ADMIN || u === 'sourav') return;
  if (!confirm(`Delete user "${u}"?`)) return;
  try {
    await deleteDoc(doc(db, "users", u));
    renderUserList();
  } catch (err) { alert('Delete failed: ' + err.message); }
};

function attachCopyButtons() {
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const codeEl = btn.parentElement.querySelector('code');
      if (!codeEl) return;
      navigator.clipboard.writeText(codeEl.innerText).then(() => {
        btn.textContent = '✅ Copied!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = '📋 Copy'; btn.classList.remove('copied'); }, 1800);
      });
    };
  });
}

// ================= INIT =================
loadTopProfile();
loadSections();