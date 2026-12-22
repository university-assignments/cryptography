<script setup lang="ts">
import { computed } from 'vue';
import FieldText from '@/components/FieldText.vue';
import ResetButton from '@/components/ResetButton.vue';
import StepCard from '@/components/StepCard.vue';
import TaskStatement from '@/components/TaskStatement.vue';
import TexMath from '@/components/TexMath.vue';
import { useQueryParam } from '@/composables/useQueryParam';
import type { Variant4Preset } from '@/data/work-4/variants';
import { bchCode, encryptBch, niederreiterKey } from '@/lib/bch';
import { column, fieldMatrix, matrixTex } from '@/lib/bch-format';
import { parseMatrix } from '@/lib/matrix';
import BchDecryption from './BchDecryption.vue';

const props = defineProps<{ preset?: Variant4Preset }>();
const data = computed(() => props.preset?.primitive);
const q = useQueryParam('q', () => String(data.value?.q ?? ''));
const beta = useQueryParam('beta', () => String(data.value?.beta ?? ''));
const matrix = useQueryParam('matrix', () => data.value?.matrix.replace(/;/gu, '\n') ?? '');
const sigma = useQueryParam('sigma', () => data.value?.sigma ?? '');
const text = useQueryParam('text', () => data.value?.encrypt ?? '');
const cipher = useQueryParam('cipher', () => data.value?.decrypt ?? '');
const code = computed(() =>
{
	if (!q.value.trim() || !beta.value.trim()) return null;

	return bchCode(Number(q.value), Number(beta.value));
});

const a = computed(() =>
{
	const rows = parseMatrix(matrix.value);

	if (!rows || rows.length !== 4 || rows.some((row) => row.length !== 4 || row.some((v) => !Number.isSafeInteger(v)))) return null;

	return rows;
});

const keys = computed(() =>
{
	if (!code.value || 'error' in code.value || !matrix.value.trim() || !sigma.value.trim()) return null;

	return niederreiterKey(code.value, matrix.value, sigma.value);
});

const encryption = computed(() =>
{
	if (!keys.value || 'error' in keys.value || !text.value.trim()) return null;

	return encryptBch(keys.value, text.value);
});

const powers = computed(() =>
{
	const c = code.value;

	if (!c || 'error' in c) return [];

	const count = Math.ceil(c.n / 3);

	return [ 0, 1, 2 ].map((j) => c.powers.slice(1 + j * count, 1 + (j + 1) * count).
		map((v, i) => `\\beta^{${1 + j * count + i}}=${v}`));
});
</script>

