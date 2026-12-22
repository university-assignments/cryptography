import { findVariant } from './work-1/variants';
import { findVariant2 } from './work-2/variants';
import { findVariant3 } from './work-3/variants';
import { findVariant4 } from './work-4/variants';

/** Страница варианта и отдельное задание используют одно и то же условие. */
export function presetFor (work: number, variant: string)
{
	switch (work)
	{
		case 1: return findVariant(Number(variant));
		case 2: return findVariant2(Number(variant));
		case 3: return findVariant3(Number(variant));
		case 4: return findVariant4(Number(variant));
		default: return undefined;
	}
}
