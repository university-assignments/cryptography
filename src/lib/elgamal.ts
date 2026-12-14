import { ALPHABETS } from './alphabet';
import { modInverse, modPow } from './modmath';

const SYMBOLS = ALPHABETS.lat.letters + '+*!';
export const ELGAMAL_MODULUS = SYMBOLS.length;

interface PublicKey
{
	p: number;
	alpha: number;
	beta: number;
}

interface KeySolution extends PublicKey
{
	ok: true;
	a: number;
	powers: number[];
}

interface Failure
{
	ok: false;
	error: string;
}

interface Solution<Step>
{
	ok: true;
	input: string;
	numbers: number[];
	steps: Step[];
	output: string;
}

interface EncryptionStep
{
	x: number;
	r: number;
	b: number;
	betaPower: number;
	c: number;
	pair: string;
}

interface DecryptionStep
{
	b: number;
	c: number;
	power: number;
	inverse: number;
	product: number;
	x: number;
	letter: string;
}

/** В тетради перебирают α⁰, α¹, … до первого совпадения с β. */
export function solveElGamalKey ({ p, alpha, beta }: PublicKey): KeySolution | Failure
{
	if (p !== ELGAMAL_MODULUS) return { ok: false, error: 'Для алфавита A–Z, +, *, ! нужен модуль 29.' };
	if (!Number.isInteger(alpha) || alpha < 2 || alpha >= p) return { ok: false, error: 'Введите целое число α от 2 до 28.' };
	if (!Number.isInteger(beta) || beta < 1 || beta >= p) return { ok: false, error: 'Введите целое число β от 1 до 28.' };

	const powers: number[] = [];
	let power = 1;

	for (let a = 0; a < p - 1; a++)
	{
		powers.push(power);
		if (power === beta) return { ok: true, p, alpha, beta, a, powers };
		power = power * alpha % p;
	}

	return { ok: false, error: `Ни одна степень α = ${alpha} не даёт β = ${beta} по модулю ${p}. Проверьте открытый ключ.` };
}

function readMessage (text: string)
{
	const input = text.toUpperCase().replace(/\s/gu, '');
	const numbers = [ ...input ].map((ch) => SYMBOLS.indexOf(ch));

	if (!input || numbers.includes(-1)) return { ok: false as const, error: 'Используйте латинские буквы A–Z и символы +, *, !.' };

	return { ok: true as const, input, numbers };
}

export function elGamalEncrypt (key: KeySolution, text: string, randomizers: string): Solution<EncryptionStep> | Failure
{
	const message = readMessage(text);

	if (!message.ok) return message;

	const { p, alpha, beta } = key;
	const values = randomizers.trim().split(/[\s,;]+/u).
		map(Number);

	if (values.length !== message.numbers.length || !randomizers.trim()) return { ok: false, error: `Введите по одному рандомизатору на символ. Количество символов в тексте — ${message.numbers.length}.` };
	if (values.some((r) => !Number.isInteger(r) || r < 1 || r >= p - 1)) return { ok: false, error: `Рандомизаторы должны быть целыми числами от 1 до ${p - 2}.` };

	const steps = message.numbers.map((x, i) =>
	{
		const r = values[i]!;
		const b = modPow(alpha, r, p);
		const betaPower = modPow(beta, r, p);
		const c = x * betaPower % p;

		return { x, r, b, betaPower, c, pair: SYMBOLS[b]! + SYMBOLS[c]! };
	});

	return { ...message, steps, output: steps.map((step) => step.pair).join('') };
}

export function elGamalDecrypt (key: KeySolution, text: string): Solution<DecryptionStep> | Failure
{
	const message = readMessage(text);

	if (!message.ok) return message;
	if (message.numbers.length % 2) return { ok: false, error: 'Шифртекст разбивается на пары. Проверьте последний символ.' };

	const { p, a } = key;
	const steps: DecryptionStep[] = [];

	for (let i = 0; i < message.numbers.length; i += 2)
	{
		const b = message.numbers[i]!;
		const c = message.numbers[i + 1]!;

		if (b === 0) return { ok: false, error: `В паре № ${i / 2 + 1} первый символ A даёт b = 0. Ноль не имеет обратного элемента.` };

		const power = modPow(b, a, p);
		const inverse = modInverse(power, p)!;
		const product = c * inverse;
		const x = product % p;

		steps.push({ b, c, power, inverse, product, x, letter: SYMBOLS[x]! });
	}

	return { ...message, steps, output: steps.map((step) => step.letter).join('') };
}
