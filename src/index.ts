import packageInfo from '../package.json';

import { factor, pfactor, pfactord, polyFactors } from './algebra/factor/factor';
import { gcd, lcm } from './algebra/gcd/gcd';
import { groebner } from './algebra/groebner';
import { partfrac } from './algebra/partfrac';
import { simplify } from './algebra/simplify/simplify';
import { completeSquare } from './api/algebra';
import * as functionCategories from './api/constants';
import { buildFunction } from './api/core';
import { C, S } from './calculus/fresnel';
import { ilaplace } from './calculus/laplace/ilaplace';
import { laplace } from './calculus/laplace/laplace';
import { limit } from './calculus/limit/limit';
import { taylor } from './calculus/taylor';
import { assume, getAssumptions } from './core/classes/assumption/assume';
import { Assumption } from './core/classes/assumption/Assumption';
import { Collection } from './core/classes/collection/Collection';
import { Dictionary } from './core/classes/dictionary/Dictionary';
import { Equation } from './core/classes/equation/Equation';
import { Expression } from './core/classes/expression/Expression';
import { symbols } from './core/classes/expression/shortcuts';
import { requireMatrix } from './core/classes/matrix/dispatch';
import { determinant, invert, nullspace } from './core/classes/matrix/functions';
import { Matrix } from './core/classes/matrix/Matrix';
import { imatrix } from './core/classes/matrix/utils';
import { callFunction } from './core/classes/parser/operations/functions';
import { Parser } from './core/classes/parser/Parser';
import { assign, unassign } from './core/classes/parser/scripting/scope';
import {
	coeffs,
	content,
	deg,
	div as polynomialDiv,
	divide as polynomialDivide,
} from './core/classes/polynomial/functions';
import { Polynomial } from './core/classes/polynomial/Polynomial';
import { Rational } from './core/classes/rational/Rational';
import { ValuesSet } from './core/classes/valuesSet/ValuesSet';
import { cross, dot } from './core/classes/vector/functions';
import { Vector } from './core/classes/vector/Vector';
import { toParserEntities } from './core/common/functions/structuredEntityUtils';
import { dataTypes } from './core/constants/entityTypes';
import { PARSER_CONSTANTS } from './core/constants/parserValues';
import { Converter } from './core/converters/Converter';
import { mathFunctionRegistry } from './core/dispatch';
import * as errors from './core/errors';
import {
	arg,
	conjugate,
	csgn,
	imagPart,
	polarForm,
	realPart,
	rectForm,
} from './core/functions/complex';
import { connectFunctions } from './core/functions/connectFunctions';
import { expand } from './core/functions/expand/expand';
import { setFunction as registerFunction } from './core/functions/setFunction';
import { subst, uSub, uUnSub } from './core/functions/subst';
import { registerNerdamerFunctions } from './core/nerdamerFunctions';
import { alias, clearWarnings, getWarnings, setConsoleWarnings, setWarningHandler, warn } from './core/warnings';
import { defint } from './math/defint/defint';
import { hypot, line } from './math/geometry';
import {
	abs,
	cbrt,
	ceiling,
	contains,
	dirac,
	doubleFactorial,
	exp,
	factorial,
	fibonacci,
	floor,
	heaviside,
	step,
	rect,
	tri,
	radians,
	degrees,
	log,
	log10,
	matrix,
	parens,
	max,
	min,
	mod,
	modInv,
	nthroot,
	numeric,
	round,
	significant,
	sign,
	sqrt,
	scientific,
} from './math/index';
import { product, sum } from './math/series';
import {
	cos,
	sin,
	tan,
	acos,
	asin,
	atan,
	atan2,
	sec,
	csc,
	cot,
	asec,
	acsc,
	acot,
	cosh,
	sinh,
	tanh,
	acosh,
	asinh,
	atanh,
	sech,
	csch,
	coth,
	asech,
	acsch,
	acoth,
} from './math/trig';
import { trunc } from './math/trunc';
import {
	append,
	binom,
	continuedFraction,
	difference,
	intersection,
	intersects,
	isprime,
	isSubset,
	nextprime,
	powmod,
	union,
} from './math/utils';
import { SolutionSet } from './solve/classes/SolutionSet';
import { roots, solve } from './solve/solve';
import { solveSystem } from './solve/solveSystem';
import {
	Chi,
	Ci,
	Ei,
	erf,
	erfc,
	gamma,
	gammaIncomplete,
	gammaIncompleteLower,
	Li,
	Shi,
	Si,
	sinc,
} from './special';
import {
	mean,
	median,
	mode,
	smpstdev,
	smpvar,
	stdev,
	variance,
	zscore,
} from './statistics';

import type {
	OptionsObject,
	ParserConstants,
	ParserValuesObject,
	TextOptions,
} from './core/classes/parser/types';
import type { NumericalFunctionSource } from './core/functions/connectFunctions';
import type { ExpressionInput, NerdamerInput, ParserEntity } from './core/types';
import type { WarningHandler } from './core/warnings';

export type TeXOptions = OptionsObject | 'decimal' | 'decimals';
export type { CompleteSquareResult } from './algebra/utils';
export type {
	SubstitutionMap,
	USubstitutionResult,
} from './core/functions/subst';
export type { TextOptions };
export type { NerdamerWarning, WarningHandler } from './core/warnings';

registerNerdamerFunctions();

// -----------------------------------------------------------------------------
// Full-package instance API
// -----------------------------------------------------------------------------
//
// Core classes stay independent of the higher-level algebra, calculus, and solver
// modules. The main Nerdamer entry point adds those capabilities here, where the
// complete package is available.

/** Scalar-only methods exposed by the full package on parsed results. */
interface ScalarApi {
	/**
	 * Compiles this value to a native JavaScript-number function when the parsed result
	 * is an Expression.
	 *
	 * Structured parser results expose this method so values returned by `nerdamer(...)`
	 * have one consistent TypeScript interface, but they cannot be compiled as scalar
	 * functions and throw {@link core!UnexpectedDataType} when called.
	 *
	 * @param argsArray - Optional variable names in positional call order.
	 * @returns A JavaScript-number function compiled from the scalar expression.
	 */
	buildFunction(argsArray?: string[]): (...args: number[]) => number;
}

