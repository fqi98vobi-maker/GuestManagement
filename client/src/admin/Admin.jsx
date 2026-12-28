import { useCallback, useEffect, useRef, useState } from 'react';
import { api, upload, url } from '../api.js';
import { uid } from '../utils.js';
import { Dashboard } from './Dashboard.jsx';
import { Records } from './Records.jsx';
import { LocationPicker } from './LocationPicker.jsx';
import { Users } from './Users.jsx';
import Photo from '../components/Photo.jsx';
import ImageDropzone from '../components/ImageDropzone.jsx';
import { Settings } from './Settings.jsx';

const T = {
  en: {
    login: 'Sign in',
    email: 'Email',
    pw: 'Password',
    cur: 'Current password',
    next: 'New password (10+)',
    change: 'Change password',
    out: 'Sign out',
    pendingCount: (count) => `${count} registrations awaiting review`,
    add: 'Add guesthouse',
    save: 'Save',
    del: 'Delete',
    cancel: 'Cancel',
    sure: 'Confirm delete',
    err: 'Request failed. Check your input.',
    has: 'This guesthouse has registrations and cannot be deleted.',
    name: 'Name',
    summary: 'Summary',
    description: 'Description',
    guide: 'Stay information',
    address: 'Address',
    lat: 'Latitude',
    lng: 'Longitude',
    cover: 'Cover photo',
    fac: 'Facility',
    amen: 'Amenity',
    photos: 'Photos',
    imageHint: 'Drag and drop an image, or choose a JPG, PNG, or WEBP file.',
    chooseImage: 'Choose image',
    dropImage: 'Drop image to upload',
    imageBusy: 'Processing image…',
    plus: 'Add',
    ok: 'Saved',
    deleted: 'Guesthouse deleted.',
    dismiss: 'Dismiss notification',
  },
  zh: {
    login: '登录',
    email: '邮箱',
    pw: '密码',
    cur: '当前密码',
    next: '新密码（至少10位）',
    change: '修改密码',
    out: '退出登录',
    pendingCount: (count) => `${count}条登记待审核`,
    add: '添加民宿',
    save: '保存',
    del: '删除',
    cancel: '取消',
    sure: '确认删除',
    err: '请求失败，请检查输入内容。',
    has: '该民宿已有登记记录，无法删除。',
    name: '名称',
    summary: '简介',
    description: '详细说明',
    guide: '住宿须知',
    address: '地址',
    lat: '纬度',
    lng: '经度',
    cover: '封面照片',
    fac: '设施',
    amen: '便利设施',
    photos: '照片',
    imageHint: '拖放图片到此处，或选择 JPG、PNG、WEBP 文件。',
    chooseImage: '选择图片',
    dropImage: '松开鼠标以上传图片',
    imageBusy: '正在处理图片…',
    plus: '添加',
    ok: '已保存',
    deleted: '民宿已删除。',
    dismiss: '关闭通知',
  },
};
const two = () => ({ en: '', zh: '' });
const empty = () => ({
  name: two(),
  summary: two(),
  description: two(),
  guide: two(),
  address: '',
  lat: '',
  lng: '',
  coverPhoto: '',
  facilities: [],
  amenities: [],
});

function Two({ label, v = two(), set, area, required }) {
  const Tag = area ? 'textarea' : 'input';
  return (
    <div className="grid">
      {['en', 'zh'].map((l) => (
        <label key={l}>
          {label} ({l})
          <Tag
            required={required && l === 'en'}
            value={v[l]}
            onChange={(e) => set({ ...v, [l]: e.target.value })}
          />
        </label>
      ))}
    </div>
  );
}