<template>
	<div class="space-y-4">
		<section class="card grid gap-3 grid-cols-1 sm:grid-cols-2">
			<FieldText v-model="q" label="Размер поля q" placeholder="7" />
			<FieldText v-model="beta" label="Элемент β" placeholder="3" />
			<FieldText
				v-model="matrix"
				label="Матрица A"
				multiline
				:rows="4"
				:placeholder="'1 2 0 0\n0 3 1 0\n0 0 4 2\n0 0 0 5'"
				hint="Каждую строку матрицы вводите с новой строки."
			/>
			<div class="space-y-3">
				<FieldText v-model="sigma" label="Перестановка σ" placeholder="(1,6,4,3)(2,5)" />
				<FieldText v-model="text" label="Зашифровать X" placeholder="0,4,0,3,0,0" />
				<FieldText v-model="cipher" label="Расшифровать Y" placeholder="6,4,2,5" />
			</div>
			<div class="sm:col-span-2 space-y-2">
				<p class="hint">
					БЧХ-код в узком смысле, d = 5, n = q − 1. Циклы применяются справа налево.
				</p>
				<ResetButton :keys="['q', 'beta', 'matrix', 'sigma', 'text', 'cipher']" />
			</div>
		</section>
		<TaskStatement>
			<p>
				В криптосистеме Нидеррайтера использован примитивный БЧХ-код в узком смысле
				с q = {{ q || '…' }}, d = 5, β = {{ beta || '…' }}. Секретные ключи — матрица A и перестановка σ.
			</p>
			<div v-if="a" class="tex-line">
				<TexMath :tex="`A=${matrixTex(a)}`" />
			</div>
			<p class="wrap-anywhere">σ = {{ sigma || '…' }}</p>
			<p v-if="text" class="wrap-anywhere">Зашифровать X = {{ text }}</p>
			<p v-if="cipher" class="wrap-anywhere">Расшифровать Y = {{ cipher }}</p>
		</TaskStatement>
		<p v-if="code && 'error' in code" class="error">
			{{ code.error }}
		</p>
		<template v-else-if="code">
			<StepCard title="Проверочная матрица">
				<div class="tex-line">
					<TexMath :tex="`q=${code.q},\\quad d=5,\\quad c=1,`" />
					<TexMath :tex="`n=q-1=${code.n},\\quad \\beta=${code.powers[1]}`" />
				</div>
				<div v-if="a" class="tex-line">
					<TexMath :tex="`A=${matrixTex(a)}`" />
					<span class="seq max-w-full">σ = {{ sigma }}</span>
				</div>
				<div class="tex-line">
					<TexMath tex="t=\left\lfloor\dfrac{d-1}{2}\right\rfloor=\left\lfloor\dfrac{5-1}{2}\right\rfloor=2" />
				</div>
				<div class="overflow-x-auto py-1">
					<div class="grid w-max grid-cols-3 gap-x-3 sm:gap-x-12">
						<div v-for="(group, i) in powers" :key="i" class="grid content-start gap-1">
							<TexMath v-for="power in group" :key="power" :tex="power" />
						</div>
					</div>
				</div>
				<div class="tex-line">
					<TexMath tex="H_{i,j}=\beta^{i(j-1)},\quad i=1,\ldots,4," />
					<TexMath :tex="`j=1,\\ldots,${code.n}`" />
				</div>
				<div class="tex-line wide-matrix">
					<TexMath :tex="`H=${fieldMatrix(code.h)}`" />
				</div>
			</StepCard>

			<p v-if="keys && 'error' in keys" class="error">
				{{ keys.error }}
			</p>
			<template v-else-if="keys">
				<StepCard title="Открытый ключ">
					<div class="tex-line">
						<TexMath tex="H'=AHS" />
					</div>
					<div class="tex-line wide-matrix">
						<TexMath :tex="`AH=${fieldMatrix(keys.ah, keys.order.map((_, i) => i + 1))}`" />
					</div>
					<p class="note">Над столбцами H′ указаны их номера в AH. Столбец j берём с позиции σ(j).</p>
					<div class="tex-line wide-matrix">
						<TexMath :tex="`H'=${fieldMatrix(keys.publicKey, keys.order)}`" />
					</div>
					<div class="tex-line">
						<TexMath :tex="`(H',t,\\mathbb F_q)=(H',2,\\mathbb F_{${code.q}})`" />
					</div>
				</StepCard>

				<StepCard v-if="encryption" title="Шифрование">
					<p v-if="'error' in encryption" class="error">{{ encryption.error }}</p>
					<template v-else>
						<p class="seq">X = ({{ encryption.x.join(',') }})</p>
						<div class="tex-line">
							<TexMath :tex="`w(X)=${encryption.columns.length}\\le t=2`" />
						</div>
						<div class="tex-line">
							<TexMath tex="Y^t=S_{H'}(X)=H'X^t" />
							<TexMath
								v-for="({ coef, column: values }, i) in encryption.columns"
								:key="i"
								:tex="`${i ? '+' : '='}${coef}\\cdot ${column(values)}`"
							/>
						</div>
						<div class="tex-line">
							<TexMath
								v-for="({ product }, i) in encryption.columns"
								:key="i"
								:tex="`${i ? '+' : '='}${column(product)}`"
							/>
							<TexMath :tex="`=${column(encryption.y)}\\pmod{${code.q}}`" />
						</div>
						<div class="answer overflow-x-auto">
							<TexMath :tex="`Y= (${encryption.y.join(',')})`" />
						</div>
					</template>
				</StepCard>
				<BchDecryption v-if="cipher.trim()" :keys="keys" :cipher="cipher" />
			</template>
		</template>
	</div>
</template>

<style scoped>
:deep(.label) {
	text-transform: none;
}

.tex-line {
	align-items: center;
}

.tex-line > span {
	flex: none;
}

.seq, .answer {
	word-break: normal;
	overflow-wrap: anywhere;
}

@media (max-width: 40rem) {
	.tex-line, .answer, .grid-cols-3 {
		font-size: 0.875rem;
	}

	/* На телефоне оставляем вместе все 12 столбцов, включая их номера. */
	.wide-matrix {
		font-size: clamp(0.73rem, 3.45vw, 0.875rem);
	}

	.wide-matrix :deep(.arraycolsep) {
		width: 0.16em !important;
	}
}

@media (max-width: 22rem) {
	.wide-matrix {
		margin-inline: -0.375rem;
	}
}
</style>
