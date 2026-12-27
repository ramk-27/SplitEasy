const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export async function api(path, method = 'GET', body) {
  const token = sessionStorage.getItem('split-token');
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(base+'/api'+path,{method,headers,body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
  } catch {
    throw new Error('Cannot reach SplitEasy. Check the server and your connection.');
  }
  if (response.status === 401 && token && token === sessionStorage.getItem('split-token')) {
    sessionStorage.removeItem('split-token');
    window.dispatchEvent(new Event('session-ended'));
  }
  const data = await response.json().catch(()=>null);
  if (!response.ok || !data) throw new Error(data?.message || 'Unable to complete request. Try again.');
  return data;
}
