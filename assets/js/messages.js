/* ==========================================================================
   messages.js — contact messages: search, read/unread filter, full message in
   a modal (opening marks it read), mark read/unread, move to trash.
   Message text is always inserted as plain text (escaped), never as HTML.
   ========================================================================== */
(function () {
  const { esc, date } = window.PadelaFmt, $ = (id) => document.getElementById(id), U = AdminUI;
  let page = 1;
  const filters = () => ({ q: $('fq').value.trim(), read: $('fread').value });

  async function load(p = page) {
    U.skeletonRows($('msgBody'), 5, 6);
    try {
      const d = await AdminStore.listMessages(filters(), p); page = d.page;
      $('msgBody').innerHTML = d.rows.length ? d.rows.map((m) => `<tr class="${m.read ? '' : 'is-unread'}">
        <td class="nowrap">${esc(m.name)}<span class="sub">${esc(m.email)}</span></td>
        <td>${esc(m.subject)}<span class="sub">${esc(m.message.slice(0, 70))}${m.message.length > 70 ? '...' : ''}</span></td>
        <td class="nowrap">${date(m.createdAt)}</td><td><span class="status-badge ${m.read ? 'read' : 'unread'}">${m.read ? 'Read' : 'Unread'}</span></td>
        <td><div class="row-actions">
          <button class="ra" data-act="view" data-id="${m.id}" title="Open message" aria-label="Open message from ${esc(m.name)}"><i class="fa-solid fa-eye"></i></button>
          <button class="ra" data-act="toggle" data-id="${m.id}" data-read="${m.read ? 1 : 0}" title="${m.read ? 'Mark as unread' : 'Mark as read'}" aria-label="${m.read ? 'Mark as unread' : 'Mark as read'}"><i class="fa-solid ${m.read ? 'fa-envelope' : 'fa-envelope-open'}"></i></button>
          <button class="ra bad" data-act="trash" data-id="${m.id}" title="Move to trash" aria-label="Move message to trash"><i class="fa-solid fa-trash-can"></i></button></div></td></tr>`).join('')
        : U.empty(5, 'fa-envelope-open', 'No messages match these filters.');
      U.pager($('pager'), d, load);
    } catch { $('msgBody').innerHTML = U.empty(5, 'fa-circle-exclamation', 'Messages could not be loaded.'); PadelaToast.error('Messages could not be loaded.'); }
  }
  let t; $('fq').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => load(1), 300); });
  $('fread').addEventListener('change', () => load(1));
  $('fclear').addEventListener('click', () => { $('fq').value = ''; $('fread').value = 'all'; load(1); });

  const m = U.modal('<div class="modal-header"><h2 class="h5 mb-0" id="mdSubject"></h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body" id="mdBody"></div><div class="modal-footer"><a class="btn-pd btn-sm-pd" id="mdReply"><i class="fa-solid fa-reply"></i> Reply by email</a><button class="btn-pd-outline btn-sm-pd" data-bs-dismiss="modal">Close</button></div>', 'modal-lg');
  const refreshBell = () => {};   // sidebar badge updates on the next page load
  $('msgBody').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return; const id = +b.dataset.id;
    try {
      if (b.dataset.act === 'view') {
        const msg = await AdminStore.viewMessage(id);
        m.el.querySelector('#mdSubject').textContent = msg.subject;
        m.el.querySelector('#mdBody').innerHTML = `<div class="detail-grid mt-0 mb-3"><div><small>From</small><strong>${esc(msg.name)}</strong></div><div><small>Email</small><strong class="text-break">${esc(msg.email)}</strong></div><div><small>Phone</small><strong>${esc(msg.phone || 'Not given')}</strong></div><div><small>Received</small><strong>${date(msg.createdAt)}</strong></div></div><div class="msg-body">${esc(msg.message)}</div>`;
        m.el.querySelector('#mdReply').href = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent('Re: ' + msg.subject)}`;
        m.modal.show(); load();
      } else if (b.dataset.act === 'toggle') { await AdminStore.markMessage(id, b.dataset.read !== '1'); PadelaToast.success(b.dataset.read === '1' ? 'Marked as unread.' : 'Marked as read.'); load(); }
      else {
        const r = await PadelaConfirm.ask({ title: 'Move message to trash?', message: 'You can restore it later from Trash.', confirmText: 'Move to trash' });
        if (r.confirmed) { await AdminStore.trashMessage(id); PadelaToast.success('Message moved to trash.'); load(); }
      }
    } catch (err) { PadelaToast.error(err.message); }
  });
  load(1);
})();