/** Methods supplied by the full package as chainable instance operations. */
interface ChainableApi<T> extends ScalarApi {
	diff(variable?: ExpressionInput, n?: Expression | number): T;
	expand(): T;
	factor(): T;
	integrate(variable?: ExpressionInput): T;
	numeric(precision?: ExpressionInput): T;
	simplify(): T;
	subst(value: ExpressionInput, withValue: ExpressionInput): T;
}

// TypeScript needs declarations for methods that are attached at runtime below.
// Native class methods remain authoritative when a class already implements one.
declare module './core/classes/expression/Expression' {
	interface Expression {
		/**
		 * Differentiates this expression symbolically.
		 *
		 * @param variable - Variable to differentiate with respect to. When omitted, the
		 * derivative implementation selects the first variable present in the expression.
		 * @param n - Derivative order. The derivative implementation uses first order when omitted.
		 * @returns The symbolic derivative; the receiver is not modified.
		 */
		diff(variable?: ExpressionInput, n?: Expression | number): Expression;
		factor(): Expression;
		integrate(variable?: ExpressionInput): Expression;
		numeric(precision?: ExpressionInput): Expression;
		simplify(): Expression;

		/** Converts this expression to TeX using Nerdamer's converter. */
		toTeX(options?: TeXOptions): string;

		/** Converts this expression through Nerdamer's text converter. */
		toText(): string;

		/** Legacy alias for TeX conversion. */
		latex(options?: TeXOptions): string;

		/** Returns whether this expression's numeric multiplier is fractional. */
		isFraction(): boolean;

		/** Returns whether this expression contains an integral. */
		hasIntegral(): boolean;

		/** Creates an equation with this expression on the left-hand side. */
		equals(value: ExpressionInput): Equation;

		/**
		 * Solves the equation formed by setting this expression equal to zero.
		 *
		 * @param variable - Variable to solve for.
		 * @returns The solver's {@link SolutionSet}, including any exclusions or root metadata it preserves.
		 */
		solveFor(variable: ExpressionInput): SolutionSet;
	}
}

declare module './core/classes/matrix/Matrix' {
	interface Matrix extends ChainableApi<Matrix> { }
}

declare module './core/classes/vector/Vector' {
	interface Vector extends ChainableApi<Vector> { }
}

declare module './core/classes/collection/Collection' {
	interface Collection extends ChainableApi<Collection> { }
}

declare module './core/classes/dictionary/Dictionary' {
	interface Dictionary extends ChainableApi<Dictionary> { }
}

// ValuesSet uses polymorphic `this` for the methods supplied only by the full
// package so subclasses such as SolutionSet keep their concrete result type.
declare module './core/classes/valuesSet/ValuesSet' {
	interface ValuesSet extends ScalarApi {
		diff(variable?: ExpressionInput, n?: Expression | number): this;
		factor(): this;
		integrate(variable?: ExpressionInput): this;
		numeric(precision?: ExpressionInput): this;
		simplify(): this;
		subst(value: ExpressionInput, withValue: ExpressionInput): this;
	}
}

declare module './core/classes/equation/Equation' {
	interface Equation extends ChainableApi<Equation> {
		/**
		 * Solves this equation for the requested variable.
		 *
		 * @remarks
		 * The solver works from the equation's residual form, `LHS - RHS = 0`, and
		 * returns Nerdamer's {@link SolutionSet}. The equation itself is not modified.
		 *
		 * @param variable - Variable to solve for.
		 * @returns The solver's solution set, including exclusions or root metadata it preserves.
		 */
		solveFor(variable: ExpressionInput): SolutionSet;
	}
}

type ApiClass = { prototype: object };
type ApiMethod = (...args: never[]) => unknown;
type ApiEnumerable = {
	copy(): ApiEnumerable;
	each(callback: (e: ParserEntity) => ParserEntity): ApiEnumerable;
};

/**
 * Adds selected root functions as instance methods without changing the source classes.
 * Existing class methods win, so a class can keep a more specific implementation.
 *
 * The root functions named in `wholeMethods` receive equations, vectors and matrices whole
 * rather than element by element, as diff and integrate count an omitted variable across all
 * of the value.
 */
function extendApi(
	classes: ApiClass[],
	methods: Record<string, ApiMethod>,
	scalarMethods: Record<string, ApiMethod> = {},
	wholeMethods: readonly string[] = []
): void {
	for (const cls of classes) {
		const prototype = cls.prototype as Record<string, unknown>;

		for (const methodName in methods) {
			// Keep native implementations such as Matrix.expand().
			if (!(methodName in prototype)) {
				const method = methods[methodName] as (
					input: NerdamerInput,
					...args: NerdamerInput[]
				) => ParserEntity;
				const whole = wholeMethods.includes(methodName);

				Object.defineProperty(prototype, methodName, {
					configurable: true,
					writable: true,
					value: function (this: ParserEntity, ...args: NerdamerInput[]) {
						const apply = (value: ParserEntity): ParserEntity => {
							let retval: ParserEntity;

							if (
								whole &&
								(Equation.isEquation(value) ||
									Vector.isVector(value) ||
									Matrix.isMatrix(value))
							) {
								retval = method(value, ...args);
							}
							// Equations are not enumerable, but transformations apply to both sides.
							else if (Equation.isEquation(value)) {
								retval = value.each(e => apply(e));
							} else if (value.isEnumerable) {
								// Structured values receive the operation element-wise on a copy.
								const enumerable = value as unknown as ApiEnumerable;
								retval = enumerable.copy().each(e => apply(e)) as unknown as ParserEntity;
							} else {
								// Scalar expressions can be passed directly to the root function.
								retval = method(value, ...args);
							}

							return retval;
						};

						return apply(this);
					},
				});
			}
		}

		for (const methodName in scalarMethods) {
			if (!(methodName in prototype)) {
				const method = scalarMethods[methodName] as (
					input: Expression,
					...args: unknown[]
				) => unknown;

				Object.defineProperty(prototype, methodName, {
					configurable: true,
					writable: true,
					value: function (this: ParserEntity, ...args: unknown[]) {
						if (!Expression.isExpression(this)) {
							throw new errors.UnexpectedDataType(
								errors.message('expressionExpected', {
									type: dataTypes[this.dataType] ?? this.dataType,
								})
							);
						}
						return method(this, ...args);
					},
				});
			}
		}
	}
}

