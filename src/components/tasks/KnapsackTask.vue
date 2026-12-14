<script setup lang="ts">
import { computed } from 'vue';
import FieldText from '@/components/FieldText.vue';
import ResetButton from '@/components/ResetButton.vue';
import SequenceLine from '@/components/SequenceLine.vue';
import StepCard from '@/components/StepCard.vue';
import TaskStatement from '@/components/TaskStatement.vue';
import TexMath from '@/components/TexMath.vue';
import { useQueryParam } from '@/composables/useQueryParam';
import { type Variant3Preset, VARIANTS_3 } from '@/data/work-3/variants';
import {
	type KnapsackKey,
	knapsackDecrypt,
	knapsackEncrypt,
	LETTER_BITS,
	recoverKnapsack,
	unsigned,
} from '@/lib/knapsack';

const props = defineProps<{ preset?: Variant3Preset }>();
const KEYS = [ 'b', 'n', 'c', 'text', 'cipher', 'pad', 'trim' ];

/* Во всех шести вариантах один рюкзак, его же подставляем для своих данных. */
const defaults = computed(() => (props.preset ?? VARIANTS_3[0]!).knapsack);
const weights = useQueryParam('b', () => defaults.value.b);
const n = useQueryParam('n', () => String(defaults.value.n));
const c = useQueryParam('c', () => String(defaults.value.c));
const text = useQueryParam('text', () => props.preset?.knapsack.encrypt ?? '');
const cipher = useQueryParam('cipher', () => props.preset?.knapsack.decrypt ?? '');
const pad = useQueryParam('pad', '');
const trim = useQueryParam('trim', '');

const key = computed(() => recoverKnapsack(weights.value, unsigned(n.value), unsigned(c.value)));
const encrypted = computed(() =>
{
	if (!key.value.ok || !text.value.trim()) return null;

	return knapsackEncrypt(text.value, key.value, pad.value);
});
const decrypted = computed(() =>
{
	if (!key.value.ok || !cipher.value.trim()) return null;

	const count = trim.value.trim()
		? unsigned(trim.value)
		: undefined;

	return knapsackDecrypt(cipher.value, key.value, count);
});

function bezoutTex ({ c, n, bezout: { x, y } }: KnapsackKey): string
{
	const factor = x < 0
		? `(${x})`
		: String(x);
	const sign = y < 0
		? '-'
		: '+';

	return `${c}\\cdot ${factor}${sign}${n}\\cdot ${Math.abs(y)}=1`;
}

/** Разложение по шагам, например 169 = 101 + 68 = 101 + 64 + 4. */
function decomposition (z: number, terms: number[]): string[]
{
	const steps: string[] = [];
	const used: string[] = [];
	let rest = z;

	for (const weight of terms)
	{
		rest -= weight;
		used.push(`\\underline{${weight}}`);
		if (rest && used.length + 1 < terms.length) steps.push(`=${used.join('+')}+${rest}`);
	}

	if (used.length > 1) steps.push(`=${used.join('+')}`);

	return steps;
}
</script>

