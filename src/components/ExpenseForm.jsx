
import React, { useState, useEffect } from "react";

function ExpenseForm({
  members,
  onAddExpense, busy,
  editingExpense,
  onUpdateExpense,
  onCancelEdit
}) {
  const today = new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [category, setCategory] = useState("");
  const [expenseDate, setExpenseDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState({});

  const categories = [
    { name: "Food", icon: "🍔" },
    { name: "Travel", icon: "🚕" },
    { name: "Shopping", icon: "🛍️" },
    { name: "Rent", icon: "🏠" },
    { name: "Entertainment", icon: "🎬" },
    { name: "Other", icon: "📦" }
  ];

  // Load existing expense when editing
  useEffect(() => {
    if (editingExpense) {
      setDescription(editingExpense.description);
      setAmount(String(editingExpense.amount));
      setPaidBy(editingExpense.paidBy);
      setCategory(editingExpense.category || "Other");
      setExpenseDate(editingExpense.date || today);
      setNotes(editingExpense.notes || "");
      setErrors({});
    }
  }, [editingExpense]);

  // Validate form
  function validateForm() {
    const newErrors = {};

    if (!description.trim()) {
      newErrors.description = "Expense description is required.";
    } else if (description.trim().length < 2) {
      newErrors.description =
        "Description must have at least 2 characters.";
    }

    const numericAmount = Number(amount);

    if (!amount.trim()) {
      newErrors.amount = "Please enter an amount.";
    } else if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      newErrors.amount = "Amount must be greater than zero.";
    }

    if (!paidBy) {
      newErrors.paidBy = "Please select a payer.";
    } else if (!members.includes(paidBy)) {
      newErrors.paidBy = "Please select a valid group member.";
    }

    if (!category) {
      newErrors.category = "Please select an expense category.";
    }

    if (!expenseDate) {
      newErrors.expenseDate = "Please select an expense date.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  // Reset form
  function resetForm() {
    setDescription("");
    setAmount("");
    setPaidBy("");
    setCategory("");
    setExpenseDate(today);
    setNotes("");
    setErrors({});
  }

  // Submit expense
  async function handleSubmit(e) {
    e.preventDefault();

    if (!validateForm()) return;

    const expenseData = {
      description: description.trim(),
      amount: Number(amount),
      paidBy,
      category,
      date: expenseDate,
      notes: notes.trim()
    };

    if (editingExpense) {
      if (!await onUpdateExpense({
        id: editingExpense.id,
        ...expenseData
      })) return;
    } else {
      if (!await onAddExpense({
        id: Date.now(),
        ...expenseData
      })) return;
    }

    resetForm();
  }

  // Cancel editing
  function handleCancel() {
    resetForm();

    if (onCancelEdit) {
      onCancelEdit();
    }
  }

  return (
    <section className="expense-section">

      <h2>
        {editingExpense ? "Edit Expense" : "Add New Expense"}
      </h2>

      <form onSubmit={handleSubmit} className="expense-form">

        {/* Description */}
        <div className="form-field">
          <input
            type="text"
            aria-label="Expense description" placeholder="Expense description"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors(prev => ({
                ...prev,
                description: ""
              }));
            }}
          />

          {errors.description && (
            <p className="field-error">{errors.description}</p>
          )}
        </div>

        {/* Amount */}
        <div className="form-field">
          <input
            type="number"
            aria-label="Amount" placeholder="Amount"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setErrors(prev => ({
                ...prev,
                amount: ""
              }));
            }}
          />

          {errors.amount && (
            <p className="field-error">{errors.amount}</p>
          )}
        </div>

        {/* Expense Date */}
        <div className="form-field">
          <label htmlFor="expenseDate">Expense Date</label>

          <input
            id="expenseDate"
            type="date"
            value={expenseDate}
            max={today}
            onChange={(e) => {
              setExpenseDate(e.target.value);
              setErrors(prev => ({
                ...prev,
                expenseDate: ""
              }));
            }}
          />

          {errors.expenseDate && (
            <p className="field-error">{errors.expenseDate}</p>
          )}
        </div>

        {/* Payer */}
        <div className="form-field">
          <select aria-label="Payer"
            value={paidBy}
            onChange={(e) => {
              setPaidBy(e.target.value);
              setErrors(prev => ({
                ...prev,
                paidBy: ""
              }));
            }}
          >
            <option value="">Select payer</option>

            {members.map((member) => (
              <option key={member} value={member}>
                {member}
              </option>
            ))}
          </select>

          {errors.paidBy && (
            <p className="field-error">{errors.paidBy}</p>
          )}
        </div>

        {/* Category */}
        <div className="form-field">
          <select aria-label="Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setErrors(prev => ({
                ...prev,
                category: ""
              }));
            }}
          >
            <option value="">Select category</option>

            {categories.map((item) => (
              <option key={item.name} value={item.name}>
                {item.icon} {item.name}
              </option>
            ))}
          </select>

          {errors.category && (
            <p className="field-error">{errors.category}</p>
          )}
        </div>

        {/* Expense Notes */}
        <div className="form-field expense-notes-field">
          <label htmlFor="expenseNotes">
            Expense Notes (Optional)
          </label>

          <textarea
            id="expenseNotes"
            placeholder="Add additional details about this expense..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows="3"
            maxLength="300"
          />

          <small>{notes.length}/300 characters</small>
        </div>

        {/* Buttons */}
        {/* Buttons */}
        <div className="expense-form-buttons">

          <button disabled={busy} type="submit" className="submit-expense-btn">
            {editingExpense ? "Save Changes" : "Add Expense"}
          </button>

          {editingExpense && (
            <button
              type="button"
              onClick={handleCancel}
              className="cancel-edit-btn"
            >
              Cancel
            </button>
          )}

        </div>
        <button
          type="button"
          onClick={() => {
            setEditingExpense(expense);

            document.getElementById("expenses")?.scrollIntoView({
              behavior: "smooth",
              block: "start"
            });
          }}
          className="edit-expense-btn"
        >
          Edit
        </button>


        {editingExpense && (
          <button
            type="button"
            onClick={handleCancel}
            className="cancel-edit-btn"
          >
            Cancel
          </button>
        )}

      </form>
    </section>
  );
}

export default ExpenseForm;
