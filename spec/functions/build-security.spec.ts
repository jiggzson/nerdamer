import nerdamer from '../../src/index';
import { UnsupportedOperationError } from '../../src/core/errors';
import { connectedNumericalFunctions } from '../../src/core/functions/connectFunctions';

type Built = (...n: number[]) => number;
type Buildable = { buildFunction(a?: unknown): Built };
const build = (source: string, args?: unknown): Built =>
	(nerdamer(source) as unknown as Buildable).buildFunction(args);

describe('buildFunction hardening', () => {
	describe('caller-supplied argument names', () => {
		it('never writes argument names into generated source', () => {
			(globalThis as { NERD_PWNED?: boolean }).NERD_PWNED = false;
			// A comma in a single element would declare a second parameter whose default value
			// runs at call time if names were spliced into the source.
			const inject = 'a,b=(Object.assign(globalThis,{NERD_PWNED:true}))';
			try {
				build('0', [inject])(1);
			} finally {
				expect((globalThis as { NERD_PWNED?: boolean }).NERD_PWNED).toBe(false);
				delete (globalThis as { NERD_PWNED?: boolean }).NERD_PWNED;
			}
		});

		it('rejects non-arrays, non-strings and duplicates', () => {
			expect(() => build('x', 'x')).toThrow(UnsupportedOperationError);
			expect(() => build('x', [['x']])).toThrow(UnsupportedOperationError);
			expect(() => build('x', [{ toString: () => 'x' }])).toThrow(UnsupportedOperationError);
			expect(() => build('x', ['x', 'x'])).toThrow(UnsupportedOperationError);
		});

		it('accepts variables that are JavaScript keywords', () => {
			expect(build('2*do+new', ['new', 'do'])(1, 3)).toBe(7);
			expect(build('2*do+new')(3, 1)).toBe(7);
		});

		it('accepts Unicode variable names', () => {
			expect(build('α^2+β', ['β', 'α'])(1, 3)).toBe(10);
			expect(build('α^2+β')(3, 1)).toBe(10);
		});

		it('allows parameters that do not occur in the expression', () => {
			expect(build('x+1', ['unused', 'x'])(100, 2)).toBe(3);
		});
	});

	describe('global scope', () => {
		it('does not let an unbound expression variable read a JavaScript global', () => {
			(globalThis as unknown as Record<string, number>).nerdSecretXYZ = 777;
			try {
				expect(() => build('nerdSecretXYZ', [])).toThrow(UnsupportedOperationError);
			} finally {
				delete (globalThis as unknown as Record<string, number>).nerdSecretXYZ;
			}
		});

		it('treats `this` as an ordinary variable, not the global object', () => {
			expect(build('this*x', ['this', 'x'])(3, 4)).toBe(12);
			expect(() => build('this*x', ['x'])).toThrow(UnsupportedOperationError);
		});
	});

	describe('call-time arity', () => {
		it('ignores extra arguments instead of rebinding imported functions', () => {
			expect(build('sin(x)')(0, 2)).toBe(0);
			expect(build('fact(x)+erf(x)')(0, 2, 3)).toBe(1);
			const hostile = (() => 42) as unknown as number;
			expect(build('cos(x)')(0, hostile)).toBe(1);
		});

		it('leaves missing arguments undefined instead of shifting functions onto variables', () => {
			expect(Number.isNaN(build('fact(x)+erf(x)')())).toBe(true);
		});
	});

	describe('user definitions', () => {
		afterEach(() => {
			nerdamer.clearFunctions(['bsF', 'bsG']);
			nerdamer.clearVars();
			for (const name of ['bsOne', 'bs_pair', 'cosh']) {
				delete connectedNumericalFunctions[name];
			}
		});

		it('compiles functions registered with setFunction (expanded at parse time)', () => {
			nerdamer.setFunction('bsF', ['t'], 't^2+1');
			nerdamer.setFunction('bsG', ['a', 'b'], 'a*b+bsF(a)');
			expect(build('bsF(x)+1')(3)).toBe(11);
			expect(build('bsG(x,y)', ['x', 'y'])(2, 5)).toBe(15);
		});

		it('compiles known values set with setVar and parse-time substitutions', () => {
			nerdamer.setVar('bsK', 5);
			expect(build('bsK*x')(2)).toBe(10);
			expect((nerdamer('x*y', { y: 3 }) as unknown as Buildable).buildFunction()(2)).toBe(6);
		});

		it('calls functions supplied with connect, including overrides of built-ins', () => {
			nerdamer.connect(['bsOne', 'bs_pair'], {
				bsOne: (x: number) => x + 7,
				bs_pair: (a: number, b: number) => a * b,
			});
			expect(build('bs_pair(x,y)+bsOne(y)')(3, 4)).toBe(23);
			nerdamer.connect(['cosh'], { cosh: () => 42 });
			expect(build('cosh(x)')(0)).toBe(42);
		});
	});

	describe('numerics', () => {
		it('still builds and evaluates valid functions', () => {
			expect(build('x^2+y', ['y', 'x'])(1, 3)).toBe(10);
			expect(build('x-y')(9, 7)).toBe(2);
		});

		it('keeps exponent-form literals and named constants intact', () => {
			expect(build('x*1e-30', ['x'])(2)).toBe(2e-30);
			expect(build('pi*x+e', ['x'])(2)).toBeCloseTo(2 * Math.PI + Math.E, 12);
		});
	});
});