// -----------------------------------------------------------------------------
// Shared conversion helpers
// -----------------------------------------------------------------------------

const latexConverter = new Converter();
const textConverter = new Converter('text');

function normalizeTeXOptions(options?: TeXOptions): OptionsObject | undefined {
	let retval: OptionsObject | undefined;
	if (typeof options === 'string') {
		retval = { decimal: true };
	} else if (options?.decimals === true && !('decimal' in options)) {
		retval = { ...options, decimal: true };
	} else {
		retval = options;
	}
	return retval;
}

// -----------------------------------------------------------------------------
// Main callable API
// -----------------------------------------------------------------------------

/**
 * Parses Nerdamer notation into a supported parser entity.
 *
 * The returned runtime type depends on the notation and can be an
 * {@link Expression}, equation, or structured parser value. Most type-specific methods
 * still require the corresponding class guard. Full-package methods declared across all
 * parser results can be called directly; scalar-only methods such as `buildFunction()`
 * reject structured results at runtime.
 *
 * @remarks
 * Entries in `values` are substituted while parsing and take precedence over
 * known parser values, including otherwise restricted names. Parser and
 * registration settings are shared by this module-level Nerdamer instance.
 *
 * @param e - Expression-compatible input to parse.
 * @param values - Optional name-to-value substitutions for this parse.
 * @returns The parsed {@link ParserEntity}; inspect its runtime type when the
 * input can produce more than an Expression.
 *
 * @example
 * ```ts
 * nerdamer('x+2*x+1').text(); 						// '1+3*x'
 * nerdamer('2*[a, b, 3]').text(); 					// '[2*a, 2*b, 6]'
 * nerdamer('x+6*y+a', {x: 1, y: 2, a:'t'}).text(); // '13+t'
 *
 * // Evaluation allows even restricted variables to be overridden
 * nerdamer('e+pi', {π: 1, e: 2}).text(); // '2+pi'
 * ```
 */
function nerdamer(e: ExpressionInput, values?: ParserValuesObject): ParserEntity {
	return Parser.parse(e, values);
}

// -----------------------------------------------------------------------------
// Full-package Expression and Equation methods
// -----------------------------------------------------------------------------

/**
 * Solves this expression for the requested variable.
 */
Expression.prototype.solveFor = function (
	this: Expression,
	variable: ExpressionInput
): SolutionSet {
	return solve(this, variable);
};

/**
 * Solves this equation for the requested variable without modifying the equation.
 *
 * @param variable - Variable to solve for.
 * @returns The solver's {@link SolutionSet}.
 */
Equation.prototype.solveFor = function (
	this: Equation,
	variable: ExpressionInput
): SolutionSet {
	return solve(this, variable);
};

/**
 * Converts the expression to TeX.
 */
Expression.prototype.toTeX = function (this: Expression, options?: TeXOptions): string {
	return latexConverter.convert(this, normalizeTeXOptions(options));
};

/**
 * Converts the expression to formatted text.
 */
Expression.prototype.toText = function (this: Expression): string {
	return textConverter.convert(this);
};

/** Legacy TeX conversion alias. */
Expression.prototype.latex = function (this: Expression, options?: TeXOptions): string {
	return latexConverter.convert(this, normalizeTeXOptions(options));
};

/** Legacy fractional-multiplier check. */
Expression.prototype.isFraction = function (this: Expression): boolean {
	return !this.getMultiplier().isInteger();
};

/** Legacy integral-presence check. */
Expression.prototype.hasIntegral = function (this: Expression): boolean {
	return this.hasFunction('integrate', true);
};

/** Legacy equation-building helper. */
Expression.prototype.equals = function (this: Expression, value: ExpressionInput): Equation {
	return new Equation(this, Expression.create(value));
};

// -----------------------------------------------------------------------------
// Parsing and conversion
// -----------------------------------------------------------------------------

/**
 * Formats a parser entity or notation string as TeX or normalized text.
 *
 * @param e - Parser entity or notation string to format.
 * @param type - Output format. Defaults to `'TeX'`.
 * @returns Formatted text without modifying an entity input.
 *
 * @example
 * ```ts
 * const f = nerdamer('x^2+1+2*x');
 * nerdamer.pretty(f, 'text'); 					// 'x^2+2*x+1'
 * nerdamer.pretty(f, 'TeX'); 					// 'x^{2}+2 \\cdot x+1'
 * nerdamer.pretty('a*x+b*x^2+cos(x)', 'text'); // 'cos(x)+a*x+b*x^2'
 * ```
 */
// Some root functions are library functions that take parsed values. Wrapped with
// parseArguments, they parse string and number arguments first, as the rest of the API
// does, so nerdamer.gamma(5) and nerdamer.trace('matrix([1,2],[3,4])') work.
// Other arguments, such as parsed values and arrays, reach the function unchanged.
// `name` is the name in error messages, and `target` the library function apiTarget
// reports when `fn` wraps it.
type Parseable<P extends unknown[]> = { [K in keyof P]: P[K] | string | number | bigint };
const parsedTargets = new WeakMap<object, object>();
const parseArgument = (arg: unknown): unknown =>
	typeof arg === 'string' || typeof arg === 'number' || typeof arg === 'bigint'
		? Parser.parse(String(arg))
		: arg;
function parseArguments<A extends unknown[], R>(
	name: string,
	fn: (...args: A) => R,
	target: object = fn
): (...args: Parseable<A>) => R {
	const wrapper = (...args: Parseable<A>) => {
		// fn.length counts the parameters before the first optional one.
		if (args.length < fn.length) {
			throw new errors.ParserError(
				errors.message('functionMinArgs', {
					function: name,
					min: String(fn.length),
					actual: String(args.length),
				})
			);
		}
		// Strings and numbers are now parsed values, which is what fn takes.
		return fn(...(args.map(parseArgument) as A));
	};
	parsedTargets.set(wrapper, target);
	return wrapper;
}

nerdamer.pretty = function (e: ParserEntity | string, type: 'TeX' | 'text' = 'TeX') {
	const converter = type === 'TeX' ? latexConverter : textConverter;
	return converter.convert(e);
};