<template>
	<div class="space-y-4">
		<section class="card grid gap-3 sm:grid-cols-2">
			<FieldText
				v-model="weights"
				label="Рюкзак-ловушка B"
				placeholder="800,2000,12800,201,2,4"
				hint="Веса через запятую в порядке из условия"
				plain
			/>
			<div class="grid grid-cols-2 gap-3">
				<FieldText
					v-model="n"
					label="Модуль n"
					placeholder="19999"
					plain
				/>
				<FieldText
					v-model="c"
					label="Множитель c"
					placeholder="200"
					plain
				/>
			</div>
			<div class="space-y-3">
				<FieldText
					v-model="text"
					label="а) Зашифровать"
					placeholder="TIME"
				/>
				<FieldText
					v-model="pad"
					label="Добивка при шифровании"
					placeholder="Автоматически"
					hint="Оставьте пустым для добивки как в тетради или введите свои биты."
					plain
				/>
			</div>
			<div class="space-y-3">
				<FieldText
					v-model="cipher"
					label="б) Расшифровать"
					placeholder="13801,15604,14804,2000"
					plain
				/>
				<FieldText
					v-model="trim"
					label="Сколько бит отбросить справа"
					placeholder="Автоматически"
					hint="По умолчанию отбрасывается только неполная группа из пяти бит."
					plain
				/>
			</div>
			<div class="sm:col-span-2">
				<ResetButton :keys="KEYS" />
			</div>
		</section>

		<TaskStatement>
			Используется латинский алфавит, в котором каждая буква представлена двоичной записью её номера.
			Дан рюкзак-ловушка <span class="break-all">B = [{{ weights || '…' }}]</span>, построенный из рюкзака A
			умножением на c = {{ c || '…' }} по модулю n = {{ n || '…' }}. Восстановить исходный рюкзак.
			<span
				v-if="text.trim()"
				class="block break-all"
			>а) Зашифровать {{ text.toUpperCase() }}</span>
			<span
				v-if="cipher.trim()"
				class="block break-all"
			>б) Расшифровать {{ cipher }}</span>
		</TaskStatement>

		<p
			v-if="!key.ok"
			class="error"
		>
			{{ key.error }}
		</p>
		<template v-else>
			<StepCard title="Восстановить исходный рюкзак">
				<SequenceLine
					label="B"
					:values="key.b"
				/>
				<p class="tex-line">
					<TexMath :tex="bezoutTex(key)" />
				</p>
				<p class="tex-line">
					<TexMath :tex="`c^{-1}=${key.c}^{-1}\\bmod ${key.n}=${key.inverse}`" />
				</p>
				<p class="tex-line">
					<TexMath tex="A=c^{-1}\cdot B\bmod n" />
				</p>
				<p
					v-for="(weight, i) in key.b"
					:key="i"
					class="tex-line"
				>
					<TexMath :tex="`a_{${i + 1}}=${key.inverse}\\cdot ${weight}\\bmod ${key.n}=${key.a[i]}`" />
				</p>
				<p class="answer">
					A = ({{ key.a.join(', ') }})
				</p>
				<p class="tex-line">
					<TexMath :tex="`\\sum_{i=1}^{${key.a.length}} a_i=${key.sum}<${key.n}=n`" />
				</p>
				<p class="note">
					Каждый вес A больше суммы всех предыдущих. Поэтому при расшифровании можно выбирать веса от большего к меньшему.
				</p>
			</StepCard>

			<template v-if="encrypted">
				<p
					v-if="!encrypted.ok"
					class="error"
				>
					{{ encrypted.error }}
				</p>
				<StepCard
					v-else
					title="а) Зашифровать"
				>
					<p class="seq">
						X = {{ encrypted.input }} = ({{ encrypted.indices.join(', ') }})
					</p>
					<p class="note">
						A = 0, B = 1, …, Z = 25. Записываем номера по пять бит, затем делим всю строку на блоки по числу весов B.
					</p>
					<SequenceLine
						label="x"
						:values="encrypted.bits.split('').map(Number)"
						:group="LETTER_BITS"
					/>
					<p
						v-if="encrypted.padding"
						class="note"
					>
						Дописываем справа <span class="font-mono">{{ encrypted.padding }}</span>.
						<template v-if="!pad.trim()">
							Лист не задаёт добивку.
							<template v-if="key.b.length === 6">
								Как в тетради, для остатка 00 берём 0001, остальные неполные блоки дополняем нулями.
							</template>
							<template v-else>
								Дополняем неполный блок нулями.
							</template>
						</template>
					</p>
					<p class="tex-line">
						<TexMath :tex="`y_j=\\sum_{i=1}^{${key.b.length}} x_{ji} b_i`" />
					</p>
					<p
						v-for="(block, i) in encrypted.blocks"
						:key="i"
						class="tex-line"
					>
						<span class="seq">(<span
							v-for="(bit, j) in block.bits"
							:key="j"
							:class="{ pad: i * key.b.length + j >= encrypted.bits.length }"
						>{{ j ? ', ' : '' }}{{ bit }}</span>)</span>
						<TexMath :tex="`\\to y_{${i + 1}}=${block.terms.length > 1 ? block.terms.join('+') + '=' : ''}${block.value}`" />
					</p>
					<p class="answer">
						Y = ({{ encrypted.output.join(', ') }})
					</p>
				</StepCard>
			</template>

			<template v-if="decrypted">
				<p
					v-if="!decrypted.ok"
					class="error"
				>
					{{ decrypted.error }}
				</p>
				<StepCard
					v-else
					title="б) Расшифровать"
				>
					<SequenceLine
						label="Y"
						:values="decrypted.input"
					/>
					<p class="tex-line">
						<TexMath tex="z_j=c^{-1}\cdot y_j\bmod n" />
					</p>
					<p class="note">
						Вычитаем из остатка наибольший подходящий вес A. В позициях выбранных весов ставим единицы, в остальных — нули.
					</p>
					<div
						v-for="(block, i) in decrypted.blocks"
						:key="i"
						class="space-y-1"
					>
						<p class="tex-line">
							<TexMath :tex="`z_{${i + 1}}=${key.inverse}\\cdot ${decrypted.input[i]}\\bmod ${key.n}=${block.z}`" />
						</p>
						<p class="tex-line">
							<TexMath :tex="String(block.z)" />
							<TexMath
								v-for="step in decomposition(block.z, block.terms)"
								:key="step"
								:tex="step"
							/>
							<TexMath :tex="`\\Rightarrow x_{${i + 1}}=(${block.bits.split('').join(',')})`" />
						</p>
					</div>
					<p
						v-if="decrypted.padding"
						class="note"
					>
						Отбрасываем добивку справа <span class="font-mono">{{ decrypted.padding }}</span>. Оставшиеся биты группируем по пять.
					</p>
					<SequenceLine
						label="x"
						:values="decrypted.bits.split('').map(Number)"
						:group="LETTER_BITS"
					/>
					<p class="answer">
						X = ({{ decrypted.indices.join(', ') }}) = {{ decrypted.output }}
					</p>
				</StepCard>
			</template>
		</template>
	</div>
</template>
