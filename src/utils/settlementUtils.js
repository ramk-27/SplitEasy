
export function calculateSettlements(members = [], expenses = []) {
  const balances = {};

  members.forEach((member) => {
    balances[member] = 0;
  });

  expenses.forEach((expense) => {
    const amount = Math.round(Number(expense.amount) * 100);

    if (!Number.isFinite(amount) || amount <= 0) return;
    if (members.length === 0) return;
    if (!(expense.paidBy in balances)) return;

    const share = Math.floor(amount / members.length);
    const remainder = amount % members.length;

    balances[expense.paidBy] += amount;

    members.forEach((member, index) => {
      balances[member] -=
        share + (index < remainder ? 1 : 0);
    });
  });

  const debtors = members
    .filter((member) => balances[member] < 0)
    .map((member) => ({
      name: member,
      amount: -balances[member]
    }));

  const creditors = members
    .filter((member) => balances[member] > 0)
    .map((member) => ({
      name: member,
      amount: balances[member]
    }));

  const settlements = [];

  let debtorIndex = 0;
  let creditorIndex = 0;

  while (
    debtorIndex < debtors.length &&
    creditorIndex < creditors.length
  ) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const amount = Math.min(
      debtor.amount,
      creditor.amount
    );

    settlements.push({
      id: `${encodeURIComponent(debtor.name)}-${encodeURIComponent(creditor.name)}-${amount}`,
      from: debtor.name,
      to: creditor.name,
      amount
    });

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0) debtorIndex++;
    if (creditor.amount === 0) creditorIndex++;
  }

  return settlements;
}