function Editor({ start, t, done }) {
  const [g, setG] = useState(start),
    [msg, setMsg] = useState(''),
    [busy, setBusy] = useState(false);
  const put = (k, v) => setG((o) => ({ ...o, [k]: v }));
  const item = (k, i, fn) => setG((o) => ({ ...o, [k]: o[k].map((x, j) => (j === i ? fn(x) : x)) }));
  const drop = (k, i) =>
    put(
      k,
      g[k].filter((_, j) => j !== i),
    );
  const pick = async (file, apply) => {
    if (!file) return;
    setBusy(true);
    try {
      apply(await upload(file));
      setMsg('');
    } catch {
      setMsg(t.err);
    }
    setBusy(false);
  };
  const file = (label, apply, preview, onRemove) => (
    <ImageDropzone
      label={label}
      hint={t.imageHint}
      chooseLabel={t.chooseImage}
      dropLabel={t.dropImage}
      busyLabel={t.imageBusy}
      removeLabel={t.del}
      preview={preview}
      previewShape="wide"
      disabled={busy}
      onFile={(image) => pick(image, apply)}
      onRemove={onRemove}
      onError={() => setMsg(t.err)}
    />
  );
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        ...g,
        lat: g.lat === '' || g.lat == null ? null : Number(g.lat),
        lng: g.lng === '' || g.lng == null ? null : Number(g.lng),
      };
      await api(g._id ? `/admin/guesthouses/${g._id}` : '/admin/guesthouses', {
        method: g._id ? 'PUT' : 'POST',
        body,
      });
      done(true);
    } catch {
      setMsg(t.err);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save}>
      <header className="page-heading editor-heading">
        <div>
          <span className="eyebrow">Guesthouse Pro</span>
          <h1>{g._id ? (t.name === 'Name' ? 'Edit guesthouse' : '编辑民宿') : t.add}</h1>
          <p>{t.name === 'Name' ? 'Keep property details and availability up to date.' : '更新房源信息和可入住日期。'}</p>
        </div>
      </header>
      {['name', 'summary', 'description', 'guide'].map((k) => (
        <Two
          key={k}
          label={t[k]}
          v={g[k]}
          set={(v) => put(k, v)}
          area={k === 'description' || k === 'guide'}
          required={k === 'name'}
        />
      ))}
      <div className="grid">
        {['lat', 'lng'].map((k) => (
          <label key={k}>
            {t[k]}
            <input type="number" step="any" value={g[k] ?? ''} onChange={(e) => put(k, e.target.value)} />
          </label>
        ))}
      </div>
      <LocationPicker g={g} put={put} zh={t.name !== 'Name'} addressLabel={t.address} />
      <div className="grid">
        {[
          ['price', 'number', 'Price per guest per night (₩)', '每人每晚价格(₩)'],
          ['weekendPrice', 'number', 'Fri/Sat price (₩)', '周五、周六价格(₩)'],
          ['capacity', 'number', 'Max guests per night', '每晚接待人数'],
          ['openFrom', 'date', 'Open from', '开始营业日期'],
          ['openTo', 'date', 'Open until', '结束营业日期'],
        ].map(([k, type, en, zh]) => (
          <label key={k}>
            {t.name === 'Name' ? en : zh}
            <input type={type} min="0" value={g[k] ?? ''} onChange={(e) => put(k, e.target.value)} />
          </label>
        ))}
        <label>
          {t.name === 'Name' ? 'Stop taking registrations' : '暂停接受登记'}
          <input type="checkbox" checked={!!g.closed} onChange={(e) => put('closed', e.target.checked)} />
        </label>
      </div>
      {file(
        t.cover,
        (p) => put('coverPhoto', p),
        url(g.coverPhoto),
        () => put('coverPhoto', ''),
      )}
      {g.facilities.map((f, i) => (
        <fieldset key={f._id || f.key}>
          <legend>
            {t.fac} {i + 1}
          </legend>
          <Two label={t.name} v={f.name} set={(v) => item('facilities', i, (x) => ({ ...x, name: v }))} />
          <Two
            label={t.description}
            v={f.description}
            set={(v) => item('facilities', i, (x) => ({ ...x, description: v }))}
            area
          />
          {file(t.photos, (p) => item('facilities', i, (x) => ({ ...x, photos: [...x.photos, p] })))}
          <div className="admin-photo-grid">
            {f.photos.map((p) => (
              <figure key={p}>
                <img src={url(p)} alt="" />
                <button
                  type="button"
                  aria-label={t.del}
                  onClick={() =>
                    item('facilities', i, (x) => ({ ...x, photos: x.photos.filter((y) => y !== p) }))
                  }
                >
                  ×
                </button>
              </figure>
            ))}
          </div>
          <p>
            <button type="button" onClick={() => drop('facilities', i)}>
              {t.del}
            </button>
          </p>
        </fieldset>
      ))}
      {g.amenities.map((a, i) => (
        <div key={i}>
          <Two label={t.amen} v={a} set={(v) => item('amenities', i, (x) => ({ ...x, ...v }))} />
          <button type="button" onClick={() => drop('amenities', i)}>
            {t.del}
          </button>
        </div>
      ))}
      <p>
        <button
          type="button"
          onClick={() =>
            put('facilities', [
              ...g.facilities,
              { key: uid(), name: two(), description: two(), photos: [] },
            ])
          }
        >
          {t.plus}: {t.fac}
        </button>{' '}
        <button type="button" onClick={() => put('amenities', [...g.amenities, two()])}>
          {t.plus}: {t.amen}
        </button>
      </p>
      <p role="alert">{msg}</p>
      <button disabled={busy}>{t.save}</button>{' '}
      <button type="button" onClick={done}>
        {t.cancel}
      </button>
    </form>
  );
}

