import {
	type Matrix, inverseMod, parseMatrix, parseVector,
} from './matrix';
import {
	type Poly, degree, factorize, polyAdd, polyDivMod, polyEqual, polyScale,
} from './poly';

/** Элемент поля в базисе 1, β, …, β^(k−1). В простом поле остаётся один коэффициент. */
export type BchMatrix = Poly[][];

export interface BchCode
{
	q: number;
	n: number;
	k: number;
	modulus: Poly;
	powers: Poly[];
	h: BchMatrix;
}

export interface NiederreiterKey extends BchCode
{
	a: Matrix;
	inverse: Matrix;
	ah: BchMatrix;
	order: number[];
	publicKey: BchMatrix;
}

interface Failure { error: string }

/** β — класс u по модулю g(u). Учитываем только корни точного порядка n. */
function betaPowers (g: Poly, q: number, n: number): Poly[] | null
{
	const powers: Poly[] = [[ 1 ]];

	for (let j = 1; j <= n; j++)
	{
		const next = polyDivMod([ 0, ...powers[j - 1]! ], g, q).r;

		if (polyEqual(next, [ 1 ]) !== (j === n)) return null;
		powers.push(next);
	}

	return powers;
}

/** Узкий смысл, c = 1 и d = 5. В №2 элемент β задан в самом простом поле. */
export function bchCode (q: number, n: number, beta?: number): BchCode | Failure
{
	if (![ 3, 5, 7, 11, 13, 17 ].includes(q)) return { error: 'Для q укажите нечётное простое число от 3 до 17.' };
	if (!Number.isInteger(n) || n < 5 || n > 16 || n % q === 0) return { error: 'Длина n должна быть от 5 до 16 и не делиться на q.' };

	const k = [ 1, 2, 3 ].find((i) => (q ** i - 1) % n === 0);

	if (!k) return { error: 'Для этих q и n нужно расширение степени выше 3. В КР4 используются степени от 1 до 3.' };
	if (beta !== undefined && (!Number.isInteger(beta) || beta < 1 || beta >= q || n !== q - 1))
	{
		return { error: 'Для примитивного кода нужны n = q − 1 и β от 1 до q − 1.' };
	}

	// В №1 поле не задано. Выбираем неприводимый множитель u^n − 1 степени k.
	const unity = [ q - 1, ...Array<number>(n - 1).fill(0), 1 ];
	const choices = beta === undefined
		? factorize(unity, q).factors.map((item) => item.poly)
		: [[ q - beta, 1 ]];

	for (const modulus of choices)
	{
		if (degree(modulus) !== k) continue;
		const powers = betaPowers(modulus, q, n);

		if (!powers) continue;
		const h = [ 1, 2, 3, 4 ].map((i) => Array.from({ length: n }, (_, j) => powers[i * j % n]!));

		return { q, n, k, modulus, powers, h };
	}

	return { error: `У β должен быть порядок ${n} в поле из ${q} элементов.` };
}

/** В j-й столбец H′ берём столбец σ(j) из AH. Циклы действуют справа налево. */
export function columnOrder (sigma: string, n: number): number[] | Failure
{
	const order = Array.from({ length: n }, (_, j) => j + 1);
	const cycles = sigma.match(/\([^()]*\)/gu);

	if (!cycles || cycles.join('') !== sigma.replace(/\)\s+\(/gu, ')(').trim())
	{
		return { error: 'Запишите перестановку циклами, например (1,2,3)(4,5). Для тождественной перестановки введите ().' };
	}

	for (const cycle of cycles.reverse())
	{
		const body = cycle.slice(1, -1).trim();

		if (!body && cycles.length === 1) continue;
		if (!(/^\d+(?:(?:\s*,\s*|\s+)\d+)*$/u).test(body)) return { error: 'В циклах нужны номера столбцов через запятую или пробел.' };

		const positions = body.split(/[\s,]+/u).map(Number);
		const outside = positions.find((i) => i < 1 || i > n);

		if (outside !== undefined) return { error: `В σ указана позиция ${outside}. При n = ${n} столбцы пронумерованы от 1 до ${n}. Уточните перестановку для вычисления H′ и шифртекста.` };
		if (new Set(positions).size !== positions.length) return { error: 'Внутри одного цикла номера не должны повторяться.' };

		for (const [ j, value ] of order.entries())
		{
			const index = positions.indexOf(value);

			if (index !== -1) order[j] = positions[(index + 1) % positions.length]!;
		}
	}

	return order;
}

function sum (terms: Poly[], q: number): Poly
{
	return terms.reduce((acc, term) => polyAdd(acc, term, q), [] as Poly);
}

export function niederreiterKey (code: BchCode, matrix: string, sigma: string): NiederreiterKey | Failure
{
	const { q, n, h } = code;
	const a = parseMatrix(matrix);

	if (!a || a.length !== 4 || a.some((row) => row.length !== 4 || row.some((v) => v < 0 || v >= q)))
	{
		return { error: `Для A нужны 4 строки по 4 числа от 0 до ${q - 1}.` };
	}
	const inverse = inverseMod(a, q);

	if ('error' in inverse) return inverse;
	const order = columnOrder(sigma, n);

	if ('error' in order) return order;

	const ah = a.map((row) => h[0]!.map((_, j) => sum(row.map((coef, i) => polyScale(h[i]![j]!, coef, q)), q)));
	const publicKey = ah.map((row) => order.map((i) => row[i - 1]!));

	return { ...code, a, inverse: inverse.inverse, ah, order, publicKey };
}

export function readVector (text: string, size: number, q: number): number[] | Failure
{
	const vector = parseVector(text.trim().replace(/^\((.*)\)$/su, '$1'));

	if (!vector || vector.length !== size || vector.some((v) => v < 0 || v >= q))
	{
		return { error: `Введите вектор длины ${size}. Допустимы числа от 0 до ${q - 1}.` };
	}

	return vector;
}

export function encryptBch (key: NiederreiterKey, text: string)
{
	const { q, n, publicKey } = key;
	const x = readVector(text, n, q);

	if ('error' in x) return x;
	const columns = x.flatMap((coef, j) =>
	{
		if (!coef) return [];
		const column = publicKey.map((row) => row[j]!);
		const product = column.map((v) => polyScale(v, coef, q));

		return [{ coef, j, column, product }];
	});

	if (columns.length > 2) return { error: 'При d = 5 вес X не должен превышать 2. Оставьте не более двух ненулевых координат.' };

	const y = publicKey.map((_, i) => sum(columns.map(({ product }) => product[i]!), q));

	return { x, columns, y };
}