/**
 * Parses the supported TeX subset into a Nerdamer parser entity.
 *
 * @param TeX - TeX source accepted by {@link Converter.fromTeX}.
 * @returns The parsed parser entity. Not every TeX construct is supported.
 *
 * @example
 * ```ts
 * nerdamer.convertFromLaTeX('x^{2}+2 \\cdot x+1').text(); // '1+2*x+x^2'
 * ```
 */
nerdamer.convertFromLaTeX = function (TeX: string) {
	return latexConverter.fromTeX(TeX);
};

/**
 * Converts an expression to TeX math markup without requiring the caller to construct a converter.
 * String input follows the legacy source-preserving path before symbolic normalization;
 * entity input keeps ordinary structured Converter behavior.
 *
 * @param expression - Parser entity or notation string to format.
 * @param options - Converter formatting options. The legacy `'decimal'`, `'decimals'`,
 * and `decimals: true` spellings are normalized to the 2.0 `decimal: true` option.
 * Decimal conversion uses the evaluated Converter path.
 * @returns TeX math markup generated by the shared converter.
 */
nerdamer.convertToTeX = function (
	expression: ParserEntity | string,
	options?: TeXOptions
) {
	let conversionOptions = normalizeTeXOptions(options);
	if (typeof expression === 'string' && !conversionOptions?.decimal) {
		conversionOptions = { ...(conversionOptions ?? {}), preserveSource: true };
	}
	return latexConverter.convert(expression, conversionOptions);
};

/**
 * Legacy alias for {@link nerdamer.convertToTeX}.
 *
 * @deprecated Use {@link nerdamer.convertToTeX} for TeX math output.
 */
nerdamer.convertToLaTeX = nerdamer.convertToTeX;

// -----------------------------------------------------------------------------
// Configuration and parser state
// -----------------------------------------------------------------------------

/**
 * Registers a symbolic function using the legacy public signature.
 *
 * Calls subsequently parsed with `name` substitute their arguments into `body`
 * in the supplied order. Registration changes shared parser state.
 *
 * @param name - Function name.
 * @param args - Argument names in call order.
 * @param body - Symbolic function body.
 * @returns The root `nerdamer` function for chaining.
 */
nerdamer.setFunction = function (name: string, args: string[], body: string) {
	registerFunction({
		type: 'symbolic',
		name,
		argsOrder: args,
		fn: body,
	});
	return nerdamer;
};

/**
 * Removes user-defined parser functions without affecting built-in functions.
 *
 * @param names - Optional function names to remove. Omit to clear all user functions.
 * @returns The root nerdamer function for chaining.
 */
nerdamer.clearFunctions = function (names?: string[]) {
	for (const name of Object.keys(mathFunctionRegistry)) {
		if (mathFunctionRegistry[name].level === 'user' && (!names || names.includes(name))) {
			delete mathFunctionRegistry[name];
		}
	}
	return nerdamer;
};

/**
 * Imports numerical implementations from another library while preserving Nerdamer's symbolic
 * representation of the selected functions.
 *
 * Imported functions are used by numerical evaluation and by `buildFunction()`. New function
 * names remain symbolic during ordinary parsing; existing Nerdamer functions retain their
 * symbolic simplification rules.
 *
 * @param names - Function names to import from `source`.
 * @param source - Object containing numerical functions, such as a mathjs instance.
 * @returns The root `nerdamer` function for chaining.
 *
 * @example
 * ```ts
 * nerdamer.connect(['cos'], math);
 * nerdamer('cos(x)').text();                    // 'cos(x)'
 * nerdamer('cos(x)').evaluate({ x: 0 }).text(); // '1'
 * ```
 */
nerdamer.connect = function (
	names: readonly string[],
	source: NumericalFunctionSource
) {
	connectFunctions(names, source);
	return nerdamer;
};

/**
 * Registers or removes a parser constant using the legacy public entry point.
 *
 * Numeric values are converted to exact rational text before registration so
 * they do not introduce decimal-formatting intent. The string `'delete'`
 * removes the constant. Registration changes shared parser state.
 *
 * @param name - Constant name.
 * @param value - Constant value, or deprecated `'delete'` to remove it.
 * @returns The root `nerdamer` function for chaining.
 */
nerdamer.setConstant = function (name: string, value: number | string) {
	if (value === 'delete') {
		warn('api.deprecatedDelete', errors.message('deprecatedDeleteWarning', { function: 'setConstant' }));
	}
	let constantValue = value === 'delete' ? '' : String(value);

	// Legacy setConstant treats numeric values as exact constants rather than
	// carrying decimal formatting intent into expressions that use them.
	if (typeof value === 'number') {
		const rational = Rational.create(String(value));
		constantValue =
			rational.denominator === 1n
				? String(rational.numerator)
				: `${rational.numerator}/${rational.denominator}`;
	}

	Parser.setConstants({ [name]: constantValue });
	return nerdamer;
};

/**
 * Returns the current text registered for a parser constant.
 *
 * Built-in constants are generated at the active precision before being returned.
 * As in the legacy API, an unknown constant is reported as the string `'undefined'`.
 *
 * @param name - Constant name to read.
 * @returns The registered constant text.
 */
nerdamer.getConstant = function (name: string) {
	const constants = PARSER_CONSTANTS as ParserConstants;
	const constant = constants[name];
	return String(typeof constant === 'function' ? constant() : constant);
};

/**
 * Readonly categories of built-in function names.
 *
 * Shares the exact frozen name lists exported by `nerdamer/constants`.
 * Unlike `getConstant()`, these groups do not inspect or modify parser values.
 */
nerdamer.constants = Object.freeze({ ...functionCategories });

/**
 * Changes one or more shared parser settings.
 *
 * The legacy `PRECISION` setting is routed through {@link Parser.setPrecision} so Decimal-backed
 * calculations and the finite-precision `pi` and `e` constants remain synchronized.
 *
 * @param setting - Setting name or settings object accepted by {@link Parser.set}.
 * @param value - Value used when `setting` is a single name.
 * @returns The root `nerdamer` function for chaining.
 */
nerdamer.set = function (
	setting: string | OptionsObject,
	value?: boolean | string | number | bigint
) {
	if (setting === 'PRECISION') {
		Parser.setPrecision(Number(value));
	} else if (typeof setting === 'object' && 'PRECISION' in setting) {
		const { PRECISION, ...remainingSettings } = setting;
		Parser.set(remainingSettings);
		Parser.setPrecision(Number(PRECISION));
	} else {
		Parser.set(setting, value);
	}
	return nerdamer;
};

