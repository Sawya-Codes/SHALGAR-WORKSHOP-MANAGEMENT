/* Users: list, create, edit, deactivate / reactivate */
'use strict';
UI.boot({
  title: 'Users', perm: 'users.manage', nav: 'users.html', crumbs: [['Manage'], ['Users']],
  render: function (v, me) {
    var f = { q: '', role: '', status: '' };

    function roleName(id) { var r = DB.d.roles.find(function (x) { return x.id === id; }); return r ? r.name + (r.active ? '' : ' (inactive)') : '-'; }

    function shell() {
      v.innerHTML = UI.head('Users', 'Create employees, assign roles and activate or deactivate access', '<button type="button" class="btn btn-primary" data-act="new">+ Create User</button>') +
        '<div class="card"><div class="filters">' +
        F.input('fq', 'Search', f.q, { type: 'search', ph: 'Name, mobile or email' }) +
        F.select('frole', 'Role', [['', 'All roles']].concat(DB.d.roles.map(function (r) { return [r.id, r.name]; })), f.role) +
        F.select('fstatus', 'Status', [['', 'All'], ['active', 'Active'], ['inactive', 'Inactive']], f.status) +
        '</div><div id="list"></div></div>';
      ['fq', 'frole', 'fstatus'].forEach(function (id) {
        v.querySelector('#' + id).addEventListener('input', function () { f.q = F.raw(v, 'fq').toLowerCase(); f.role = F.raw(v, 'frole'); f.status = F.raw(v, 'fstatus'); list(); });
      });
      list();
    }

    function list() {
      var rows = DB.d.users.filter(function (u) {
        var hay = (u.firstName + ' ' + u.lastName + ' ' + u.username + ' ' + u.email).toLowerCase();
        return (!f.q || hay.indexOf(f.q) >= 0) && (!f.role || u.roleId === f.role) && (!f.status || (f.status === 'active') === u.active);
      });
      var box = v.querySelector('#list');
      if (!rows.length) { box.innerHTML = '<div class="empty"><b>No users found</b>Try changing the filters or create a new user.</div>'; return; }
      box.innerHTML = UI.table([
        { h: 'Name', c: function (u) { return '<b>' + E(Auth.fullName(u)) + '</b>'; } },
        { h: 'Mobile / Username', c: function (u) { return E(u.username); } },
        { h: 'Email', c: function (u) { return E(u.email || '-'); } },
        { h: 'Role', c: function (u) { return E(roleName(u.roleId)); } },
        { h: 'Status', c: function (u) { return UI.badge(u.active ? 'Active' : 'Inactive'); } },
        { h: '', c: function (u) {
          return '<div class="actions"><button type="button" class="btn btn-sm" data-act="edit" data-id="' + E(u.id) + '">Edit</button>' +
            '<button type="button" class="btn btn-sm ' + (u.active ? 'btn-danger' : '') + '" data-act="toggle" data-id="' + E(u.id) + '">' + (u.active ? 'Deactivate' : 'Reactivate') + '</button></div>';
        } }
      ], rows);
    }

    function form(u) {
      var isNew = !u; u = u || { firstName: '', lastName: '', username: '', password: '', email: '', roleId: '', active: true };
      var body = '<form novalidate><div class="form-grid">' +
        F.input('uf', 'First Name', u.firstName, { req: true }) + F.input('ul', 'Last Name', u.lastName, { req: true }) +
        F.input('uu', 'Mobile Number / Username', u.username, { req: true, hint: 'Used to log in. Must be unique.' }) +
        F.input('up', 'Password', u.password, { req: true, type: 'password', hint: 'Demo only: stored in plain text in this browser.' }) +
        F.input('ue', 'Email ID', u.email, { type: 'email' }) +
        F.select('ur', 'Assigned Role', [['', 'Select role']].concat(DB.d.roles.map(function (r) { return [r.id, r.name + (r.active ? '' : ' (inactive)')]; })), u.roleId, { req: true }) +
        '<div class="field full">' + F.check('ua', 'Active (user can log in)', u.active) + '</div></div></form>';
      UI.modal({
        title: isNew ? 'Create User' : 'Edit User', body: body,
        buttons: [{ text: 'Cancel' }, { text: isNew ? 'Create User' : 'Save Changes', cls: 'btn-primary', onClick: function (close, el) {
          var d = { firstName: F.v(el, 'uf'), lastName: F.v(el, 'ul'), username: F.v(el, 'uu'), password: F.raw(el, 'up'), email: F.v(el, 'ue'), roleId: F.v(el, 'ur'), active: F.v(el, 'ua') };
          if (!d.firstName || !d.lastName) return UI.formError(el, 'First name and last name are required.');
          if (d.username.length < 3) return UI.formError(el, 'Username / mobile number must be at least 3 characters.');
          if (DB.d.users.some(function (x) { return x.username.toLowerCase() === d.username.toLowerCase() && (isNew || x.id !== u.id); })) return UI.formError(el, 'This username / mobile number is already in use.');
          if (d.password.length < 4) return UI.formError(el, 'Password must be at least 4 characters.');
          if (!F.emailOk(d.email)) return UI.formError(el, 'Please enter a valid email address.');
          if (!d.roleId) return UI.formError(el, 'Please assign a role.');
          if (!isNew && u.id === me.id && (!d.active || d.roleId !== u.roleId)) return UI.formError(el, 'You cannot deactivate or change the role of the account you are logged in with.');
          if (isNew) { d.id = 'u_' + DB.next('user'); DB.d.users.push(d); } else { Object.assign(u, d); }
          DB.save(); UI.toast('User ' + (isNew ? 'created' : 'updated') + '.', 'ok'); shell();
        } }]
      });
    }

    UI.actions(v, {
      'new': function () { form(null); },
      edit: function (b) { form(DB.d.users.find(function (x) { return x.id === b.getAttribute('data-id'); })); },
      toggle: function (b) {
        var u = DB.d.users.find(function (x) { return x.id === b.getAttribute('data-id'); });
        if (u.id === me.id) { UI.toast('You cannot deactivate the account you are logged in with.', 'err'); return; }
        var act = !u.active;
        UI.confirm({ title: act ? 'Reactivate user' : 'Deactivate user', message: (act ? 'Reactivate ' : 'Deactivate ') + '<b>' + E(Auth.fullName(u)) + '</b>? ' + (act ? 'They will be able to log in again.' : 'They will no longer be able to log in. History is kept.'), ok: act ? 'Reactivate' : 'Deactivate', danger: !act }, function () {
          u.active = act; DB.save(); UI.toast('User ' + (act ? 'reactivated' : 'deactivated') + '.', 'ok'); list();
        });
      }
    });
    shell();
  }
});
