// Money is in integer paise until the JSON boundary.
function calculateSettlements(members = [], expenses = []) {
  const paid = new Map();
  for (const name of members) {
    if (typeof name !== 'string' || !name.trim() || paid.has(name)) throw new RangeError('Invalid or duplicate participant');
    paid.set(name, 0);
  }
  let total = 0;
  for (const {paidBy, amount} of expenses) {
    if (!paid.has(paidBy)) throw new RangeError('Unknown payer');
    const value = Math.round(amount * 100);
    if (!Number.isFinite(amount) || value <= 0 || !Number.isSafeInteger(total + value))
      throw new RangeError('Invalid amount');
    total += value;
    paid.set(paidBy, paid.get(paidBy) + value);
  }
  const n = members.length || 1;
  const balances = members.map((name, i) => {
    const share = Math.floor(total / n) + Number(i < total % n);
    return {name, paid: paid.get(name)/100, share: share/100, balance: (paid.get(name)-share)/100};
  });
  const remaining = balances.map(b => Math.round(b.balance * 100));
  const payments = [];
  while (remaining.length) {
    let lo = 0, hi = 0;
    for (let i = 1; i < remaining.length; i++) {
      if (remaining[i] < remaining[lo]) lo = i;
      if (remaining[i] > remaining[hi]) hi = i;
    }
    if (remaining[lo] >= 0) break;
    const cents = Math.min(-remaining[lo], remaining[hi]);
    remaining[lo] += cents;
    remaining[hi] -= cents;
    payments.push({from:members[lo], to:members[hi], amount:cents/100});
  }
  return {total:total/100, share:Math.round(total/n)/100, balances, payments};
}
module.exports = {calculateSettlements};
