import { escapeHtml as esc } from './message-format.js';

export async function projectMembers({root, api, token, projectId, active}) {
  root.innerHTML = '<section class="card"><h3>Project members</h3><p role="status">Loading members…</p></section>';
  const [state] = await api().customerProjectMembers(token(), projectId);
  if (!active()) return;
  if (!state) {
    root.innerHTML = '<section class="card"><h3>Project members</h3><p role="status">Members are unavailable. Reload to retry.</p></section>';
    return;
  }
  let members = state.members.slice();
  let searchGeneration = 0;
  let timer;
  root.innerHTML = `<section class="card"><h3>Project members</h3><p>Selected colleagues can read and handle this project's tickets. Their Hub account must have Desk access. Desk administrators manage membership and retain access to every project.</p><ul data-members></ul><label for="cpMemberSearch">Find a colleague</label><input id="cpMemberSearch" type="search" autocomplete="off" placeholder="Name or email"><div data-results></div><button type="button" data-save-members>Save members</button><p data-member-status role="status"></p></section>`;
  const status = text => { root.querySelector('[data-member-status]').textContent = text; };
  function paint() {
    root.querySelector('[data-members]').innerHTML = members.map((person, index) => `<li>${esc(person.displayName || person.email)} <span class="kv">${esc(person.email)}${person.active ? '' : ' · Access unavailable'}</span> <button type="button" data-remove-member="${index}" aria-label="Remove ${esc(person.displayName || person.email)}">Remove</button></li>`).join('') || '<li>No individually selected members.</li>';
    root.querySelectorAll('[data-remove-member]').forEach(button => {
      button.onclick = () => { members.splice(Number(button.dataset.removeMember), 1); paint(); };
    });
  }
  paint();
  root.querySelector('#cpMemberSearch').oninput = event => {
    clearTimeout(timer);
    const query = event.target.value.trim();
    const request = ++searchGeneration;
    root.querySelector('[data-results]').replaceChildren();
    if (query.length < 2) return;
    timer = setTimeout(async () => {
      try {
        const people = await api().directory(token(), query);
        if (!active() || request !== searchGeneration) return;
        const choices = people.filter(person => !members.some(member => member.email === person.email));
        const results = root.querySelector('[data-results]');
        results.innerHTML = choices.map((person, index) => `<button type="button" data-add-member="${index}">${esc(person.displayName)} · ${esc(person.email)}</button>`).join('') || '<p>No matching colleagues.</p>';
        results.querySelectorAll('[data-add-member]').forEach(button => {
          button.onclick = () => {
            if (members.length >= 100) { status('Choose up to 100 project members.'); return; }
            members.push({...choices[Number(button.dataset.addMember)], active: true});
            searchGeneration++;
            results.replaceChildren();
            root.querySelector('#cpMemberSearch').value = '';
            paint();
          };
        });
      } catch { if (active() && request === searchGeneration) status('Could not search colleagues. Try again.'); }
    }, 250);
  };
  root.querySelector('[data-save-members]').onclick = async event => {
    const button = event.currentTarget;
    clearTimeout(timer);
    searchGeneration++;
    root.querySelector('[data-results]').replaceChildren();
    const controls = [...root.querySelectorAll('button, input')];
    controls.forEach(control => { control.disabled = true; });
    status('Saving…');
    try {
      const result = await api().saveCustomerProjectMembers(token(), projectId, state.revision, members.map(person => person.email));
      if (!active()) return;
      if (!result.ok) { status(result.detail); return; }
      await projectMembers({root, api, token, projectId, active});
      if (active()) {
        status('Members saved.');
        root.querySelector('[data-save-members]').focus();
      }
    } catch { if (active()) status('Could not confirm the save. Reload to check membership before retrying.'); }
    finally { if (button.isConnected) controls.forEach(control => { control.disabled = false; }); }
  };
}
