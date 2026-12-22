import type { Matrix } from './matrix';
import type { CramerSteps } from './niederreiter';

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

/** Одни и те же шаги для коэффициентов локатора и значений ошибок. */
export function cramerLines (steps: CramerSteps, name: string, q: number): string[][]
{
	const { a, b, columns, delta, inverse } = steps;
	const lines = [
		[ system(a.map((row, i) => `${row[0]}${name}_1+${row[1]}${name}_2=${b[i]}`)), `\\pmod{${q}}` ],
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
