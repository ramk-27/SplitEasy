
import React, { useState } from "react";

function ExpenseAnalytics({ expenses = [] }) {
  console.log("Analytics received expenses:", expenses);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}`;
  });

  const categories = [
    { name: "Food", icon: "🍔", color: "food" },
    { name: "Travel", icon: "🚕", color: "travel" },
    { name: "Shopping", icon: "🛍️", color: "shopping" },
    { name: "Rent", icon: "🏠", color: "rent" },
    { name: "Entertainment", icon: "🎬", color: "entertainment" },
    { name: "Other", icon: "📦", color: "other" }
  ];

  // Normalize category names
  const getCategory = (category) => {
    const normalized = String(category || "Other").trim().toLowerCase();

    return (
      categories.find(
        (item) => item.name.toLowerCase() === normalized
      )?.name || "Other"
    );
  };

  // Normalize expense dates to YYYY-MM
  const getMonthKey = (date) => {
    if (!date) return null;

    const monthKey = String(date).slice(0, 7);

    return /^\d{4}-\d{2}$/.test(monthKey)
      ? monthKey
      : null;
  };

  // All-time category-wise expense calculation
  const categoryTotals = categories.map((category) => {
    const total = expenses
      .filter(
        (expense) => getCategory(expense.category) === category.name
      )
      .reduce(
        (sum, expense) => sum + (Number(expense.amount) || 0),
        0
      );

    return { ...category, total };
  });

  // All-time total spending
  const grandTotal = expenses.reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
    0
  );

  // Monthly expense calculation
  const monthlyData = {};

  expenses.forEach((expense) => {
    const monthKey = getMonthKey(expense.date);

    if (!monthKey) return;

    monthlyData[monthKey] =
      (monthlyData[monthKey] || 0) +
      (Number(expense.amount) || 0);
  });

  const monthlyTotals = Object.entries(monthlyData)
    .map(([month, total]) => {
      const [year, monthNumber] = month.split("-");

      const monthName = new Date(
        Number(year),
        Number(monthNumber) - 1,
        1
      ).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      });

      return { month, monthName, total };
    })
    .sort((a, b) => a.month.localeCompare(b.month));

  // Highest spending month
  const highestMonth = monthlyTotals.reduce(
    (highest, current) =>
      current.total > (highest?.total ?? 0)
        ? current
        : highest,
    null
  );

  const highestMonthlyAmount = Math.max(
    ...monthlyTotals.map((item) => item.total),
    0
  );

  // All-time spending insights
  const totalTransactions = expenses.length;

  const averageExpense =
    totalTransactions > 0
      ? grandTotal / totalTransactions
      : 0;

  const highestExpense = expenses.reduce(
    (highest, expense) =>
      Number(expense.amount) > Number(highest?.amount || 0)
        ? expense
        : highest,
    null
  );

  const highestCategory = categoryTotals.reduce(
    (highest, category) =>
      category.total > (highest?.total ?? 0)
        ? category
        : highest,
    null
  );

  // Selected month expenses
  const selectedMonthExpenses = expenses.filter(
    (expense) => getMonthKey(expense.date) === selectedMonth
  );

  // Selected month total
  const selectedMonthTotal = selectedMonthExpenses.reduce(
    (sum, expense) => sum + (Number(expense.amount) || 0),
    0
  );

  // Selected month category-wise totals
  const selectedMonthCategories = categories.map((category) => {
    const total = selectedMonthExpenses
      .filter(
        (expense) => getCategory(expense.category) === category.name
      )
      .reduce(
        (sum, expense) => sum + (Number(expense.amount) || 0),
        0
      );

    return { ...category, total };
  });

  // Highest expense in selected month
  const selectedMonthHighestExpense = selectedMonthExpenses.reduce(
    (highest, expense) =>
      Number(expense.amount) > Number(highest?.amount || 0)
        ? expense
        : highest,
    null
  );

  const selectedMonthName = selectedMonth
    ? new Date(
        Number(selectedMonth.split("-")[0]),
        Number(selectedMonth.split("-")[1]) - 1,
        1
      ).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      })
    : "Selected Month";

  const formatAmount = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2
    })}`;

  return (
    <section className="analytics-section">
      <div className="analytics-header">
        <div>
          <h2>Expense Analytics</h2>
          <p>Understand your group's spending patterns</p>
        </div>
      </div>

      {/* Total Spending */}
      <div className="analytics-total">
        <span>Total Group Spending</span>
        <h2>{formatAmount(grandTotal)}</h2>
      </div>

      {/* Category-wise Summary */}
      <div className="category-summary-list">
        {categoryTotals.map((category) => (
          <div
            className="category-summary-card"
            key={category.name}
          >
            <div className="category-summary-info">
              <div
                className={`analytics-category-icon ${category.color}`}
              >
                {category.icon}
              </div>

              <div>
                <h3>{category.name}</h3>
                <p>Category spending</p>
              </div>
            </div>

            <strong>{formatAmount(category.total)}</strong>
          </div>
        ))}
      </div>

      {/* Category-wise Chart */}
      <div className="category-chart-section">
        <h3>Spending by Category</h3>
        <p>Visual breakdown of your expenses</p>

        {categoryTotals.map((category) => {
          const percentage =
            grandTotal > 0
              ? (category.total / grandTotal) * 100
              : 0;

          return (
            <div className="chart-item" key={category.name}>
              <div className="chart-label">
                <span>
                  {category.icon} {category.name}
                </span>
                <strong>{percentage.toFixed(1)}%</strong>
              </div>

              <div className="chart-track">
                <div
                  className={`chart-bar ${category.color}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Monthly Expense Analysis */}
      <div className="monthly-analysis-section">
        <div className="monthly-analysis-header">
          <div>
            <h3>Monthly Expense Analysis</h3>
            <p>Track your spending month by month</p>
          </div>
          <span className="monthly-icon">📅</span>
        </div>

        {/* Monthly Expense Report */}
        <div className="monthly-report-section">
          <div className="monthly-report-header">
            <div>
              <h3>Monthly Expense Report</h3>
              <p>View your group's expenses for a selected month</p>
            </div>
          </div>

          <div className="monthly-report-filter">
            <label htmlFor="reportMonth">Select Month</label>

            <input
              type="month"
              id="reportMonth"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>

          <h4 className="monthly-report-title">
            Report for {selectedMonthName}
          </h4>

          <div className="monthly-report-grid">
            <div className="monthly-report-card">
              <span>💰</span>
              <p>Total Spending</p>
              <h3>{formatAmount(selectedMonthTotal)}</h3>
            </div>

            <div className="monthly-report-card">
              <span>🧾</span>
              <p>Total Transactions</p>
              <h3>{selectedMonthExpenses.length}</h3>
            </div>

            <div className="monthly-report-card">
              <span>🏆</span>
              <p>Highest Expense</p>
              <h3>
                {formatAmount(selectedMonthHighestExpense?.amount)}
              </h3>
              <small>
                {selectedMonthHighestExpense?.description ||
                  "No expenses"}
              </small>
            </div>
          </div>

          <div className="monthly-report-categories">
            <h4>Category-wise Spending</h4>

            {selectedMonthExpenses.length === 0 ? (
              <p className="monthly-empty">
                No expenses found for {selectedMonthName}.
              </p>
            ) : (
              selectedMonthCategories.map((category) => {
                const percentage =
                  selectedMonthTotal > 0
                    ? (category.total / selectedMonthTotal) * 100
                    : 0;

                return (
                  <div
                    className="monthly-report-category"
                    key={category.name}
                  >
                    <div className="monthly-report-category-label">
                      <span>
                        {category.icon} {category.name}
                      </span>
                      <strong>{formatAmount(category.total)}</strong>
                    </div>

                    <div className="monthly-report-track">
                      <div
                        className={`monthly-report-bar ${category.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Spending Insights */}
        <div className="spending-insights-section">
          <div className="spending-insights-header">
            <h3>Spending Insights</h3>
            <p>Your group's financial overview</p>
          </div>

          <div className="spending-insights-grid">
            <div className="insight-card">
              <span className="insight-icon">🧾</span>
              <p>Total Transactions</p>
              <h3>{totalTransactions}</h3>
            </div>

            <div className="insight-card">
              <span className="insight-icon">📊</span>
              <p>Average Expense</p>
              <h3>{formatAmount(averageExpense)}</h3>
            </div>

            <div className="insight-card">
              <span className="insight-icon">💰</span>
              <p>Highest Individual Expense</p>
              <h3>{formatAmount(highestExpense?.amount)}</h3>
              <small>
                {highestExpense?.description || "No expenses yet"}
              </small>
            </div>

            <div className="insight-card">
              <span className="insight-icon">🏆</span>
              <p>Highest Spending Category</p>
              <h3>
                {highestCategory && highestCategory.total > 0
                  ? highestCategory.name
                  : "No spending yet"}
              </h3>
              <small>
                {formatAmount(highestCategory?.total)}
              </small>
            </div>
          </div>
        </div>

        {/* Highest Spending Month */}
        {highestMonth && (
          <div className="highest-month-card">
            <span>🏆 Highest Spending Month</span>
            <h2>{highestMonth.monthName}</h2>
            <strong>{formatAmount(highestMonth.total)}</strong>
          </div>
        )}

        {/* Monthly Chart */}
        {monthlyTotals.length === 0 ? (
          <p className="monthly-empty">
            No dated expenses available yet.
            Add an expense with a date to see monthly analysis.
          </p>
        ) : (
          <div className="monthly-chart">
            {monthlyTotals.map((item) => {
              const percentage =
                highestMonthlyAmount > 0
                  ? (item.total / highestMonthlyAmount) * 100
                  : 0;

              return (
                <div
                  className="monthly-chart-item"
                  key={item.month}
                >
                  <div className="monthly-chart-label">
                    <span>{item.monthName}</span>
                    <strong>{formatAmount(item.total)}</strong>
                  </div>

                  <div className="monthly-chart-track">
                    <div
                      className="monthly-chart-bar"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Monthly Summary */}
        <div className="monthly-summary">
          <div>
            <span>Months with expenses</span>
            <strong>{monthlyTotals.length}</strong>
          </div>

          <div>
            <span>Monthly average</span>
            <strong>
              {formatAmount(
                monthlyTotals.length > 0
                  ? monthlyTotals.reduce(
                      (sum, item) => sum + item.total,
                      0
                    ) / monthlyTotals.length
                  : 0
              )}
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ExpenseAnalytics;
