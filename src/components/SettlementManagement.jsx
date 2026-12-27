
import React from "react";


function SettlementManagement({
  settlements, share, members = [],
  expenses = [],
  paidSettlements = [],
  setPaidSettlements
}) {

  const formatAmount = (amount) =>
    (amount).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2
    });

  // Mark settlement as paid
  const markAsPaid = (id) => {
    setPaidSettlements((previous) =>
      previous.includes(id) ? previous : [...previous, id]
    );
  };

  // Move completed settlement back to pending
  const markAsPending = (id) => {
    setPaidSettlements((previous) =>
      previous.filter((settlementId) => settlementId !== id)
    );
  };

  const pending = settlements.filter(
    (item) => !paidSettlements.includes(item.id)
  );

  const completed = settlements.filter(
    (item) => paidSettlements.includes(item.id)
  );

  return (
    <section className="settlement-section">

      <h2>Settle Up</h2>

      <p className="settlement-subtitle">
        Average share ₹{share.toFixed(2)}. Paid marks are private reminders and reset when group data reloads.
      </p>

      <div className="settlement-summary">

        <div className="settlement-summary-card">
          <h3>{pending.length}</h3>
          <p>Pending Settlements</p>
        </div>

        <div className="settlement-summary-card">
          <h3>{completed.length}</h3>
          <p>Marked paid</p>
        </div>

      </div>

      <h3 className="settlement-heading">
        Pending Payments
      </h3>

      {pending.length === 0 ? (

        <p className="no-settlements">
          All settled!
        </p>

      ) : (

        pending.map((item) => (

          <div className="settlement-card" key={item.id}>

            <div className="settlement-details">
              <strong>{item.from}</strong>
              <span> pays </span>
              <strong>{item.to}</strong>
              <h3>{formatAmount(item.amount)}</h3>
            </div>

            <button
              className="paid-button"
              onClick={() => markAsPaid(item.id)}
            >
              Mark as Paid
            </button>

          </div>

        ))

      )}

      {completed.length > 0 && (

        <>
          <h3 className="settlement-heading">
            Completed Payments
          </h3>

          {completed.map((item) => (

            <div
              className="settlement-card completed-card"
              key={item.id}
            >

              <div className="settlement-details">
                <strong>{item.from}</strong>
                <span> paid </span>
                <strong>{item.to}</strong>
                <h3>{formatAmount(item.amount)}</h3>
              </div>

              <button
                className="pending-button"
                onClick={() => markAsPending(item.id)}
              >
                Mark as Pending
              </button>

            </div>

          ))}

        </>

      )}

    </section>
  );
}

export default SettlementManagement;
