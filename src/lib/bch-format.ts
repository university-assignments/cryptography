import type { Matrix } from './matrix';
import type { CramerSteps } from './niederreiter';
import { modInverse } from './modmath';
import { polyTex } from './poly';

export function matrixTex (rows: (number | string)[][], environment = 'pmatrix'): string
{
	const content = rows.map((row) => row.join('&')).join('\\\\');

	return `\\begin{${environment}}${content}\\end{${environment}}`;
}

export function column (values: (number | string)[]): string
{
	return matrixTex(values.map((value) => [ value ]));
}

export function fieldMatrix (rows: Matrix, order?: number[]): string
{
	return matrixTex(rows.map((row, i) => row.map((value, j) =>
	{
		if (i || !order) return value;

		return `\\overset{\\scriptscriptstyle ${order[j]}}{${value}}`;
	})));
}

export function numberedVector (values: number[], order: number[]): string
{
	return matrixTex([ values.map((v, i) => `\\overset{\\scriptscriptstyle ${order[i]}}{${v}}`) ]);
}

export function system (lines: string[]): string
{
	return `\\begin{cases}${lines.join('\\\\')}\\end{cases}`;
}

function numericSystem ({ a, b }: CramerSteps, name: string, q: number): string[]
{
	return [ system(a.map((row, i) => `${row[0]}${name}_1+${row[1]}${name}_2=${b[i]}`)), `\\pmod{${q}}` ];
}

/** При S₁ = S₃ = 0 уравнения для τ независимы, а корни противоположны. */
export function diagonalLocatorLines (s2: number, s4: number, tau2: number, roots: number[], q: number): string[][]
{
	const qmod = `\\pmod{${q}}`;
	const inverse = modInverse(s2, q)!;
	const rhs = q - s4;
	const term = polyTex([ 0, 0, tau2 ]);
	const inverseTau = modInverse(tau2, q)!;
	const positive = Math.min(...roots);
	const square = (q - 1) * inverseTau % q;
	const signed = roots.map((root, i) =>
	{
		if (root === positive) return `x_${i + 1}=${root}`;

		return `x_${i + 1}=-${positive}\\equiv ${root}`;
	});

	return [
		[
			system([ `${s2}\\tau_1=0`, `${s2}\\tau_2=-${s4}` ]),
			`\\Rightarrow ${system([ '\\tau_1=0', `${s2}\\tau_2=${rhs}` ])}`,
		],
		[ `${s2}\\cdot ${inverse}\\equiv 1${qmod}`, `\\Rightarrow ${s2}^{-1}\\equiv ${inverse}${qmod}` ],
		[ `\\tau_2\\equiv ${rhs}\\cdot ${inverse}=${rhs * inverse}\\equiv ${tau2}${qmod}` ],
		[ `\\tau_1=0,\\quad\\tau_2=${tau2}` ],
		[ 'f(x)=\\tau_2 x^2+\\tau_1 x+1', `=${tau2}x^2+0x+1=${term}+1` ],
		[ `${term}+1=0`, `\\Rightarrow ${term}\\equiv -1\\equiv ${q - 1}${qmod}` ],
		[ `${tau2}^{-1}\\equiv ${inverseTau}${qmod}`, `x^2\\equiv ${q - 1}\\cdot ${inverseTau}\\equiv ${square}\\equiv ${positive}^2${qmod}` ],
		[ signed.join(',\\quad ') ],
	];
}

/** Противоположные γ дают C₁ = C₂, во втором уравнении складываем коэффициенты. */
export function equalMagnitudeLines (steps: CramerSteps, q: number): string[][]
{
	const { a, b, columns } = steps;
	const [ first, second ] = a[0]!;
	const sum = a[1]![0]! + a[1]![1]!;
	const coef = sum % q;
	const qmod = `\\pmod{${q}}`;

	return [
		numericSystem(steps, 'C', q),
		[ `${second}\\equiv -${first}${qmod}`, `\\Rightarrow ${first}(C_1-C_2)=0`, '\\Rightarrow C_1=C_2' ],
		[ `(${a[1]![0]}+${a[1]![1]})C_1=${b[1]}`, `\\Rightarrow ${sum}C_1\\equiv ${b[1]}${qmod}` ],
		[ `${coef}C_1=${b[1]}`, `\\Rightarrow C_1\\equiv ${b[1]}\\cdot ${coef}^{-1}\\equiv ${columns[0]!.value}${qmod}` ],
		[ `C_1=C_2=${columns[0]!.value}` ],
	];
}

/** Одни и те же шаги для коэффициентов локатора и значений ошибок. */
export function cramerLines (steps: CramerSteps, name: string, q: number): string[][]
{
	const { a, columns, delta, inverse } = steps;
	const lines = [
		numericSystem(steps, name, q),
		[
			`\\Delta=${matrixTex(a, 'vmatrix')}=${delta}`,
			...columns.map(({ matrix, numerator }, i) => `\\Delta_{${i + 1}}=${matrixTex(matrix, 'vmatrix')}=${numerator}`),
			`\\pmod{${q}}`,
		],
	];

	columns.forEach(({ numerator, value }, i) =>
	{
		lines.push([
			`${name}_{${i + 1}}=\\frac{\\Delta_{${i + 1}}}{\\Delta}`,
			`=${numerator}\\cdot ${delta}^{-1}=${numerator}\\cdot ${inverse}`,
			`\\equiv ${value}\\pmod{${q}}`,
		]);
	});

	return lines;
}
