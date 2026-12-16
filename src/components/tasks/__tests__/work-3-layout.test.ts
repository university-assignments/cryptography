import {
	describe, expect, it, vi,
} from 'vitest';
import { type Component, createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createMemoryHistory, createRouter } from 'vue-router';
import { VARIANTS_3 } from '@/data/work-3/variants';
import ElGamalTask from '../ElGamalTask.vue';
import FeistelTask from '../FeistelTask.vue';
import KnapsackTask from '../KnapsackTask.vue';
import RsaTask from '../RsaTask.vue';

// Проверяем порядок записи формул, не привязываясь к внутренней разметке KaTeX.
vi.mock('@/components/TexMath.vue', () => ({ default: ({ tex }: { tex: string }) => tex }));

async function render (task: Component): Promise<string>
{
	const app = createSSRApp(task, { preset: VARIANTS_3[0] });

	app.use(createRouter({ history: createMemoryHistory(), routes: [] }));

	return renderToString(app);
}

function text (html: string): string
{
	return html.replace(/<[^>]*>/gu, '').replace(/\s+/gu, '');
}

describe('КР3, запись решения на листе', () =>
{
	it('в обоих направлениях пишет L и R рядом, без отдельных строк для ключей', async () =>
	{
		const html = await render(FeistelTask);
		const rows = Array.from(html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gsu), ([ , row ]) => Array.from(row!.matchAll(/<td\b[^>]*>(.*?)<\/td>/gsu), ([ , cell ]) => text(cell!)));

		expect(rows.map((row) => row.map((cell) => cell.slice(0, 3)))).toEqual([
			[ 'L_0', 'R_0' ],
			[ 'L_1', 'R_1' ],
			[ 'L_2', 'R_2' ],
			[ 'L_2', 'R_2' ],
			[ 'L_1', 'R_1' ],
			[ 'L_0', 'R_0' ],
		]);
		expect(rows[1]).toEqual([ 'L_1=R_0=(15,2,0)', expect.stringContaining('R_1=L_0+F_1(R_0)=(11,15,17)+') ]);
		expect(rows[4]).toEqual([ expect.stringContaining('L_1=R_2-F_2(L_2)=(22,7,18)-'), 'R_1=L_2=(10,20,28)' ]);
		expect(rows.flat().join('')).not.toMatch(/k_[12]/u);
	});

	it('RSA начинает с n и e, сохраняет показатель степени и скобки у модуля', async () =>
	{
		const solution = text(await render(RsaTask));

		expect(solution).toContain('RSAn=33e=7а)Зашифровать');
		expect(solution).toContain('0→0⁷(mod33)=012→12⁷(mod33)=12');
		expect(solution).toContain('c=e^{-1}\\pmod{\\varphi(n)}=7^{-1}\\pmod{20}=3');
	});

	it('для рюкзака исходные параметры и формула предшествуют числовой подстановке', async () =>
	{
		const html = await render(KnapsackTask);

		expect(text(html)).toContain('B=(800,2000,12800,201,2,4)n=19999c=200c^{-1}\\pmod{n}=200^{-1}\\pmod{19999}=100');
		expect(text(html)).toContain('A=c^{-1}\\cdotB\\pmod{n}');
		expect(text(html)).toContain('z=c^{-1}\\cdoty\\pmod{n}');
	});

	it('в расшифровании Эль-Гамаля заканчивает каждую цепочку числом и пишет слово один раз', async () =>
	{
		const html = await render(ElGamalTask);
		const decrypt = html.slice(html.indexOf('id="decrypt"'));
		const pairs = Array.from(decrypt.matchAll(/<li\b[^>]*>(.*?)<\/li>/gsu), ([ , item ]) => text(item!));

		expect(pairs).toHaveLength(4);
		expect(pairs[0]).toBe('(17,11)\\to11\\cdot(17^{10})^{-1}\\pmod{29}=11\\cdot28^{-1}\\pmod{29}=11\\cdot28\\pmod{29}=308\\pmod{29}=18');
		expect(pairs.map((pair) => pair.match(/=(\d+)$/u)?.[1])).toEqual([ '18', '4', '4', '3' ]);
		expect(text(decrypt)).toContain('X=(18,4,4,3)=SEED');
	});
});
