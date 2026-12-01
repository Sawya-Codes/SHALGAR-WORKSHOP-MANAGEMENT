/* Login page */
'use strict';
(function () {
  var cur = Auth.user();
  if (cur) { location.replace(UI.landing(cur)); return; }

  function renderCreds() {
    var body = document.querySelector('#credTable tbody');
    body.innerHTML = DB.d.users.filter(function (u) { return u.active; }).map(function (u) {
      var r = DB.d.roles.find(function (x) { return x.id === u.roleId; });
      return '<tr><td>' + E(r ? r.name : '-') + '</td><td><code>' + E(u.username) + '</code></td><td><code>' + E(u.password) + '</code></td>' +
        '<td><button type="button" class="btn btn-sm" data-act="use" data-u="' + E(u.username) + '" data-p="' + E(u.password) + '" aria-label="Use credentials of ' + E(u.firstName + ' ' + u.lastName) + '">Use</button></td></tr>';
    }).join('');
  }
  renderCreds();

  document.getElementById('credTable').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="use"]'); if (!b) return;
    document.getElementById('username').value = b.getAttribute('data-u');
    document.getElementById('password').value = b.getAttribute('data-p');
    document.getElementById('password').focus();
  });

  document.getElementById('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = document.getElementById('loginMsg');
    var un = document.getElementById('username').value.trim(), pw = document.getElementById('password').value;
    if (!un || !pw) { msg.innerHTML = '<div class="form-error" role="alert">Please enter both username and password.</div>'; return; }
    var r = Auth.login(un, pw);
    if (!r.ok) { msg.innerHTML = '<div class="form-error" role="alert">' + E(r.error) + '</div>'; return; }
    location.href = UI.landing(r.user);
  });

  document.getElementById('resetBtn').addEventListener('click', function () {
    UI.confirm({ title: 'Reset demo data', message: 'This deletes all demo records stored in this browser and restores the original sample data. Continue?', ok: 'Reset data', danger: true }, function () {
      DB.reset(); renderCreds(); UI.toast('Demo data has been reset.', 'ok');
    });
  });
})();
