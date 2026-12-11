
import React from "react";
import { calculateSettlements } from "../utils/settlementUtils";

function DashboardStats({
  members = [],
  expenses = [],
  paidSettlements = [],
  monthlySpent = 0
}) {
  const currentDate = new Date();

  const currentMonth =
    `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, "0")}`;

  const monthlyExpenses = expenses.filter(
    (expense) =>
      expense.date &&
      expense.date.startsWith(currentMonth)
  );

  const monthlyExpenseCount = monthlyExpenses.length;

  const averageMonthlyExpense =
    monthlyExpenseCount > 0
      ? monthlySpent / monthlyExpenseCount
      : 0;

  const totalExpenses = expenses.reduce(
    (total, expense) =>
      total + (Number(expense.amount) || 0),
    0
  );

  const settlements = calculateSettlements(
    members,
    expenses
  );

  const pendingSettlements = settlements.filter(
    (item) => !paidSettlements.includes(item.id)
  );

  const completedSettlements = settlements.filter(
    (item) => paidSettlements.includes(item.id)
  );

  const stats = [
    {
      title: "Total Expenses",
      value: totalExpenses.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
      }),
      icon: "💰",
      color: "green",
      description: "Overall group spending",
      footer: `${expenses.length} transactions`
    },
    {
      title: "Group Members",
      value: members.length,
      icon: "👥",
      color: "blue",
      description: "People in your group",
      footer: "Active group members"
    },
    {
      title: "Pending Settlements",
      value: pendingSettlements.length,
      icon: "⏳",
      color: "orange",
      description: "Payments remaining",
      footer: "Awaiting settlement"
    },
    {
      title: "Completed Settlements",
      value: completedSettlements.length,
      icon: "✅",
      color: "purple",
      description: "Payments marked as paid",
      footer: "Completed payments"
    }
  ];

  return (
    <section className="dashboard-overview">

      {/* Existing Dashboard Statistics */}
      <div className="stats-container">
        {stats.map((stat) => (
          <div
            className={`stat-card stat-${stat.color}`}
            key={stat.title}
          >
            <div className="stat-card-top">
              <div className="stat-icon">
                {stat.icon}
              </div>

              <span className="stat-card-arrow">↗</span>
            </div>

            <p className="stat-title">
              {stat.title}
            </p>

            <h2 className="stat-value">
              {stat.value}
            </h2>

            <p className="stat-description">
              {stat.description}
            </p>

            <div className="stat-card-footer">
              <span>{stat.footer}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Monthly Expense Summary */}
      <section className="monthly-summary-container">
        <h2>Monthly Expense Summary</h2>

        <p className="monthly-summary-subtitle">
          Your spending overview for this month
        </p>

        <div className="monthly-summary-grid">

          <div className="monthly-summary-card">
            <span>💰</span>
            <p>Total Monthly Spending</p>
            <h3>
              ₹{monthlySpent.toLocaleString("en-IN", {
                minimumFractionDigits: 2
              })}
            </h3>
          </div>

          <div className="monthly-summary-card">
            <span>🧾</span>
            <p>Total Transactions</p>
            <h3>{monthlyExpenseCount}</h3>
          </div>

          <div className="monthly-summary-card">
            <span>📊</span>
            <p>Average Expense</p>
            <h3>
              ₹{averageMonthlyExpense.toLocaleString("en-IN", {
                minimumFractionDigits: 2
              })}
            </h3>
          </div>

        </div>
      </section>

    </section>
  );
}

export default DashboardStats;
