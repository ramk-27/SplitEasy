import React, {useEffect,useState} from 'react';
import Dashboard from './Dashboard';
import {api} from './api';

export default function App(){
  const [token,setToken] = useState(sessionStorage.getItem('split-token'));
  const [register,setRegister] = useState(false);
  const [groups,setGroups] = useState([]);
  const [invites,setInvites] = useState([]);
  const [group,setGroup] = useState(null);
  const [busy,setBusy] = useState(Boolean(token));
  const [error,setError] = useState('');
  function logout(){
    sessionStorage.removeItem('split-token');
    setGroup(null);setGroups([]);setInvites([]);setToken(null);setError('');setRegister(false);
    window.history.replaceState(null,'',location.pathname);
  }
  useEffect(()=>{
    function expire(){logout();setError('Session expired. Please sign in again.')}
    if (!token) return;
    let timer;
    try {
      const payload=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      timer=setTimeout(expire,Math.max(0,payload.exp*1000-Date.now()));
    } catch {expire();return}
    window.addEventListener('session-ended',expire);
    return ()=>{clearTimeout(timer);window.removeEventListener('session-ended',expire)};
  },[token]);
  async function run(fn){
    setBusy(true);setError('');
    try {await fn()} catch(e){setError(e.message)} finally {setBusy(false)}
  }
  async function refresh(){
    const current = sessionStorage.getItem('split-token');
    const [g,i]=await Promise.all([api('/groups'),api('/invitations')]);
    if(current===sessionStorage.getItem('split-token')){setGroups(g);setInvites(i)}
  }
  useEffect(()=>{if(token) run(refresh)},[token]);
  function signIn(e){
    e.preventDefault();
    const input=Object.fromEntries(new FormData(e.currentTarget));
    run(async()=>{
      const data=await api(register?'/auth/register':'/auth/login','POST',input);
      sessionStorage.setItem('split-token',data.token);setToken(data.token);
    });
  }
  function create(e){
    e.preventDefault();
    const name=new FormData(e.currentTarget).get('name');
    run(async()=>{
      const {group:g}=await api('/groups','POST',{name});
      setGroup(g);
    });
  }
  function back(){
    setGroup(null);window.history.replaceState(null,'',location.pathname);window.scrollTo(0,0);run(refresh);
  }
  if(token && group) return <Dashboard key={group._id} group={group} back={back} logout={logout}/>;
  return <main className="entry"><section className="entry-panel">
    <div className="entry-top"><strong>₹ &nbsp; SplitEasy</strong>{token && <button onClick={logout}>Sign out</button>}</div>
    {!token ? <>
      <h1>{register?'Create your account':'Welcome back'}</h1>
      <p>{register?'Start a group and split your first expense.':'Sign in to manage your shared expenses.'}</p>
      <form key={String(register)} onSubmit={signIn}>
        {register && <label>Display name<input required name="name" maxLength={100} autoComplete="name"/></label>}
        <label>Email<input type="email" name="email" required autoComplete="email"/></label>
        <label>Password<input type="password" name="password" required minLength={register?8:1} autoComplete={register?'new-password':'current-password'}/></label>
        <button disabled={busy}>{busy?'Please wait…':register?'Create account':'Sign in'}</button>
      </form>
      <button className="text-action" disabled={busy} onClick={()=>{setRegister(!register);setError('')}}>{register?'Already registered? Sign in':'Create an account'}</button>
    </>:<>
      <h1>My groups</h1>
      <form onSubmit={create}><label>New group name<input name="name" required maxLength={100} placeholder="Goa trip"/></label>
      <button disabled={busy}>Create group</button></form>
      {busy ? <p role="status">Loading…</p> : <>
        {groups.map(g=><button className="group-choice" key={g._id} onClick={()=>{setGroup(g);window.scrollTo(0,0)}}>{g.name} <span>Open →</span></button>)}
        {invites.map(i=><div className="invite-row" key={i._id}><p>{i.invitedBy?.name} invited you to {i.group?.name}</p>
          {['accept','reject'].map(action=><button key={action} onClick={()=>run(async()=>{await api('/invitations/'+i._id+'/'+action,'PATCH');await refresh()})}>{action}</button>)}</div>)}
        <button className="text-action" onClick={()=>run(refresh)}>Refresh groups and invitations</button>
      </>}
    </>}
    {error && <p role="alert">{error}</p>}
  </section></main>
}
