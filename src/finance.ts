export type Profile = {
  name: string; age: number; income: number;
  rent: number; food: number; travel: number; bills: number; fun: number; other: number;
  goalName: string; goalAmount: number; goalMonths: number;
};

export const expensesOf = (p: Profile) => p.rent + p.food + p.travel + p.bills + p.fun + p.other;
export const leftOf = (p: Profile) => p.income - expensesOf(p);
export const savingsRate = (p: Profile) => (p.income ? Math.round((leftOf(p) / p.income) * 100) : 0);
export const goalPerMonth = (p: Profile) => (p.goalMonths ? Math.ceil(p.goalAmount / p.goalMonths) : 0);
export const safeDaily = (p: Profile) => Math.max(0, Math.floor((leftOf(p) - goalPerMonth(p)) / 30));
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

export function insights(p: Profile): string[] {
  const left = leftOf(p), rate = savingsRate(p), need = goalPerMonth(p);
  const cats: [string, number][] = [['Rent', p.rent], ['Food', p.food], ['Travel', p.travel], ['Bills', p.bills], ['Fun', p.fun], ['Other', p.other]];
  const top = cats.sort((a, b) => b[1] - a[1])[0];
  const out: string[] = [];
  out.push(rate >= 30 ? `Strong month, ${p.name}. You keep ${rate}% of your income.` :
    rate >= 15 ? `Healthy start. You keep ${rate}% — pushing to 30% would speed up ${p.goalName}.` :
    rate >= 0 ? `Tight month: only ${rate}% stays with you. One cut can change this fast.` :
    `You are overspending by ${inr(-left)} a month. Fix the biggest leak first.`);
  out.push(`${top[0]} is your biggest expense at ${inr(top[1])} (${p.income ? Math.round(top[1] / p.income * 100) : 0}% of income).`);
  out.push(left >= need
    ? `${p.goalName} needs ${inr(need)}/month for ${p.goalMonths} months — you can afford it and still have ${inr(left - need)} free.`
    : `${p.goalName} needs ${inr(need)}/month but only ${inr(Math.max(left, 0))} is free. Extend the timeline or cut ${inr(need - left)}/month.`);
  out.push(`Safe daily spend after saving for your goal: ${inr(safeDaily(p))}/day.`);
  return out;
}

/** Context-aware companion. Uses the real profile numbers, never invents them. */
export function nemoReply(p: Profile, qRaw: string): string {
  const q = qRaw.toLowerCase();
  const left = leftOf(p), need = goalPerMonth(p);
  if (/hello|hi\b|hey/.test(q)) return `Hi ${p.name}! You earn ${inr(p.income)}, spend ${inr(expensesOf(p))}, and keep ${inr(left)} (${savingsRate(p)}%). Ask me about saving, spending, or ${p.goalName}.`;
  if (/save|saving/.test(q)) return `You currently keep ${inr(left)}/month (${savingsRate(p)}%). A good target is 30% = ${inr(p.income * 0.3)}. Gap: ${inr(Math.max(0, p.income * 0.3 - left))}/month. Start by trimming Fun (${inr(p.fun)}) and Food (${inr(p.food)}).`;
  if (/goal|afford|buy|trip|phone|laptop/.test(q)) return `${p.goalName}: ${inr(p.goalAmount)} in ${p.goalMonths} months = ${inr(need)}/month. ${left >= need ? `Yes, affordable — you'd still have ${inr(left - need)} free each month.` : `Not yet — you're short ${inr(need - left)}/month. At ${inr(Math.max(left, 1))}/month it takes ${left > 0 ? Math.ceil(p.goalAmount / left) : '∞'} months.`}`;
  if (/spend|daily|today|budget/.test(q)) return `Safe daily spend: ${inr(safeDaily(p))}/day after saving ${inr(need)} for ${p.goalName}. Biggest expense is ${inr(Math.max(p.rent, p.food, p.travel, p.bills, p.fun, p.other))}. Keep daily fun under ${inr(Math.max(0, Math.floor(p.fun / 30)))} to stay on plan.`;
  if (/cut|reduce|less/.test(q)) return `Easiest cuts: Fun ${inr(p.fun)} → ${inr(p.fun * 0.7)} saves ${inr(p.fun * 0.3)}; Food ${inr(p.food)} → ${inr(p.food * 0.85)} saves ${inr(p.food * 0.15)}. Together that's ${inr(p.fun * 0.3 + p.food * 0.15)}/month extra for ${p.goalName}.`;
  if (/invest|sip|mutual|stock/.test(q)) return `After expenses you have ${inr(left)}. First keep an emergency fund of ${inr(expensesOf(p) * 3)} (3 months of expenses). Then a SIP of ${inr(Math.max(0, left - need))}/month could work — but I'm a prototype, not a financial adviser. Please verify before investing.`;
  if (/income|earn|salary/.test(q)) return `Your income is ${inr(p.income)}/month, expenses ${inr(expensesOf(p))}, left ${inr(left)}. ${insights(p)[0]}`;
  return `${insights(p)[0]} ${insights(p)[2]} Try asking: "How much can I spend daily?", "Can I afford my goal?", or "Where should I cut?"`;
}