/**
 * Reads the current value of a shared parser setting.
 *
 * `PRECISION` mirrors the root setter's special handling and is read from the
 * shared Rational/Decimal precision. Other settings delegate to the parser.
 *
 * @param setting - Parser setting to read.
 * @returns The setting's current value.
 */
nerdamer.get = function (
	setting: Parameters<typeof Parser.get>[0] | 'PRECISION'
) {
	let retval;
	if (setting === 'PRECISION') {
		retval = Parser.getPrecision();
	} else {
		retval = Parser.get(setting);
	}
	return retval;
};

/** Returns a detached snapshot of a registered parser operator. */
nerdamer.getOperator = function (symbol: string) {
	return Parser.getOperator(symbol);
};

/** Returns whether Nerdamer currently reserves a variable or symbol name. */
nerdamer.isReserved = function (name: string) {
	return Parser.isReserved(name);
};

/** Registers or updates a parser operator and returns the root API for chaining. */
nerdamer.setOperator = function (
	operator: Parameters<typeof Parser.setOperator>[0],
	action?: Parameters<typeof Parser.setOperator>[1]
) {
	Parser.setOperator(operator, action);
	return nerdamer;
};

/** Aliases an existing parser operator and returns the root API for chaining. */
nerdamer.aliasOperator = function (symbol: string, alias: string) {
	Parser.aliasOperator(symbol, alias);
	return nerdamer;
};

/**
 * Sets a known parser value. Unlike a constant, a known value can be overridden
 * by the values object supplied to a parse call.
 *
 * @param name - Known-value name.
 * @param value - Value to assign, or deprecated `'delete'` to remove the assignment.
 * @returns Nothing. This operation changes shared parser state.
 */
nerdamer.setVar = function (name: string, value: number | string | 'delete') {
	if (value === 'delete') {
		warn('api.deprecatedDelete', errors.message('deprecatedDeleteWarning', { function: 'setVar' }));
		unassign(name);
	} else {
		assign(name, String(value));
	}
};

/**
 * Clears all known parser values.
 *
 * @returns The nerdamer function for chaining.
 */
nerdamer.clearVars = function () {
	for (const name of Object.keys(Parser.KNOWN_VALUES)) {
		unassign(name);
	}

	return nerdamer;
};

/**
 * Returns a snapshot of all known parser values in text or TeX form.
 *
 * @param option - Output format. Defaults to `'text'`.
 * @returns A new record keyed by known-value name.
 */
nerdamer.getVars = function (option: 'LaTeX' | 'text' = 'text') {
	const converter = option === 'LaTeX' ? latexConverter : textConverter;
	const retval: Record<string, string> = {};

	for (const name of Object.keys(Parser.KNOWN_VALUES)) {
		retval[name] = converter.convert(Parser.KNOWN_VALUES[name]);
	}

	return retval;
};

/**
 * Lists currently registered parser functions by registration level.
 *
 * @returns New `user` and `system` name arrays reflecting current shared state.
 */
nerdamer.functions = function () {
	const retval: { user: string[]; system: string[] } = { user: [], system: [] };

	for (const x in mathFunctionRegistry) {
		const f = mathFunctionRegistry[x];
		retval[f.level].push(x);
	}

	return retval;
};

// -----------------------------------------------------------------------------
// Root utilities and compatibility namespaces
// -----------------------------------------------------------------------------

/** Creates frozen plain-variable Expressions keyed by their requested names. */
nerdamer.symbols = symbols;

/**
 * Returns the package version declared by this Nerdamer build.
 * @returns The semantic version string.
 *
 * @example
 * ```ts
 * nerdamer.version(); // '2.1.0'
 * ```
 */
nerdamer.version = function () {
	return packageInfo.version;
};

/**
 * Runtime namespace containing Nerdamer's public error constructors.
 *
 * Use these constructors for reliable `instanceof` checks when calling the
 * compatibility root API.
 */
nerdamer.errors = errors;

/**
 * Compiles an expression into a native JavaScript-number function.
 *
 * @remarks
 * This uses dynamic JavaScript function construction and may be unavailable under
 * a strict Content Security Policy. It favors native-number throughput over
 * Nerdamer's exact or arbitrary-precision arithmetic. Scalar function calls are linked
 * to explicit numerical implementations; symbolic-only or structured operations that
 * survive to this stage are rejected rather than compiled incorrectly. When `argsArray`
 * is omitted, variable names are sorted alphabetically.
 *
 * Values returned by `nerdamer(...)` also expose `buildFunction()` for convenient
 * chaining. That form succeeds only when the parsed result is an Expression; structured
 * results throw {@link core!UnexpectedDataType} instead of compiling their members.
 *
 * @param x - Expression to compile.
 * @param argsArray - Optional argument names in call order.
 * @returns A numeric function accepting and returning JavaScript numbers.
 * @throws {@link core!UnsupportedOperationError} If a surviving function has no faithful
 * JavaScript-number implementation, if `argsArray` is not an array of distinct strings, or if
 * the expression has a free variable that is not listed in `argsArray`.
 *
 * @example
 * ```ts
 * nerdamer.buildFunction('x-y')(9, 7);				// 2
 * nerdamer.buildFunction('x-y', ['y', 'x'])(9, 7);	// -2
 * nerdamer.buildFunction('erf(x)+2')(9)				// 3
 * nerdamer('cos(x)').buildFunction(['x'])(0);			// 1
 * ```
 */
nerdamer.buildFunction = buildFunction;

/**
 * Compatibility registry of selected Nerdamer constructors and the shared Parser instance.
 *
 * @remarks
 * This registry is retained as a supported compatibility interface for 2.0. Typed code
 * should prefer the documented package subpaths, which provide domain-specific and advanced
 * import paths without relying on registry membership.
 */
nerdamer.classes = {
	Expression,
	Rational,
	Polynomial,
	Matrix,
	Vector,
	Collection,
	Converter,
	Dictionary,
	ValuesSet,
	SolutionSet,
	Assumption,
	Equation,
	instance: {
		Parser: Parser,
	},
};

