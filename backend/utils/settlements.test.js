const test = require('node:test');
const assert = require('node:assert/strict');
const {calculateSettlements:calc} = require('./settlements');
function check(names, amounts, count) {
  const result = calc(names, amounts.map((amount,i)=>({paidBy:names[i],amount})));
  const net = new Map(result.balances.map(b=>[b.name,Math.round(b.balance*100)]));
  assert.equal(result.payments.length,count);
  assert.ok(count < names.length);
  for (const p of result.payments) {
    const value = Math.round(p.amount*100);
    assert.ok(value>0);
    assert.equal(net.get(p.from), Math.min(...net.values()));
    assert.equal(net.get(p.to), Math.max(...net.values()));
    net.set(p.from,net.get(p.from)+value);
    net.set(p.to,net.get(p.to)-value);
  }
  for (const v of net.values()) assert.equal(v,0);
  return result;
}
test('Three people',()=>assert.deepEqual(check(['Aman','Riya','Karan'],[900,300],2).payments,[
  {from:'Karan',to:'Aman',amount:400},{from:'Riya',to:'Aman',amount:100}
]));
test('Four people',()=>assert.deepEqual(check(['A','B','C','D'],[1000,600],3).balances.map(b=>b.balance),[600,200,-400,-400]));
test('Already even',()=>check(['A','B'],[99,99],0));
test('No expenses',()=>check(['A','B'],[],0));
test('Remainder assigned once on the total',()=>assert.deepEqual(check(['A','B','C'],[50,50],2).balances.map(b=>b.share),[33.34,33.33,33.33]));
test('Unknown payer and duplicate names rejected',()=>{
  assert.throws(()=>calc(['A'],[{amount:1,paidBy:'B'}]),RangeError);
  assert.throws(()=>calc(['A','A']),RangeError);
});
