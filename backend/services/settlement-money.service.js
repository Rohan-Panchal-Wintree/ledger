// Amounts in cents multiplied by rates in basis points need six decimal places.
// Keep that precision until the final currency payable is rounded for payment.
const currencyFormatter = new Intl.NumberFormat("en-US", {
	useGrouping: false, minimumFractionDigits: 2, maximumFractionDigits: 2,
	roundingMode: "halfExpand",
});

// Decimal half-up rounding, including exact halves such as 10.075 and negatives.
export const roundSettlementMoney = (value) => {
	const amount = Number(value ?? 0);
	if (!Number.isFinite(amount)) throw new Error("Invalid settlement amount.");
	const rounded = Number(currencyFormatter.format(amount));
	if (!Number.isSafeInteger(Math.round(rounded * 100))) throw new Error("Settlement amount is too large.");
	return rounded === 0 ? 0 : rounded;
};

export const moneyUnits = (value) => {
	const amount = Number(value ?? 0);
	const units = Math.round(amount * 1_000_000);
	if (!Number.isFinite(amount) || !Number.isSafeInteger(units)) {
		throw new Error("Invalid or excessive settlement amount.");
	}
	return units;
};

export const preciseMoney = (value) => moneyUnits(value) / 1_000_000;

const fromUnits = (units) => {
	if (units > BigInt(Number.MAX_SAFE_INTEGER) || units < BigInt(Number.MIN_SAFE_INTEGER)) {
		throw new Error("Settlement amount is too large.");
	}
	return Number(units) / 1_000_000;
};

export const sumMoney = (values) => {
	const units = values.reduce((total, value) => total + BigInt(moneyUnits(value)), 0n);
	return fromUnits(units);
};

export const calculateMdr = (amount, percent) => {
	const amountCents = Math.round(roundSettlementMoney(amount) * 100);
	const basisPoints = Math.round(Number(percent) * 100);
	if (!Number.isSafeInteger(amountCents) || !Number.isSafeInteger(basisPoints) || basisPoints < 0) {
		throw new Error("Invalid MDR amount or rate.");
	}
	return fromUnits(BigInt(amountCents) * BigInt(basisPoints));
};

export const roundedPercentageAmount = (base, percent) => {
	const basisPoints = Math.round(Number(percent || 0) * 100);
	if (!Number.isSafeInteger(basisPoints) || basisPoints < 0) throw new Error("Invalid settlement percentage rate.");
	const numerator = BigInt(moneyUnits(base)) * BigInt(basisPoints);
	const magnitude = numerator < 0n ? -numerator : numerator;
	// Convert the precise percentage result directly to cents. The extra half
	// denominator makes a third decimal digit of 5 round up, with no early cutoff.
	const cents = (magnitude + 50_000_000n) / 100_000_000n;
	if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Settlement amount is too large.");
	return Number(numerator < 0n ? -cents : cents) / 100;
};

export const settlementExpenseAmount = (base, percent) =>
	base <= 0 ? 0 : roundedPercentageAmount(base, percent);