// -----------------------------------------------------------------------------
// Mathematical root API
// -----------------------------------------------------------------------------

// Trigonometric functions
nerdamer.cos = cos;
nerdamer.sin = sin;
nerdamer.tan = tan;
nerdamer.acos = acos;
nerdamer.asin = asin;
nerdamer.atan = atan;
const arccos: (x: ExpressionInput) => Expression = acos;
/**
 * Alias for `nerdamer.acos`.
 *
 * @example
 * ```ts
 * nerdamer.arccos('1/2').text(); // "1/3*pi"
 * ```
 */
nerdamer.arccos = arccos;
const arcsin: (x: ExpressionInput) => Expression = asin;
/**
 * Alias for `nerdamer.asin`.
 *
 * @example
 * ```ts
 * nerdamer.arcsin('1/2').text(); // "1/6*pi"
 * ```
 */
nerdamer.arcsin = arcsin;
const arctan: (x: ExpressionInput) => Expression = atan;
/**
 * Alias for `nerdamer.atan`.
 *
 * @example
 * ```ts
 * nerdamer.arctan(1).text(); // "1/4*pi"
 * ```
 */
nerdamer.arctan = arctan;
nerdamer.atan2 = atan2;
nerdamer.sec = sec;
nerdamer.csc = csc;
nerdamer.cot = cot;
nerdamer.asec = asec;
nerdamer.acsc = acsc;
nerdamer.acot = acot;
const arcsec: (x: ExpressionInput) => Expression = asec;
/**
 * Alias for `nerdamer.asec`.
 *
 * @example
 * ```ts
 * nerdamer.arcsec(2).text(); // "(1/3)*pi"
 * ```
 */
nerdamer.arcsec = arcsec;
const arccsc: (x: ExpressionInput) => Expression = acsc;
/**
 * Alias for `nerdamer.acsc`.
 *
 * @example
 * ```ts
 * nerdamer.arccsc(2).text(); // "(1/6)*pi"
 * ```
 */
nerdamer.arccsc = arccsc;
const arccot: (x: ExpressionInput) => Expression = acot;
/**
 * Alias for `nerdamer.acot`.
 *
 * @example
 * ```ts
 * nerdamer.arccot(1).text(); // "(1/4)*pi"
 * ```
 */
nerdamer.arccot = arccot;

// Hyperbolic functions
nerdamer.cosh = cosh;
nerdamer.sinh = sinh;
nerdamer.tanh = tanh;
nerdamer.acosh = acosh;
nerdamer.asinh = asinh;
nerdamer.atanh = atanh;
const arccosh: (x: ExpressionInput) => Expression = acosh;
/**
 * Alias for `nerdamer.acosh`.
 *
 * @example
 * ```ts
 * nerdamer.arccosh('x').text(); // "acosh(x)"
 * ```
 */
nerdamer.arccosh = arccosh;
const arcsinh: (x: ExpressionInput) => Expression = asinh;
/**
 * Alias for `nerdamer.asinh`.
 *
 * @example
 * ```ts
 * nerdamer.arcsinh('x').text(); // "asinh(x)"
 * ```
 */
nerdamer.arcsinh = arcsinh;
const arctanh: (x: ExpressionInput) => Expression = atanh;
/**
 * Alias for `nerdamer.atanh`.
 *
 * @example
 * ```ts
 * nerdamer.arctanh('x').text(); // "atanh(x)"
 * ```
 */
nerdamer.arctanh = arctanh;
nerdamer.sech = sech;
nerdamer.csch = csch;
nerdamer.coth = coth;
nerdamer.asech = asech;
nerdamer.acsch = acsch;
nerdamer.acoth = acoth;
const arcsech: (x: ExpressionInput) => Expression = asech;
/**
 * Alias for `nerdamer.asech`.
 *
 * @example
 * ```ts
 * nerdamer.arcsech('x').text(); // "asech(x)"
 * ```
 */
nerdamer.arcsech = arcsech;
const arccsch: (x: ExpressionInput) => Expression = acsch;
/**
 * Alias for `nerdamer.acsch`.
 *
 * @example
 * ```ts
 * nerdamer.arccsch('x').text(); // "acsch(x)"
 * ```
 */
nerdamer.arccsch = arccsch;
const arccoth: (x: ExpressionInput) => Expression = acoth;
/**
 * Alias for `nerdamer.acoth`.
 *
 * @example
 * ```ts
 * nerdamer.arccoth('x').text(); // "acoth(x)"
 * ```
 */
nerdamer.arccoth = arccoth;

// Elementary and numeric functions
nerdamer.log = log;
nerdamer.log10 = log10;
nerdamer.radians = radians;
nerdamer.degrees = degrees;
nerdamer.exp = exp;
nerdamer.sqrt = sqrt;
nerdamer.cbrt = cbrt;
nerdamer.nthroot = nthroot;
nerdamer.numeric = numeric;
nerdamer.abs = abs;
nerdamer.sign = sign;
nerdamer.min = min;
nerdamer.max = max;
nerdamer.round = round;
nerdamer.significant = significant;
nerdamer.floor = floor;
const ceil: (x: ExpressionInput) => Expression = ceiling;
/**
 * Rounds a value up to the nearest integer.
 *
 * @example
 * ```ts
 * nerdamer.ceil('3.2').text(); // "4"
 * ```
 */
nerdamer.ceil = ceil;
nerdamer.trunc = trunc;
nerdamer.hypot = parseArguments('hypot', hypot);

// Discrete and number-theoretic functions
const fact: (x: Expression) => Expression = factorial;
/**
 * Alias for `nerdamer.factorial`.
 *
 * @example
 * ```ts
 * nerdamer.fact(5).text(); // "120"
 * ```
 */
nerdamer.fact = parseArguments('fact', fact);
nerdamer.factorial = parseArguments('factorial', factorial);
const dfact: (x: ExpressionInput) => Expression = doubleFactorial;
/**
 * Computes the double factorial of an expression.
 *
 * @example
 * ```ts
 * nerdamer.dfact(6).text(); // "48"
 * ```
 */
nerdamer.dfact = dfact;
const dfactorial: (x: ExpressionInput) => Expression = doubleFactorial;
/**
 * Computes the double factorial of an expression.
 *
 * @example
 * ```ts
 * nerdamer.dfactorial(7).text(); // "105"
 * ```
 */
