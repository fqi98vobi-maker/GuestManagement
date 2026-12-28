import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { T } from './i18n.js';

const W = {
  en: ['Name', 'Email', 'Password (10+ characters)', 'Add user', 'Delete', 'Confirm delete', 'Owner', 'Staff', 'Enter a name, a valid email and a password of 10+ characters.', 'This email is already in use.'],
  zh: ['姓名', '邮箱', '密码（至少10位）', '添加用户', '删除', '确认删除', '总管理员', '员工', '请输入姓名、有效邮箱和至少10位的密码。', '该邮箱已被使用。'],
};

export function Users({ l, notify }) {
  const w = W[l];
  const [list, setList] = useState([]),
    [msg, setMsg] = useState(''),
    [ask, setAsk] = useState('');
  const load = () => api('/admin/users').then(setList, () => setMsg(w[8]));
  useEffect(() => {
    load();
  }, []);
  async function add(e) {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/admin/users', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setMsg('');
      notify(T[l].userAdded);
      load();
    } catch (err) {
      setMsg(err.status === 409 ? w[9] : w[8]);
    }
  }
  async function remove(id) {
    try {
      await api(`/admin/users/${id}`, { method: 'DELETE' });
      setAsk('');
      await load();
      notify(T[l].userDeleted);
    } catch {
      setMsg(w[8]);
    }
  }
  return (
    <section className="card">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Guesthouse Pro</span>
          <h1>{T[l].users}</h1>
          <p>{T[l].usersSub}</p>
        </div>
      </header>
      <p role="alert">{msg}</p>
      <form className="toolbar user-form" onSubmit={add}>
        {['name', 'email', 'password'].map((k, i) => (
          <label key={k}>
            {w[i]}
            <input name={k} type={k === 'name' ? 'text' : k} required minLength={k === 'password' ? 10 : 1} />
          </label>
        ))}
        <button>{w[3]}</button>
      </form>
      <div className="scroll">
        <table>
          <tbody>
            {list.map((u) => (
              <tr key={u._id}>
                <td>{u.photo ? <img className="avatar" src={u.photo} alt="" /> : <span className="avatar">{u.name[0]}</span>}</td>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.key === 'super' ? w[6] : w[7]}</td>
                <td>
                  {u.key !== 'super' && (
                    <button onClick={() => (ask === u._id ? remove(u._id) : setAsk(u._id))}>
                      {ask === u._id ? w[5] : w[4]}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
