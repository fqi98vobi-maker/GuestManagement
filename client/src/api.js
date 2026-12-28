export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && data?.error === 'UNAUTHORIZED') dispatchEvent(new Event('unauthorized'));
  if (!res.ok) throw Object.assign(new Error(data?.error || 'ERROR'), { status: res.status });
  return data;
}

const photoReplacements = {
  '049a8afd-c7b7-4a3c-9469-84a972e38cc7.png': '/stay-visuals/kitchen.svg',
  '4f2d23fe-b6e0-46ca-831a-8a4ca3d17505.png': '/stay-visuals/lounge.svg',
  '53043876-ba42-4530-b78f-3d12b89360bb.png': '/stay-visuals/bedroom.svg',
  '5556b056-4166-4eda-ad2e-2dc4038648f1.png': '/stay-visuals/mountain.svg',
  '7387c8a1-aaf6-4584-b038-9089b7720c48.png': '/stay-visuals/hanok.svg',
  'eadb0f0f-4a07-47df-9ba5-ddf23ed89046.png': '/stay-visuals/coastal.svg',
  '77e6a76b-fe2c-431d-96eb-62d27f59dc12.png': '/stay-visuals/stay.svg',
};

export const url = (p) => {
  if (!p?.startsWith('/uploads/')) return p;
  const file = p.slice('/uploads/'.length);
  const sample = /^sample-(hanok|sea|mountain)(?:-(room|kitchen|lounge))?\.jpg$/.exec(file);
  if (sample) {
    const visual = { room: 'bedroom', kitchen: 'kitchen', lounge: 'lounge' }[sample[2]] || {
      hanok: 'hanok',
      sea: 'coastal',
      mountain: 'mountain',
    }[sample[1]];
    return `/stay-visuals/${visual}.svg`;
  }
  return photoReplacements[file] || import.meta.env.VITE_API_URL + p;
};

export async function upload(file) {
  const body = new FormData();
  body.append('photo', file);
  const res = await fetch(`${import.meta.env.VITE_API_URL}/api/admin/uploads`, {
    method: 'POST',
    credentials: 'include',
    body,
  });
  if (!res.ok) throw Object.assign(new Error('UPLOAD'), { status: res.status });
  return (await res.json()).path;
}