nerdamer.dfactorial = dfactorial;
const fib: (x: ExpressionInput) => Expression = fibonacci;
/**
 * Computes the Fibonacci number for an integer index.
 *
 * @example
 * ```ts
 * nerdamer.fib(10).text(); // "55"
 * ```
 */
nerdamer.fib = fib;
nerdamer.mod = parseArguments('mod', mod);
nerdamer.modInv = parseArguments('modInv', modInv);
nerdamer.isPrime = isprime;
nerdamer.nextprime = nextprime;
nerdamer.binom = binom;
nerdamer.powmod = powmod;

// Complex functions
nerdamer.imagpart = parseArguments('imagpart', imagPart);
nerdamer.realpart = parseArguments('realpart', realPart);
nerdamer.polarform = parseArguments('polarform', polarForm);
nerdamer.rectform = rectForm;
nerdamer.arg = arg;
nerdamer.conjugate = conjugate;
nerdamer.csgn = csgn;

// Special functions
nerdamer.gamma = parseArguments('gamma', gamma);
nerdamer.gamma_incomplete = gammaIncomplete;
nerdamer.gamma_incomplete_lower = gammaIncompleteLower;
nerdamer.erf = parseArguments('erf', erf);
nerdamer.erfc = parseArguments('erfc', erfc);
nerdamer.heaviside = parseArguments('heaviside', heaviside);
nerdamer.step = step;
nerdamer.rect = rect;
nerdamer.tri = tri;
const delta: (x: Expression) => Expression = dirac;
/**
 * Evaluates the Dirac delta function when the input is known to be nonzero.
 *
 * @example
 * ```ts
 * nerdamer.delta(5).text(); // "0"
 * ```
 */
nerdamer.delta = parseArguments('delta', delta);
nerdamer.Ci = parseArguments('Ci', Ci);
nerdamer.Chi = parseArguments('Chi', Chi);
nerdamer.Si = parseArguments('Si', Si);
nerdamer.Shi = parseArguments('Shi', Shi);
nerdamer.Li = parseArguments('Li', Li);
nerdamer.Ei = parseArguments('Ei', Ei);
nerdamer.sinc = parseArguments('sinc', sinc);

// Statistics
nerdamer.mean = mean;
nerdamer.median = median;
nerdamer.mode = mode;
nerdamer.smpvar = smpvar;
nerdamer.variance = variance;
nerdamer.smpstdev = smpstdev;
nerdamer.stdev = stdev;
nerdamer.zscore = zscore;

// Symbolic utilities
nerdamer.parens = parens;
nerdamer.continued_fraction = continuedFraction;
nerdamer.scientific = scientific;
nerdamer.contains = contains;
nerdamer.append = parseArguments('append', append);
nerdamer.union = parseArguments('union', union);
nerdamer.intersection = parseArguments('intersection', intersection);
nerdamer.difference = parseArguments('difference', difference);
nerdamer.intersects = parseArguments('intersects', intersects);
nerdamer.issubset = parseArguments('issubset', isSubset);
/** @deprecated Use {@link nerdamer.issubset}. */
nerdamer.is_subset = alias(nerdamer.issubset, 'is_subset', 'issubset');
nerdamer.subst = subst;
nerdamer.uSub = uSub;
nerdamer.uUnSub = uUnSub;

// Algebra
nerdamer.expand = parseArguments('expand', expand);
nerdamer.factor = factor;
nerdamer.pfactor = pfactor;
nerdamer.pfactord = pfactord;
nerdamer.polyFactors = polyFactors;
/**
 * Completes the square for a quadratic expression.
 *
 * @example
 * ```ts
 * nerdamer.completeSquare('x^2+6*x+1').expression.text({ sort: true }); // "(3+x)^2-8"
 * ```
 */
nerdamer.completeSquare = completeSquare;
nerdamer.gcd = gcd;
nerdamer.lcm = lcm;
nerdamer.partfrac = partfrac;
nerdamer.div = polynomialDiv;
nerdamer.divide = polynomialDivide;
nerdamer.simplify = simplify;
nerdamer.groebner = groebner;

/**
 * The parser's diff for an expression, equation, vector or matrix. An omitted variable follows
 * the parser's rule: the input's only variable, counted across all of it, is used, and several
 * are an error. An order needs a variable, as it does in parser syntax.
 */
function diffInput(x: Expression, variable?: ExpressionInput, n?: Expression | number): Expression;
function diffInput(
	x: NerdamerInput,
	variable?: ExpressionInput,
	n?: Expression | number
): ParserEntity;
function diffInput(
	x: NerdamerInput,
	variable?: ExpressionInput,
	n?: Expression | number
): ParserEntity {
	const args = [typeof x === 'string' ? Parser.parse(x) : toParserEntities([x])[0]];
	if (variable !== undefined) {
		args.push(Expression.create(variable));
	} else if (n !== undefined) {
		throw new errors.UnexpectedInputError(
			errors.message('plainVariableExpected', { input: 'undefined' })
		);
	}
	if (n !== undefined) {
		args.push(Expression.create(n));
	}
	return callFunction('diff', args);
}

/**
 * The parser's integrate for an expression, equation, vector or matrix, with the same rule as
 * {@link diffInput} for an omitted variable.
 */
function integrateInput(x: Expression, variable?: ExpressionInput): Expression;
function integrateInput(x: NerdamerInput, variable?: ExpressionInput): ParserEntity;
function integrateInput(x: NerdamerInput, variable?: ExpressionInput): ParserEntity {
	const args = [typeof x === 'string' ? Parser.parse(x) : toParserEntities([x])[0]];
	if (variable !== undefined) {
		args.push(Expression.create(variable));
	}
	return callFunction('integrate', args);
}

// Solvers
nerdamer.solve = solve;
nerdamer.roots = roots;
nerdamer.solveSystem = solveSystem;
nerdamer.solveeqs = solveSystem;
/** @deprecated The 1.x name for {@link nerdamer.solveeqs}. */
nerdamer.solveEquations = alias(solveSystem, 'solveEquations', 'solveeqs');

