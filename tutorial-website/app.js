// ==========================================
// AUTH GUARD — login na thakle index.html e pathabe
// ==========================================
const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');

if (!currentUser) {
  window.location.href = 'index.html';
}

// Show user info in topbar
document.getElementById('usernameDisplay').textContent = currentUser.username;
document.getElementById('roleDisplay').textContent = `(${currentUser.role})`;

// Logout
function logout() {
  localStorage.removeItem('currentUser');
  window.location.href = 'index.html';
}

// ==========================================
// SECTION NAVIGATION
// ==========================================
function showSection(sectionId, linkEl) {
  document.querySelectorAll('.section-content').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));

  const target = document.getElementById(sectionId);
  if (target) target.classList.add('active');
  if (linkEl) linkEl.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==========================================
// COPY BUTTONS
// ==========================================
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const codeEl = btn.parentElement.querySelector('code');
    if (!codeEl) return;
    navigator.clipboard.writeText(codeEl.innerText).then(() => {
      btn.textContent = '✅ Copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = '📋 Copy';
        btn.classList.remove('copied');
      }, 1800);
    });
  });
});