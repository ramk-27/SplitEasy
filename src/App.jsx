import React, { useState, useEffect } from "react";

import ExpenseAnalytics from "./components/ExpenseAnalytics";
import DashboardStats from "./components/DashboardStats";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import GroupMembers from "./components/GroupMembers";
import ExpenseForm from "./components/ExpenseForm";
import MemberBalances from "./components/MemberBalances";
import SettlementManagement from "./components/SettlementManagement";

function App() {
  const API_URL = "http://localhost:5000/api/expenses";
  const [expensesLoading, setExpensesLoading] = useState(true);

  // Theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("spliteasy-theme") || "dark";
  });

  // Members state
  const [members, setMembers] = useState(() => {
    const savedMembers = localStorage.getItem("spliteasy-members");
    return savedMembers
      ? JSON.parse(savedMembers)
      : ["Aman", "Riya", "Karan"];
  });

  // Expenses are loaded from MongoDB
  const [expenses, setExpenses] = useState([]);

  // Settlement state
  const [paidSettlements, setPaidSettlements] = useState(() => {
    const savedSettlements = localStorage.getItem(
      "spliteasy-paid-settlements"
    );

    return savedSettlements ? JSON.parse(savedSettlements) : [];
  });

  // Editing and viewing states
  const [editingExpense, setEditingExpense] = useState(null);
  const [viewingExpense, setViewingExpense] = useState(null);

  // Search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Monthly Budget state
  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    return localStorage.getItem("spliteasy-monthly-budget") || "";
  });

  // Save members
  useEffect(() => {
    localStorage.setItem("spliteasy-members", JSON.stringify(members));
  }, [members]);

  // Load expenses from MongoDB when the app starts
  useEffect(() => {
    async function fetchExpenses() {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Could not load expenses from the server.");
        }

        const data = await response.json();

        const formattedExpenses = data.map((expense) => ({
          ...expense,
          id: expense._id
        }));

        setExpenses(formattedExpenses);
      } catch (error) {
        console.error("Fetch expenses error:", error);
        alert("Unable to load expenses. Make sure your backend is running.");
      } finally {
        setExpensesLoading(false);
      }
    }

    fetchExpenses();
  }, []);

  // Save settlements
  useEffect(() => {
    localStorage.setItem(
      "spliteasy-paid-settlements",
      JSON.stringify(paidSettlements)
    );
  }, [paidSettlements]);

  // Save monthly budget
  useEffect(() => {
    localStorage.setItem("spliteasy-monthly-budget", monthlyBudget);
  }, [monthlyBudget]);

  // Calculate current month spending
  const currentDate = new Date();

  const currentMonth =
    `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, "0")}`;

  const monthlySpent = expenses
    .filter(
      (expense) =>
        expense.date &&
        expense.date.startsWith(currentMonth)
    )
    .reduce(
      (total, expense) => total + Number(expense.amount || 0),
      0
    );
  const monthlyExpenseCount = expenses.filter(
    (expense) =>
      expense.date &&
      expense.date.startsWith(currentMonth)
  ).length;

  const averageMonthlyExpense =
    monthlyExpenseCount > 0
      ? monthlySpent / monthlyExpenseCount
      : 0;
  const budgetAmount = Number(monthlyBudget) || 0;
  const budgetRemaining = budgetAmount - monthlySpent;

  const budgetProgress =
    budgetAmount > 0
      ? Math.min((monthlySpent / budgetAmount) * 100, 100)
      : 0;

  // Toggle theme
  function toggleTheme() {
    setTheme((currentTheme) => {
      const newTheme =
        currentTheme === "dark" ? "light" : "dark";

      localStorage.setItem("spliteasy-theme", newTheme);
      return newTheme;
    });
  }

  // Add expense to MongoDB
  async function addExpense(expense) {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: expense.description,
          amount: Number(expense.amount),
          paidBy: expense.paidBy,
          category: expense.category || "Other",
          date: expense.date,
          notes: expense.notes || "",
          clientId: Number.isFinite(Number(expense.id))
            ? Number(expense.id)
            : null
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Failed to add expense."
        );
      }

      const savedExpense = {
        ...data.expense,
        id: data.expense._id
      };

      setExpenses((prevExpenses) => [
        ...prevExpenses,
        savedExpense
      ]);
    } catch (error) {
      console.error("Add expense error:", error);
      alert(error.message || "Could not save the expense.");
    }
  }

  // Update an expense in MongoDB
  async function updateExpense(updatedExpense) {
    try {
      const expenseId = updatedExpense._id || updatedExpense.id;

      const response = await fetch(`${API_URL}/${expenseId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: updatedExpense.description,
          amount: Number(updatedExpense.amount),
          paidBy: updatedExpense.paidBy,
          category: updatedExpense.category || "Other",
          date: updatedExpense.date,
          notes: updatedExpense.notes || ""
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Failed to update expense."
        );
      }

      const savedExpense = {
        ...data.expense,
        id: data.expense._id
      };

      setExpenses((prevExpenses) =>
        prevExpenses.map((expense) =>
          expense.id === expenseId ? savedExpense : expense
        )
      );

      setEditingExpense(null);

      if (viewingExpense?.id === expenseId) {
        setViewingExpense(savedExpense);
      }
    } catch (error) {
      console.error("Update expense error:", error);
      alert(error.message || "Could not update the expense.");
    }
  }

  // Delete an expense from MongoDB
  async function deleteExpense(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Failed to delete expense."
        );
      }

      setExpenses((prevExpenses) =>
        prevExpenses.filter((expense) => expense.id !== id)
      );

      if (editingExpense?.id === id) {
        setEditingExpense(null);
      }

      if (viewingExpense?.id === id) {
        setViewingExpense(null);
      }
    } catch (error) {
      console.error("Delete expense error:", error);
      alert(error.message || "Could not delete the expense.");
    }
  }

  // Filter expenses
  const filteredExpenses = expenses.filter((expense) => {
    const description = (expense.description || "").toLowerCase();

    const matchesSearch = description.includes(
      searchTerm.trim().toLowerCase()
    );

    const matchesCategory =
      selectedCategory === "All" ||
      (expense.category || "Other") === selectedCategory;

    const matchesFromDate =
      !fromDate ||
      (expense.date && expense.date >= fromDate);

    const matchesToDate =
      !toDate ||
      (expense.date && expense.date <= toDate);

    return (
      matchesSearch &&
      matchesCategory &&
      matchesFromDate &&
      matchesToDate
    );
  });

  // Clear filters
  function clearAllFilters() {
    setSearchTerm("");
    setSelectedCategory("All");
    setFromDate("");
    setToDate("");
  }

  // Export filtered expenses to CSV
  function exportExpensesToCSV() {
    if (filteredExpenses.length === 0) {
      alert("No expenses available to export!");
      return;
    }

    const headers = [
      "Description",
      "Amount",
      "Paid By",
      "Category",
      "Date",
      "Notes"
    ];

    const escapeCSV = (value) => {
      const safeValue = String(value ?? "").replace(
        /^[=+\-@]/,
        "'$&"
      );

      return `"${safeValue.replace(/"/g, '""')}"`;
    };

    const rows = filteredExpenses.map((expense) => [
      expense.description,
      expense.amount,
      expense.paidBy,
      expense.category || "Other",
      expense.date || "",
      expense.notes || ""
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "SplitEasy_Expenses.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  return (
    <div className={`app-layout ${theme}-theme`}>

      {/* Sidebar */}
      <Sidebar
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="main-content">

        {/* Header */}
        <Header />

        {/* Dashboard */}
        <section
          id="dashboard"
          className="navigation-section"
        >
          <DashboardStats
            members={members}
            expenses={expenses}
            paidSettlements={paidSettlements}
            monthlySpent={monthlySpent}
          />

          {/* Monthly Budget Tracking */}
          <section className="monthly-budget-card">

            <div className="budget-header">
              <div>
                <h2>Monthly Budget</h2>
                <p>Track your spending and savings</p>
              </div>

              <span className="budget-icon">💰</span>
            </div>

            <div className="budget-input-group">
              <label htmlFor="monthlyBudget">
                Set Monthly Budget (₹)
              </label>

              <input
                id="monthlyBudget"
                type="number"
                min="0"
                step="100"
                placeholder="Enter your monthly budget"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
              />
            </div>

            {budgetAmount > 0 ? (
              <>
                <div className="budget-summary">

                  <div>
                    <span>Monthly Spending</span>
                    <strong>
                      ₹{monthlySpent.toLocaleString("en-IN", {
                        minimumFractionDigits: 2
                      })}
                    </strong>
                  </div>

                  <div>
                    <span>Remaining Budget</span>
                    <strong
                      className={
                        budgetRemaining < 0
                          ? "budget-exceeded"
                          : "budget-positive"
                      }
                    >
                      ₹{budgetRemaining.toLocaleString("en-IN", {
                        minimumFractionDigits: 2
                      })}
                    </strong>
                  </div>

                </div>

                <div className="budget-progress-track">
                  <div
                    className={`budget-progress-fill ${budgetRemaining < 0 ? "budget-over-limit" : ""
                      }`}
                    style={{ width: `${budgetProgress}%` }}
                  />
                </div>

                <p className="budget-percentage">
                  {budgetRemaining < 0
                    ? `Budget exceeded by ₹${Math.abs(
                      budgetRemaining
                    ).toLocaleString("en-IN")}`
                    : `${budgetProgress.toFixed(1)}% of your budget used`}
                </p>
              </>
            ) : (
              <p className="budget-hint">
                Enter a monthly budget to see your spending progress.
              </p>
            )}

          </section>
        </section>

        {/* Group Members */}
        <div
          id="groups"
          className="navigation-section"
        >
          <GroupMembers
            members={members}
            setMembers={setMembers}
          />
        </div>

        {/* Expenses */}
        <div
          id="expenses"
          className="navigation-section"
        >

          {/* Add Expense Form */}
          <ExpenseForm
            members={members}
            onAddExpense={addExpense}
            editingExpense={editingExpense}
            onUpdateExpense={updateExpense}
            onCancelEdit={() => setEditingExpense(null)}
          />

          {/* Recent Expenses */}
          <section className="expense-section recent-expenses-section">

            {/* Recent Expenses Header */}
            <div className="recent-expenses-header">
              <div>
                <h2>Recent Expenses</h2>
                <p className="recent-expenses-subtitle">
                  Track your group's spending
                </p>
              </div>

              <div className="expense-header-actions">
                <span className="expense-count">
                  {filteredExpenses.length} Transactions
                </span>

                <button
                  type="button"
                  className="export-csv-btn"
                  onClick={exportExpensesToCSV}
                  disabled={filteredExpenses.length === 0}
                >
                  📥 Export CSV
                </button>
              </div>
            </div>

            {/* Search, Category and Date Filters */}
            <div className="expense-filter-bar">

              <input
                type="text"
                placeholder="🔍 Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="expense-search-input"
              />

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="expense-category-filter"
              >
                <option value="All">All Categories</option>
                <option value="Food">Food</option>
                <option value="Travel">Travel</option>
                <option value="Shopping">Shopping</option>
                <option value="Rent">Rent</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Other">Other</option>
              </select>

              {/* From Date */}
              <div className="date-filter-field">
                <label htmlFor="fromDate">From Date</label>
                <input
                  id="fromDate"
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="expense-date-filter"
                />
              </div>

              {/* To Date */}
              <div className="date-filter-field">
                <label htmlFor="toDate">To Date</label>
                <input
                  id="toDate"
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => setToDate(e.target.value)}
                  className="expense-date-filter"
                />
              </div>

              <button
                type="button"
                onClick={clearAllFilters}
                className="clear-expense-filter"
              >
                Clear All
              </button>

            </div>

            {/* Expense List */}
            {expensesLoading ? (
              <p className="no-expenses">
                Loading expenses from MongoDB...
              </p>
            ) : filteredExpenses.length === 0 ? (

              <p className="no-expenses">
                {expenses.length === 0
                  ? "No expenses added yet. Add your first expense!"
                  : "No matching expenses found. Try changing your filters."}
              </p>

            ) : (

              <div className="recent-expenses-list">

                {filteredExpenses.map((expense) => (

                  <div
                    className="recent-expense-card"
                    key={expense.id}
                  >

                    {/* Expense Information */}
                    <div className="expense-info">

                      <div
                        className={`expense-category-icon category-${(
                          expense.category || "Other"
                        ).toLowerCase()}`}
                      >
                        {{
                          Food: "🍔",
                          Travel: "🚕",
                          Shopping: "🛍️",
                          Rent: "🏠",
                          Entertainment: "🎬",
                          Other: "📦"
                        }[expense.category || "Other"]}
                      </div>

                      <div className="expense-text">
                        <h3>{expense.description}</h3>

                        <p>Paid by {expense.paidBy}</p>

                        {expense.notes && (
                          <p className="expense-notes-display">
                            📝 {expense.notes}
                          </p>
                        )}

                        {expense.date && (
                          <small className="expense-date">
                            {new Date(
                              `${expense.date}T00:00:00`
                            ).toLocaleDateString("en-IN")}
                          </small>
                        )}
                      </div>
                    </div>

                    {/* Amount and Actions */}
                    <div className="expense-actions">

                      <strong className="expense-amount">
                        ₹
                        {Number(expense.amount).toLocaleString("en-IN", {
                          minimumFractionDigits: 2
                        })}
                      </strong>

                      <button
                        type="button"
                        className="view-expense-btn"
                        onClick={() => setViewingExpense(expense)}
                      >
                        View Details
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingExpense(expense)}
                        className="edit-expense-btn"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteExpense(expense.id)}
                        className="delete-expense-btn"
                      >
                        Delete
                      </button>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </section>
        </div>

        {/* Expense Analytics */}
        <div
          id="analytics"
          className="navigation-section"
        >
          <ExpenseAnalytics expenses={expenses} />
        </div>

        {/* Member Balances */}
        <div
          id="balances"
          className="navigation-section"
        >
          <MemberBalances
            members={members}
            expenses={expenses}
          />
        </div>

        {/* Settlement Management */}
        <div
          id="settlements"
          className="navigation-section"
        >
          <SettlementManagement
            members={members}
            expenses={expenses}
            paidSettlements={paidSettlements}
            setPaidSettlements={setPaidSettlements}
          />
        </div>

      </main>

      {/* Expense Details Popup */}
      {viewingExpense && (
        <div
          className="expense-modal-overlay"
          onClick={() => setViewingExpense(null)}
        >
          <div
            className="expense-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="expense-modal-header">
              <h2 id="expense-modal-title">Expense Details</h2>

              <button
                type="button"
                aria-label="Close expense details"
                onClick={() => setViewingExpense(null)}
              >
                ✕
              </button>
            </div>

            <div className="expense-modal-content">

              <div className="expense-detail-row">
                <span>Description</span>
                <strong>{viewingExpense.description}</strong>
              </div>

              <div className="expense-detail-row">
                <span>Amount</span>
                <strong>
                  ₹{Number(viewingExpense.amount).toLocaleString("en-IN", {
                    minimumFractionDigits: 2
                  })}
                </strong>
              </div>

              <div className="expense-detail-row">
                <span>Paid By</span>
                <strong>{viewingExpense.paidBy}</strong>
              </div>

              <div className="expense-detail-row">
                <span>Category</span>
                <strong>{viewingExpense.category || "Other"}</strong>
              </div>

              <div className="expense-detail-row">
                <span>Date</span>
                <strong>
                  {viewingExpense.date
                    ? new Date(
                      `${viewingExpense.date}T00:00:00`
                    ).toLocaleDateString("en-IN")
                    : "Not available"}
                </strong>
              </div>

              <div className="expense-detail-notes">
                <span>Notes</span>
                <p>
                  {viewingExpense.notes || "No notes added."}
                </p>
              </div>

            </div>

            <button
              type="button"
              className="close-expense-modal"
              onClick={() => setViewingExpense(null)}
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;