// Calculus
nerdamer.diff = diffInput;
nerdamer.taylor = taylor;
nerdamer.integrate = integrateInput;
nerdamer.laplace = laplace;
nerdamer.ilaplace = ilaplace;
const ilt: (
	expr: ExpressionInput,
	s: ExpressionInput,
	t: ExpressionInput
) => Expression = ilaplace;
/**
 * Alias for `nerdamer.ilaplace`.
 *
 * @example
 * ```ts
 * nerdamer.ilt('1/(s^2+1)', 's', 't').text();
 * ```
 */
nerdamer.ilt = ilt;
nerdamer.sum = sum;
nerdamer.product = product;
nerdamer.limit = limit;
nerdamer.defint = defint;
nerdamer.S = S;
nerdamer.C = C;

// Matrix operations
nerdamer.matrix = parseArguments('matrix', matrix);
nerdamer.imatrix = parseArguments('imatrix', imatrix);
nerdamer.determinant = parseArguments('determinant', requireMatrix('determinant', determinant), determinant);
nerdamer.invert = parseArguments('invert', requireMatrix('invert', invert), invert);
nerdamer.nullspace = parseArguments('nullspace', requireMatrix('nullspace', nullspace), nullspace);
nerdamer.trace = parseArguments('trace', requireMatrix('trace', (M: Matrix) => M.trace()));
nerdamer.rank = parseArguments('rank', requireMatrix('rank', (M: Matrix) => Expression.Number(M.rank())));

// Vector operations
nerdamer.dot = parseArguments('dot', dot);
nerdamer.cross = parseArguments('cross', cross);
nerdamer.line = parseArguments('line', line);

// Polynomial operations
nerdamer.deg = deg;
nerdamer.content = content;
nerdamer.coeffs = coeffs;

// Assumptions
/**
 * Registers a process-wide numeric interval assumption.
 *
 * @remarks
 * Repeated constraints for a variable are intersected. Assumptions are consulted by
 * symbolic comparisons and by algorithms that depend on those comparisons. The root
 * compatibility API uses global state in 2.0; callers that need to clear or inspect it
 * directly can use the documented assumption-domain functions.
 */
nerdamer.assume = assume;

/**
 * Returns a snapshot of all process-wide assumptions currently registered by symbol.
 *
 * Changing the returned Map does not change Nerdamer's active assumptions.
 */
nerdamer.getAssumptions = getAssumptions;

// -----------------------------------------------------------------------------
// Complete the full-package instance API
// -----------------------------------------------------------------------------
//
// JS functions whose parser function is element-wise distribute over vectors, matrices and
// sets exactly as the parser does: a call with one of them as an argument goes through
// callFunction, as nerdamer('factor(...)') would. Other calls reach the function unchanged.
// That covers deferred functions such as limit and sum too, and numeric, which handles
// structures itself; deferred functions get their arguments as the parser gives them.
// Aliases such as dfact and dfactorial, or arccos and acos, share one wrapper.
type ApiFunction = (...args: unknown[]) => unknown;
const apiTargets = new WeakMap<ApiFunction, ApiFunction>();
const isStructure = (value: unknown) =>
	Vector.isVector(value) || Matrix.isMatrix(value) || ValuesSet.isValuesSet(value);
const isEntity = (value: unknown): value is ParserEntity =>
	typeof value === 'object' && value !== null && 'dataType' in value;
const api = nerdamer as unknown as Record<string, unknown>;
const wrappers = new Map<unknown, ApiFunction>();
for (const key of Object.keys(api)) {
	const fn = api[key];
	const name = key in mathFunctionRegistry ? key : key.toLowerCase();
	const entry = mathFunctionRegistry[name];
	const distributes = entry && (entry.distElWise || (entry.deferArguments && !entry.bound));
	if (typeof fn === 'function' && distributes && !wrappers.has(fn)) {
		const target = fn as ApiFunction;
		const parses = parsedTargets.has(target);
		const wrapper: ApiFunction = (...rawArgs) => {
			const args = parses ? rawArgs.map(parseArgument) : rawArgs;
			let retval: unknown;
			if (args.some(isStructure)) {
				const entities = args
					.filter(arg => arg !== undefined)
					.map(arg => (isEntity(arg) ? arg : Parser.parse(String(arg))));
				retval = callFunction(name, entry.deferArguments ? entities.map(arg => () => arg) : entities);
			} else {
				retval = target(...args);
			}
			return retval;
		};
		apiTargets.set(wrapper, (parsedTargets.get(target) as ApiFunction | undefined) ?? target);
		wrappers.set(fn, wrapper);
	}
}
for (const key of Object.keys(api)) {
	api[key] = wrappers.get(api[key]) ?? api[key];
}

/**
 * The function a root API function delegates to: the library function itself for the
 * functions wrapped above to distribute over vectors, matrices and sets or to parse their
 * arguments, and `fn` for every other function. For example, apiTarget(nerdamer.factor) is the algebra package's factor.
 */
export function apiTarget<T>(fn: T): T {
	return (apiTargets.get(fn as ApiFunction) ?? parsedTargets.get(fn as object) ?? fn) as T;
}

// Root functions are exposed as chainable instance methods only after the complete
// Nerdamer API has been assembled above. Native class methods are left untouched.

nerdamer.updateAPI = function () {
	const methods = {
		diff: nerdamer.diff,
		expand: nerdamer.expand,
		factor: nerdamer.factor,
		integrate: nerdamer.integrate,
		numeric: nerdamer.numeric,
		simplify: nerdamer.simplify,
		subst: nerdamer.subst,
	};
	const scalarMethods = {
		buildFunction: nerdamer.buildFunction,
	};

	extendApi(
		[Expression, Matrix, Vector, Collection, Dictionary, ValuesSet, Equation],
		methods,
		scalarMethods,
		['diff', 'integrate']
	);
	return nerdamer;
};

nerdamer.updateAPI();

/** Read accumulated nonfatal diagnostics. */
nerdamer.getWarnings = getWarnings;
/** Clear accumulated nonfatal diagnostics. */
nerdamer.clearWarnings = clearWarnings;
/** Route new diagnostics to an application callback. */
nerdamer.setWarningHandler = (handler?: WarningHandler) => setWarningHandler(handler);
/** Opt in to writing new diagnostics to the JavaScript console. */
nerdamer.setConsoleWarnings = setConsoleWarnings;

export default nerdamer;
