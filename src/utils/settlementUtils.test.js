import test from "node:test";
import assert from "node:assert/strict";

import { calculateSettlements } from "./settlementUtils.js";

// Test 1: Official CodGen example
test("CodGen example settlement", () => {
  const members = ["Aman", "Riya", "Karan"];

  const expenses = [
    { amount: 900, paidBy: "Aman" },
    { amount: 300, paidBy: "Riya" }
  ];

  const result = calculateSettlements(members, expenses);

  assert.equal(result.length, 2);

  assert.equal(result[0].from, "Riya");
  assert.equal(result[0].to, "Aman");
  assert.equal(result[0].amount, 10000);

  assert.equal(result[1].from, "Karan");
  assert.equal(result[1].to, "Aman");
  assert.equal(result[1].amount, 40000);
});

// Test 2: Equal splitting
test("Two members equal splitting", () => {
  const result = calculateSettlements(
    ["Ram", "Rahul"],
    [{ amount: 1000, paidBy: "Ram" }]
  );

  assert.equal(result.length, 1);
  assert.equal(result[0].from, "Rahul");
  assert.equal(result[0].to, "Ram");
  assert.equal(result[0].amount, 50000);
});

// Test 3: No expenses
test("No expenses returns empty settlements", () => {
  const result = calculateSettlements(
    ["Ram", "Rahul"],
    []
  );

  assert.deepEqual(result, []);
});

// Test 4: Single member
test("Single member requires no settlement", () => {
  const result = calculateSettlements(
    ["Ram"],
    [{ amount: 500, paidBy: "Ram" }]
  );

  assert.deepEqual(result, []);
});

// Test 5: Already balanced expenses
test("Already balanced expenses", () => {
  const result = calculateSettlements(
    ["Ram", "Rahul"],
    [
      { amount: 500, paidBy: "Ram" },
      { amount: 500, paidBy: "Rahul" }
    ]
  );

  assert.deepEqual(result, []);
});

// Test 6: Decimal amounts
test("Decimal expense calculation", () => {
  const result = calculateSettlements(
    ["Ram", "Rahul"],
    [{ amount: 100.50, paidBy: "Ram" }]
  );

  assert.equal(result.length, 1);
  assert.equal(result[0].amount, 5025);
});

// Test 7: Remainder distribution
test("Rounding across three members", () => {
  const result = calculateSettlements(
    ["Ram", "Rahul", "Arjun"],
    [{ amount: 100, paidBy: "Ram" }]
  );

  assert.equal(result.length, 2);
  assert.equal(result[0].amount, 3333);
  assert.equal(result[1].amount, 3333);
});

// Test 8: Multiple payers
test("Multiple expense payers", () => {
  const result = calculateSettlements(
    ["Ram", "Rahul", "Arjun"],
    [
      { amount: 600, paidBy: "Ram" },
      { amount: 300, paidBy: "Rahul" }
    ]
  );

  assert.equal(result.length, 1);
  assert.equal(result[0].from, "Arjun");
  assert.equal(result[0].to, "Ram");
  assert.equal(result[0].amount, 30000);
});