export default function Admin({ l, toggle }) {
  const t = T[l];
  const [me, setMe] = useState(),
    [list, setList] = useState([]),
    [theme, setTheme] = useState(() =>
      localStorage.getItem('guesthouse-admin-theme') === 'dark' ? 'dark' : 'light',
    ),
    [pendingCount, setPendingCount] = useState(0),
    [edit, setEdit] = useState(null),
    [msg, setMsg] = useState(''),
    [toast, setToast] = useState(null),
    [ask, setAsk] = useState(''),
    [tab, setTab] = useState('dash');
  const accountMenuRef = useRef(null);
  const load = () => api('/guesthouses').then(setList);
  const refreshPendingCount = useCallback(
    (isActive = () => true) =>
      api('/admin/registrations/pending-count').then(
        ({ count }) => {
          if (isActive()) setPendingCount(count);
        },
        () => {
          if (isActive()) setMsg(t.err);
        },
      ),
    [t.err],
  );
  useEffect(() => {
    api('/admin/auth/me').then(setMe, () => setMe(null));
    load();
  }, []);
  useEffect(() => {
    if (!me) return;
    let active = true;
    const refresh = () => refreshPendingCount(() => active);
    refresh();
    const timer = setInterval(refresh, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [!!me, l, refreshPendingCount]);
  useEffect(() => {
    localStorage.setItem('guesthouse-admin-theme', theme);
  }, [theme]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const closeOutside = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) accountMenuRef.current?.removeAttribute('open');
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && accountMenuRef.current?.open) {
        accountMenuRef.current.open = false;
        accountMenuRef.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);
  useEffect(() => {
    // 30분 미활동 로그아웃, 활동 중에는 서버 세션 연장
    if (!me) return;
    let timer,
      last = Date.now();
    const out = () => api('/admin/auth/logout', { method: 'POST' }).finally(() => setMe(null));
    const act = () => {
      clearTimeout(timer);
      timer = setTimeout(out, 30 * 60_000);
      if (Date.now() - last > 60_000) {
        last = Date.now();
        api('/admin/auth/me').catch((e) => e.status === 401 && setMe(null));
      }
    };
    const events = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((n) => addEventListener(n, act));
    act();
    return () => {
      clearTimeout(timer);
      events.forEach((n) => removeEventListener(n, act));
    };
  }, [!!me]);

  useEffect(() => {
    const expire = () => {
      setMe(null);
      setEdit(null);
    };
    addEventListener('unauthorized', expire);
    return () => removeEventListener('unauthorized', expire);
  }, []);

  const submit = (fn) => async (e) => {
    e.preventDefault();
    const form = e.target,
      data = Object.fromEntries(new FormData(form));
    try {
      await fn(data);
      form.reset();
    } catch (e) {
      const zh = l === 'zh';
      setMsg(
        e.message === 'BAD_CREDENTIALS'
          ? zh ? '邮箱或密码错误。' : 'Wrong email or password.'
          : e.message === 'BAD_CURRENT_PASSWORD'
            ? zh ? '当前密码错误。' : 'Wrong current password.'
            : e.status === 429
              ? zh ? '尝试次数过多，请稍后再试。' : 'Too many attempts. Try later.'
              : t.err,
      );
    }
  };
  const notify = (message, type = 'success') => setToast({ message, type });
  const input = (name, label, type = 'password') => (
    <label>
      {label}
      <input name={name} type={type} required />
    </label>
  );
  async function remove(id) {
    try {
      await api(`/admin/guesthouses/${id}`, { method: 'DELETE' });
      await load();
      setMsg('');
      notify(t.deleted);
    } catch (e) {
      setMsg(e.status === 409 ? t.has : t.err);
    }
    setAsk('');
  }

  if (me === undefined) return null;
  return (
    <div className={`admin${theme === 'dark' ? ' admin-dark' : ''}`}>
      <main className={me ? 'app' : 'auth'}>
        <nav className="top" aria-label={me ? (l === 'en' ? 'Account' : '账户') : undefined}>
          {!me && <h1>{l === 'en' ? 'Guesthouse management' : '民宿经营管理'}</h1>}
          <button onClick={toggle}>{l === 'en' ? '中文' : 'English'}</button>
          {me && (
            <details ref={accountMenuRef} className="account-menu">
              <summary>
                {me.photo ? <img className="avatar" src={me.photo} alt="" /> : <span className="avatar">{me.name[0]}</span>}
                <span>{me.name}</span>
              </summary>
              <div className="account-menu-panel">
                <p className="account-menu-email">{me.email}</p>
                <label>
                  {t.name}
                  <input value={me.name} maxLength="100" onChange={(e) => setMe({ ...me, name: e.target.value })} />
                </label>
                <Photo
                  label={t.photos}
                  remove={t.del}
                  value={me.photo}
                  hint={t.imageHint}
                  chooseLabel={t.chooseImage}
                  dropLabel={t.dropImage}
                  busyLabel={t.imageBusy}
                  set={(photo) => setMe((o) => ({ ...o, photo }))}
                  onError={() => setMsg(t.err)}
                />
                <button
                  type="button"
                  onClick={() =>
                    api('/admin/auth/profile', { method: 'PUT', body: me }).then(
                      (x) => {
                        setMe(x);
                        setMsg('');
                        notify(t.ok);
                      },
                      () => setMsg(t.err),
                    )
                  }
                >
                  {t.save}
                </button>
                <form
                  onSubmit={submit(async (d) => {
                    await api('/admin/auth/password', { method: 'PUT', body: d });
                    setMsg('');
                    notify(t.ok);
                  })}
                >
                  {input('current', t.cur)}
                  {input('next', t.next)}
                  <button>{t.change}</button>
                </form>
                <button
                  type="button"
                  onClick={() =>
                    api('/admin/auth/logout', { method: 'POST' }).then(() => {
                      setMe(null);
                      setEdit(null);
                    })
                  }
                >
                  {t.out}
                </button>
              </div>
            </details>
          )}
        </nav>
        <p role="alert">{msg}</p>
        {toast && (
          <div
            className={`admin-toast ${toast.type}`}
            role={toast.type === 'error' ? 'alert' : 'status'}
            aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
          >
            <span>{toast.message}</span>
            <button type="button" aria-label={t.dismiss} onClick={() => setToast(null)}>
              ×
            </button>
          </div>
        )}
        {!me ? (
          <form
            onSubmit={submit(async (d) => {
              setMe(await api('/admin/auth/login', { method: 'POST', body: d }));
              setMsg('');
            })}
          >
            {input('email', t.email, 'email')}
            {input('password', t.pw)}
            <button>{t.login}</button>
          </form>
        ) : edit ? (
          <Editor
            start={edit}
            t={t}
            done={(saved = false) => {
              setEdit(null);
              load();
              if (saved) notify(t.ok);
            }}
          />
        ) : (
          <>
            <nav className="side" aria-label={l === 'en' ? 'Admin sections' : '管理菜单'}>
              <b className="brand">{l === 'en' ? 'Guesthouse ERP' : '民宿经营管理'}</b>
              {[
                ['dash', 'Dashboard', '仪表盘'],
                ['regs', 'Registrations', '登记记录'],
                ['guests', 'Guests', '住客'],
                ['houses', 'Guesthouses', '民宿'],
                ...(me.owner
                  ? [
                      ['users', 'Users', '用户管理'],
                      ['settings', 'Settings', '设置'],
                    ]
                  : []),
              ].map(([k, en, zh]) => (
                <button key={k} aria-pressed={tab === k} onClick={() => {
                  setTab(k);
                  setMsg('');
                }}>
                  {l === 'en' ? en : zh}
                  {k === 'regs' && pendingCount > 0 && (
                    <span className="pending-count" aria-label={t.pendingCount(pendingCount)}>
                      {pendingCount > 99 ? '99+' : pendingCount}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            {tab === 'dash' && <Dashboard l={l} list={list} />}
            {(tab === 'regs' || tab === 'guests') && (
                <Records
                  key={tab}
                  l={l}
                  list={list}
                  guests={tab === 'guests'}
                  notify={notify}
                  refreshPendingCount={refreshPendingCount}
                />
            )}
            {tab === 'settings' && me.owner && <Settings l={l} theme={theme} setTheme={setTheme} notify={notify} />}
            {tab === 'users' && me.owner && <Users l={l} notify={notify} />}
            {tab === 'houses' && (
              <section className="guesthouse-view">
                <header className="page-heading">
                  <div>
                    <span className="eyebrow">Guesthouse Pro</span>
                    <h1>{l === 'en' ? 'Guesthouses' : '民宿管理'}</h1>
                    <p>{l === 'en' ? 'Manage property details, photos, pricing, and availability.' : '管理房源信息、照片、价格和可入住日期。'}</p>
                  </div>
                  <button onClick={() => setEdit(empty())}>{t.add}</button>
                </header>
                <div className="cards property-grid">
                  {list.map((g) => (
                    <article className="property-card" key={g._id}>
                      <img
                        className="admin-cover"
                        src={g.coverPhoto ? url(g.coverPhoto) : '/stay-visuals/stay.svg'}
                        alt={g.coverPhoto ? (g.name[l] || g.name.en) : ''}
                      />
                      <div className="property-copy">
                      <span className={`badge ${g.status || 'open'}`}>{l === 'en' ? (g.status === 'closed' ? 'Closed' : g.status === 'ended' ? 'Season ended' : g.status === 'full' ? 'Full' : 'Accepting') : (g.status === 'closed' ? '暂停登记' : g.status === 'ended' ? '营业结束' : g.status === 'full' ? '已满' : '可登记')}</span>
                      <h2>{g.name[l] || g.name.en}</h2>
                      <p>{g.summary?.[l] || g.summary?.en || g.address}</p>
                      <div className="property-meta">
                        <span>{g.price ? `₩${g.price.toLocaleString()}` : (l === 'en' ? 'Price on request' : '价格请咨询')}</span>
                        <span>{g.capacity ? `${g.capacity} ${l === 'en' ? 'guests / night' : '人 / 晚'}` : (l === 'en' ? 'No capacity limit' : '人数不限')}</span>
                      </div>
                      <div className="property-actions">
                        <button className="button-secondary" onClick={() => setEdit({ ...empty(), ...g })}>
                          {t.save === 'Save' ? 'Edit details' : '编辑详情'}
                        </button>
                        <button className="button-quiet danger" onClick={() => (ask === g._id ? remove(g._id) : setAsk(g._id))}>
                          {ask === g._id ? t.sure : t.del}
                        </button>
                      </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
