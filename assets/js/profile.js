/* ==========================================================================
   profile.js — My Profile: name, email, profile picture and password.
   Changing the email or password needs the current password.
   ========================================================================== */
(function () {
  const $ = (id) => document.getElementById(id), U = AdminUI;
  let p = AdminStore.profile(), avatar = p.avatar;
  const pf = $('profForm'), pwf = $('pwForm');
  pf.elements.name.value = p.name; pf.elements.email.value = p.email;
  const pick = PadelaImages.picker($('avatarPick'), { max: 1, values: p.avatar ? [p.avatar] : [], label: 'Upload picture' });

  pf.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = $('profSave'); U.busy(b, true);
    try {
      const out = await AdminStore.saveProfile({ name: pf.elements.name.value, email: pf.elements.email.value, currentPassword: pf.elements.currentPassword.value, avatar: pick.get()[0] || null });
      PadelaSession.login(out.email);                 // keep the session pointing at the new email
      pf.elements.currentPassword.value = ''; PadelaToast.success('Profile updated.'); setTimeout(() => location.reload(), 700);
    } catch (err) { U.showErrors(pf, err.fields || {}); if (!err.fields) PadelaToast.error(err.message); else PadelaToast.error('Please fix the highlighted fields.'); }
    U.busy(b, false);
  });

  // Password rules checklist + strength bar
  const rules = [[/.{8,}/, 'At least 8 characters'], [/[a-z]/, 'A lowercase letter'], [/[A-Z]/, 'An uppercase letter'], [/\d/, 'A number']];
  $('rules').innerHTML = rules.map(([, t]) => `<li><i class="fa-regular fa-circle"></i>${t}</li>`).join('');
  pwf.elements.next.addEventListener('input', () => {
    let n = 0; $('rules').querySelectorAll('li').forEach((li, i) => { const ok = rules[i][0].test(pwf.elements.next.value); li.classList.toggle('ok', ok); li.querySelector('i').className = ok ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle'; n += ok; });
    $('strengthBar').style.width = n * 25 + '%'; $('strengthBar').style.background = ['#e5484d', '#e5484d', '#e0a21a', '#7bd35b', '#00C853'][n];
  });
  pwf.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = pwf.elements, b = $('pwSave');
    if (f.confirm.value !== f.next.value) { U.showErrors(pwf, { confirm: 'The passwords do not match.' }); return; }
    U.busy(b, true);
    try { await AdminStore.changePassword(f.current.value, f.next.value); pwf.reset(); $('strengthBar').style.width = '0'; PadelaToast.success('Password changed. Use it next time you sign in.'); }
    catch (err) { U.showErrors(pwf, err.fields || {}); if (!err.fields) PadelaToast.error(err.message); }
    U.busy(b, false);
  });
  document.querySelectorAll('.pw-eye').forEach((b) => b.addEventListener('click', () => { const i = b.parentElement.querySelector('input'); const s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.innerHTML = `<i class="fa-solid ${s ? 'fa-eye-slash' : 'fa-eye'}"></i>`; }));
  [pf, pwf].forEach((f) => f.addEventListener('input', (e) => e.target.classList.remove('is-invalid')));
})();
