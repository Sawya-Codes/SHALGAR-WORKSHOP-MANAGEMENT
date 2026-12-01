/* Roles: create, edit, deactivate / reactivate, assign allowed operations */
'use strict';
UI.boot({
  title: 'Roles', perm: 'roles.manage', nav: 'roles.html', crumbs: [['Manage'], ['Roles']],
  render: function (v, me) {
    function count(r) { return DB.d.users.filter(function (u) { return u.roleId === r.id; }).length; }

    function list() {
      v.innerHTML = UI.head('Roles & permissions', 'Granular allowed operations drive the menu and page access of each user', '<button type="button" class="btn btn-primary" data-act="new">+ Create Role</button>') +
        '<div class="alert alert-info">Log out and log in as another user to see the menu change. Frontend permission checks are for demonstration only.</div>' +
        '<div class="card">' + UI.table([
          { h: 'Role', c: function (r) { return '<b>' + E(r.name) + '</b>'; } },
          { h: 'Users', c: function (r) { return count(r); } },
          { h: 'Allowed operations', c: function (r) { return r.permissions.length + ' of ' + allPermKeys().length; } },
          { h: 'Status', c: function (r) { return UI.badge(r.active ? 'Active' : 'Inactive'); } },
          { h: '', c: function (r) {
            return '<div class="actions"><button type="button" class="btn btn-sm" data-act="edit" data-id="' + E(r.id) + '">Edit / Permissions</button>' +
              '<button type="button" class="btn btn-sm ' + (r.active ? 'btn-danger' : '') + '" data-act="toggle" data-id="' + E(r.id) + '">' + (r.active ? 'Deactivate' : 'Reactivate') + '</button></div>';
          } }
        ], DB.d.roles) + '</div>';
    }

    function form(r) {
      var isNew = !r; r = r || { name: '', active: true, permissions: ['dashboard.view'] };
      var groups = permGroups().map(function (g, gi) {
        return '<div class="perm-group"><h4>' + E(g.group) + '<span><button type="button" class="btn btn-sm" data-g="' + gi + '" data-all="1">All</button> <button type="button" class="btn btn-sm" data-g="' + gi + '" data-all="0">None</button></span></h4><div class="perm-list" data-grp="' + gi + '">' +
          g.items.map(function (i) { return F.check('p_' + i[0].replace(/[^a-z0-9]/gi, '_'), i[1], r.permissions.indexOf(i[0]) >= 0, 'data-perm="' + E(i[0]) + '"'); }).join('') + '</div></div>';
      }).join('');
      var body = '<form novalidate><div class="form-grid">' + F.input('rn', 'Role name', r.name, { req: true }) + '<div class="field">' + F.check('ra', 'Active', r.active) + '</div></div>' +
        '<h3 class="mt mb">Allowed operations / menu permissions</h3>' + groups + '</form>';
      UI.modal({
        title: isNew ? 'Create Role' : 'Edit Role - ' + r.name, body: body, wide: true,
        onOpen: function (el) {
          el.addEventListener('click', function (e) {
            var b = e.target.closest('[data-all]'); if (!b) return;
            el.querySelectorAll('[data-grp="' + b.getAttribute('data-g') + '"] input').forEach(function (c) { c.checked = b.getAttribute('data-all') === '1'; });
          });
        },
        buttons: [{ text: 'Cancel' }, { text: isNew ? 'Create Role' : 'Save Role', cls: 'btn-primary', onClick: function (close, el) {
          var name = F.v(el, 'rn');
          if (!name) return UI.formError(el, 'Role name is required.');
          if (DB.d.roles.some(function (x) { return x.name.toLowerCase() === name.toLowerCase() && (isNew || x.id !== r.id); })) return UI.formError(el, 'A role with this name already exists.');
          var perms = [].slice.call(el.querySelectorAll('[data-perm]')).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-perm'); });
          var active = F.v(el, 'ra');
          if (!isNew && r.id === Auth.role().id) {
            if (!active) return UI.formError(el, 'You cannot deactivate your own role.');
            if (perms.indexOf('roles.manage') < 0) return UI.formError(el, 'Keep "Manage roles & permissions" enabled for your own role, otherwise you would lock yourself out.');
          }
          if (!perms.length) return UI.formError(el, 'Select at least one allowed operation.');
          if (isNew) DB.d.roles.push({ id: 'r_' + DB.next('role'), name: name, active: active, permissions: perms });
          else { r.name = name; r.active = active; r.permissions = perms; }
          DB.save(); UI.toast('Role ' + (isNew ? 'created' : 'updated') + '.', 'ok'); list();
        } }]
      });
    }

    UI.actions(v, {
      'new': function () { form(null); },
      edit: function (b) { form(DB.d.roles.find(function (x) { return x.id === b.getAttribute('data-id'); })); },
      toggle: function (b) {
        var r = DB.d.roles.find(function (x) { return x.id === b.getAttribute('data-id'); });
        if (r.id === Auth.role().id) { UI.toast('You cannot deactivate your own role.', 'err'); return; }
        var act = !r.active, n = count(r);
        UI.confirm({ title: act ? 'Reactivate role' : 'Deactivate role', message: (act ? 'Reactivate' : 'Deactivate') + ' role <b>' + E(r.name) + '</b>?' + (!act && n ? ' <br><b>' + n + ' user(s)</b> assigned to this role will not be able to log in.' : ''), ok: act ? 'Reactivate' : 'Deactivate', danger: !act }, function () {
          r.active = act; DB.save(); UI.toast('Role ' + (act ? 'reactivated' : 'deactivated') + '.', 'ok'); list();
        });
      }
    });
    list();
  }
});
