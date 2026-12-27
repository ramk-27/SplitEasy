const Participant = require('../models/Participant');
const Expense = require('../models/Expense');
const {calculateSettlements} = require('./settlements');

async function groupLedger(group) {
  const [participants,expenses] = await Promise.all([
    Participant.find({group:group._id,type:'manual'}).sort({_id:1}).lean(),
    Expense.find({group:group._id}).sort({createdAt:-1,_id:-1}).lean()
  ]);
  const names = new Set();
  const people = [];
  function add(name, type, id) {
    let label = name, index = 2;
    while (names.has(label)) label = name + ' (' + index++ + ')';
    names.add(label);
    people.push({name:label,type,id});
  }
  for (const m of group.members) if (m.user) add(m.user.name,'registered',m.user._id);
  for (const p of participants) if (p.isActive) add(p.name,'manual',p._id);
  // Preserve historical payer labels until the user explicitly reassigns them.
  for (const e of expenses) if (!names.has(e.paidBy)) add(e.paidBy,'historical',null);
  return {...calculateSettlements([...names],expenses),people,expenses,
    archived:participants.filter(p=>!p.isActive).map(p=>({name:p.name,id:p._id}))};
}
module.exports = groupLedger;
