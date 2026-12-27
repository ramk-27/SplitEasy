
import React from "react";

function MemberBalances({ rows }) {
  const members = rows.map(row=>row.name);
  const balances = Object.fromEntries(rows.map(row=>[row.name,row.balance]));

  const formatAmount = (amount) =>
    (Math.abs(amount)).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2
    });

  return (
    <section className="balance-section">

      <h2>Member Balances</h2>

      <p className="balance-subtitle">
        See who owes money and who should receive money.
      </p>

      <div className="balance-list">

        {members.length === 0 ? (
          <p>No members available.</p>
        ) : (

          members.map((member) => {

            const balance = balances[member];

            return (
              <div className="balance-card" key={member}>

                <div className="balance-member">

                  <div className="balance-avatar">
                    {member.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3>{member}</h3>

                    <p>
                      {balance > 0
                        ? "Gets back"
                        : balance < 0
                        ? "Owes"
                        : "Settled"}
                    </p>
                  </div>

                </div>

                <strong className={
                  balance > 0
                    ? "balance-positive"
                    : balance < 0
                    ? "balance-negative"
                    : "balance-zero"
                }>
                  {balance > 0 ? "+" : balance < 0 ? "-" : ""}
                  {formatAmount(balance)}
                </strong>

              </div>
            );
          })
        )}

      </div>
    </section>
  );
}

export default MemberBalances;
