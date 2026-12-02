import nerdamer from '../src/index';

// Regression specs for the buildFunction code-injection / global-read hardening.
// On an unpatched nerdamer (<= 2.1.0) the first two specs fail.
describe('buildFunction argument hardening', () => {
	it('does not execute injected code in argument names', () => {
		(globalThis as { NERD_PWNED?: boolean }).NERD_PWNED = false;
		// One array element with a comma declares two parameters, the second with a
		// default-value expression that runs when the compiled function is called. Plain JS,
		// so an unpatched build compiles and executes it.
		const inject = 'a,b=(Object.assign(globalThis,{NERD_PWNED:true}))';
		try {
			(nerdamer('0') as unknown as { buildFunction(a: string[]): (...n: number[]) => number })
				.buildFunction([inject])(1);
		} catch {
			// a patched build rejects the name before compiling
		}
		expect((globalThis as { NERD_PWNED?: boolean }).NERD_PWNED).toBe(false);
	});

	it('rejects non-string and reserved argument names', () => {
		const e = nerdamer('x') as unknown as { buildFunction(a: unknown): unknown };
		expect(() => e.buildFunction([['x']])).toThrow();
		expect(() => e.buildFunction([{ toString: () => 'x' }])).toThrow();
		expect(() => e.buildFunction(['new'])).toThrow();
		expect(() => e.buildFunction('x')).toThrow();
	});

	it('does not let an unbound expression variable read a JavaScript global', () => {
		(globalThis as unknown as Record<string, number>).nerdSecretXYZ = 777;
		try {
			expect(() =>
				(nerdamer('nerdSecretXYZ') as unknown as { buildFunction(a: string[]): () => number })
					.buildFunction([])()
			).toThrow();
		} finally {
			delete (globalThis as unknown as Record<string, number>).nerdSecretXYZ;
		}
	});

	it('still builds and evaluates valid functions', () => {
		const f = nerdamer('x^2+y') as unknown as { buildFunction(a: string[]): (...n: number[]) => number };
		expect(f.buildFunction(['y', 'x'])(1, 3)).toEqual(10);
		expect((nerdamer('x-y') as unknown as { buildFunction(): (...n: number[]) => number }).buildFunction()(9, 7)).toEqual(2);
	});
});
