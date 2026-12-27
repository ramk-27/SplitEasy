import React,{useState} from 'react';
export default function GroupMembers({ledger,change,busy,admin}){
  const [notice,setNotice]=useState('');
  async function submit(e){
    e.preventDefault();
    const form=e.currentTarget;
    const invite=form.elements.contact.type==='email';
    const value=form.elements.contact.value.trim();
    setNotice('');
    if(await change(invite?'/invitations':'/participants','POST',invite?{email:value}:{name:value})){
      form.reset();setNotice(invite?'Invitation sent. Ask them to refresh My groups.':'Member added.');
    }
  }
  return <section className="members-section">
    <h2>Group members ({ledger.people.length})</h2>
    <p className="members-subtitle">All expenses are split across the current list. Adding or archiving people recalculates past shares.</p>
    {admin && <>
      <form className="add-member" onSubmit={submit}><input name="contact" required maxLength={100} placeholder="Enter member name" aria-label="Manual member name"/><button disabled={busy}>Add member</button></form>
      <form className="add-member" onSubmit={submit}><input name="contact" required type="email" placeholder="Registered account email" aria-label="Registered account email"/><button disabled={busy}>Invite to group</button></form>
    </>}
    <p role="status">{notice}</p>
    <div className="members-list">{ledger.people.map(p=><div className="member-card" key={p.name}>
      <div className="avatar avatar-green">{p.name[0].toUpperCase()}</div>
      <div className="member-info"><strong>{p.name}</strong><span>{p.type==='historical'?'Previous payer · edit expenses to reassign':p.type}</span></div>
      {admin && p.type==='manual' && <button className="mini" disabled={busy || ledger.expenses.some(e=>e.paidBy===p.name)} title="Reassign their expenses before archiving" onClick={()=>window.confirm('Archive '+p.name+' and recalculate shares?')&&change('/participants/'+p.id+'/archive','PATCH')}>Archive</button>}
    </div>)}</div>
    {admin && ledger.archived.map(p=><button className="mini" disabled={busy} key={p.id} onClick={()=>change('/participants/'+p.id+'/restore','PATCH')}>Restore {p.name}</button>)}
  </section>
}
