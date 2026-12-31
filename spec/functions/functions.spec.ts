'use strict';

import { Expression } from '../../src/core/classes/expression/Expression';
import { sqrtToPow, powToSqrt } from '../../src/core/classes/parser/operations/power';
import { Parser } from '../../src/core/classes/parser/Parser';
import nerdamer from '../../src/index';
import { message, UndefinedError } from '../../src/core/errors';
import { mathFunctionRegistry } from '../../src/core/dispatch';

describe('The square root function', () => {
	it('should be calculated correctly for numbers', () => {
		expect(Parser.parse('sqrt(9)').text()).toBe('3');
		expect(Parser.parse('7*sqrt(9)').text()).toBe('21');
		expect(Parser.parse('sqrt(2)*sqrt(8)').text()).toBe('4');
		expect(Parser.parse('sqrt(45)').text()).toBe('3*5^(1/2)');
		expect(Parser.parse('sqrt(242)').text()).toBe('11*2^(1/2)');
		expect(Parser.parse('sqrt(430)').text()).toBe('430^(1/2)');
		expect(Parser.parse('sqrt(4320)').text()).toBe('12*30^(1/2)');
		expect(Parser.parse('sqrt(121)').text()).toEqual('11');
		expect(Parser.parse('sqrt(128/49)').text()).toEqual('(8/7)*2^(1/2)');
		expect(Parser.parse('2*sqrt(3/4)').text()).toEqual('3^(1/2)');
		expect(Parser.parse('sqrt(4)^-1').text()).toEqual('1/2');
	});

	it('should be calculated correctly for variables', () => {
		expect(Parser.parse('sqrt(2*(x+1)^(4*x))').text()).toEqual(
			'2^(1/2)*((1+x)^(4*x))^(1/2)'
		);
		expect(Parser.parse('2*sqrt(4*x)').text()).toEqual('4*x^(1/2)');
		expect(Parser.parse('5*x^(3/2)*sqrt(x)').text()).toEqual('5*x^2');
		expect(Parser.parse('sqrt(2/x)').text()).toEqual('2^(1/2)*(x^-1)^(1/2)');
		expect(Parser.parse('sqrt(3^x)').text()).toEqual('(3^x)^(1/2)');
		expect(Parser.parse('sqrt(2*x^2)^2').text()).toEqual('2*x^2');
	});

	it('should honor decimals when multiplying sqrt', () => {
		expect(Parser.parse('74689676.31109099*sqrt(5578547747455547)').text()).toEqual(
			'74689676.31109099*5578547747455547^(1/2)'
		);
	});

	it('should be simplified correctly for integer powers', () => {
		expect(Parser.parse('(2*sqrt(6))^5').text()).toEqual('1152*6^(1/2)');
		expect(Parser.parse('(2*sqrt(3))^2').text()).toEqual('12');
		expect(Parser.parse('(2*sqrt(3))^-2').text()).toEqual('1/12');
		expect(Parser.parse('sqrt(x)^4*x').text()).toEqual('x^3');
		expect(Parser.parse('sqrt(x^2)').text()).toEqual('abs(x)');
		expect(Parser.parse('sqrt(4*x^2)').text()).toEqual('2*abs(x)');
		expect(Parser.parse('sqrt(2*x^2)^2').text()).toEqual('2*x^2');
		expect(Parser.parse('sqrt(x)^2').text()).toEqual('x');
		expect(Parser.parse('sqrt(2*sqrt(5)^(5/3))').text()).toEqual('2^(1/2)*5^(5/12)');
		expect(Parser.parse('sqrt(1/2)').text()).toEqual('(1/2)*2^(1/2)');
		expect(Parser.parse('sqrt(2*sqrt(5))').text()).toEqual('2^(1/2)*5^(1/4)');
	});

	it('should be calculated correctly', () => {
		expect(Parser.parse('sqrt(1+x)^(4*x)').text()).toEqual('(1+x)^(2*x)');
		expect(Parser.parse('sqrt(2)*sqrt(2)').text()).toEqual('2');
		expect(Parser.parse('sqrt(2)^2').text()).toEqual('2');
		expect(Parser.parse('6*sqrt(2)^4').text()).toEqual('24');
		expect(Parser.parse('(sqrt((5/2)*x^10))*-sqrt(2)').text()).toEqual('-5^(1/2)*abs(x)^5');
		expect(Parser.parse('sqrt(9)').text()).toEqual('3');
		expect(Parser.parse('sqrt(-9)').text()).toEqual('3*i');
		expect(Parser.parse('sqrt(a/x)').text()).toEqual('(a*x^-1)^(1/2)');
		expect(Parser.parse('sqrt(-x)').text()).toEqual('(-x)^(1/2)');
		expect(Parser.parse('sqrt(-x)*sqrt(-x)').text()).toEqual('-x');
		expect(Parser.parse('sqrt(-x)*sqrt(-x)+4*x').text()).toEqual('3*x');
		expect(Parser.parse('sqrt((1/2*x)^(1/2))').text()).toEqual('(1/2)*2^(3/4)*x^(1/4)');
	});

	it('should convert square roots to power form', () => {
		expect(sqrtToPow(Parser.parse('sqrt(x)^(3/5)') as Expression).text()).toEqual('x^(3/10)');
		expect(sqrtToPow(Parser.parse('6*sqrt(x^5)^(3/5)') as Expression).text()).toEqual(
			'6*(x^5)^(3/10)'
		);
		expect(sqrtToPow(Parser.parse('x^2') as Expression).text()).toEqual('x^2');
		expect(sqrtToPow(Parser.parse('sqrt(4)') as Expression).text()).toEqual('2');
	});

	it('should powers to square root', () => {
		expect(powToSqrt(Parser.parse('x^3') as Expression).text()).toEqual('x^3');
	});

	it('should respect parens', () => {
		expect(Parser.parse('parens(x+1)+parens(x+1)+1').text()).toEqual('1+2*(1+x)');
		expect(Parser.parse('parens(9)+parens(9)+1').text()).toEqual('1+2*(9)');
		expect(Parser.parse('parens(9)*parens(9)').text()).toEqual('(9)^2');
		expect(Parser.parse('parens(9)^6-parens(9)').text()).toEqual('-(9)+(9)^6');
		expect(Parser.parse('parens(x^2)-parens(x^2)').text()).toEqual('0');
	});
});

describe('The abs function', () => {
	it('should be calculated correctly', () => {
		expect(Parser.parse('abs(-x^2)').text()).toEqual('x^2');
		expect(Parser.parse('abs(-x)').text()).toEqual('abs(x)');
		expect(Parser.parse('abs(-5)').text()).toEqual('5');
		expect(Parser.parse('abs(-x^2-5)').text()).toEqual('5+x^2');
		expect(Parser.parse('abs((x+1)^2)').text()).toEqual('(1+x)^2');
		expect(Parser.parse('abs(x^2)').text()).toEqual('x^2');
		expect(Parser.parse('abs(-x^2-x-pi)').text()).toEqual('abs(pi+x+x^2)');
		expect(Parser.parse('abs(-x^2-1-pi)').text()).toEqual('pi+x^2+1');
		expect(Parser.parse('abs(-x^2+5)').text()).toEqual('abs(-5+x^2)');
		expect(Parser.parse('abs((-x^2+5)^2)').text()).toEqual('(5-x^2)^2');
		expect(Parser.parse('2*abs(x)*abs(x)').text()).toEqual('2*x^2');
	});
});

describe('The hypot function', () => {
	it('should be calculated correctly', () => {
		expect(Parser.parse('hypot(3*cos(x), 3*sin(x))').text()).toBe('3');
		expect(Parser.parse('hypot(3*cos(x), 2*sin(x))').text()).toBe(
			'(9*cos(x)^2+4*sin(x)^2)^(1/2)'
		);
		expect(Parser.parse('hypot(2*a, b)').text()).toBe('(4*a^2+b^2)^(1/2)');
		expect(Parser.parse('hypot(3, 4)').text()).toBe('5');
		expect(Parser.parse('hypot(x, x)').text()).toBe('2^(1/2)*abs(x)');
		expect(Parser.parse('hypot(-3*cos(x), -3*sin(x))').text()).toBe('3');
		expect(Parser.parse('hypot(3*cos(x), -3*sin(x))').text()).toBe('3');
		expect(Parser.parse('hypot(3*cos(x), 3*sin(y))').text()).toBe(
			'(9*cos(x)^2+9*sin(y)^2)^(1/2)'
		);
		expect(Parser.parse('hypot(3*cos(x), 3*sin(2*x))').text()).toBe(
			'(9*cos(x)^2+9*sin(2*x)^2)^(1/2)'
		);
	});
});

describe('Factorial', () => {
	it('should compute fractions of factorials', () => {
		expect(Parser.parse('(-1/2)!').text()).toEqual('pi^(1/2)');
		expect(Parser.parse('(-7/2)!').text()).toEqual('(-8/15)*pi^(1/2)');
		expect(Parser.parse('(-9/2)!').text()).toEqual('(16/105)*pi^(1/2)');
		expect(Parser.parse('(9/2)!').text()).toEqual('(945/32)*pi^(1/2)');
		expect(Parser.parse('(7/2)!').text()).toEqual('(105/16)*pi^(1/2)');
		expect(Parser.parse('(1/2)!').text()).toEqual('(1/2)*pi^(1/2)');
	});
});

describe('The gamma function', () => {
	it('rejects zero and negative integers as poles', () => {
		for (const source of ['gamma(0)', 'gamma(-1)', 'gamma(-2)', 'gamma(0.0)', 'gamma(-3.0)']) {
			expect(() => Parser.parse(source)).toThrow(UndefinedError);
			expect(() => Parser.parse(source)).toThrow(message('gammaUndefined'));
		}
		expect(() => nerdamer('gamma(x)').evaluate({ x: '-4' })).toThrow(UndefinedError);
	});

	it('keeps values on either side of the poles', () => {
		expect(Parser.parse('gamma(5)').text()).toEqual('24');
		expect(Parser.parse('gamma(1/2)').text()).toEqual('pi^(1/2)');
		expect(Parser.parse('gamma(-1/2)').text()).toEqual('-2*pi^(1/2)');
		expect(Parser.parse('gamma(-5/2)').text()).toEqual('(-8/15)*pi^(1/2)');
		expect(Parser.parse('gamma(x)').text()).toEqual('gamma(x)');
		expect(Number(nerdamer('gamma(-2.1)').evaluate().text({ decimal: true }))).toBeCloseTo(-4.626098277572807, 12);
	});
});

describe('The double factorial function', () => {
	it('accepts plain numbers and strings through the root interface', () => {
		expect(nerdamer.dfactorial(7).text()).toEqual('105');
		expect(nerdamer.dfact(6).text()).toEqual('48');
		expect(nerdamer.dfactorial('9').text()).toEqual('945');
	});

	it('evaluates integers exactly', () => {
		expect(Parser.parse('7!!').text()).toEqual('105');
		expect(Parser.parse('0!!').text()).toEqual('1');
		expect(Parser.parse('1!!').text()).toEqual('1');
		expect(Parser.parse('2!!').text()).toEqual('2');
		expect(Parser.parse('dfact(30)').text()).toEqual('42849873690624000');
	});

	it('follows n!! = n*(n-2)!! for negative odd integers', () => {
		expect(Parser.parse('(-1)!!').text()).toEqual('1');
		expect(Parser.parse('(-3)!!').text()).toEqual('-1');
		expect(Parser.parse('(-5)!!').text()).toEqual('1/3');
		expect(Parser.parse('(-7)!!').text()).toEqual('-1/15');
		expect(nerdamer('dfactorial(-3)').evaluate().text()).toEqual('-1');

		for (let n = -5; n <= 9; n += 2) {
			const left = Parser.parse(`dfact(${n})`);
			const right = Parser.parse(`${n}*dfact(${n - 2})`);
			expect(Expression.isExpression(left) && left.eq(right)).toBe(true);
		}
	});

	it('rejects negative even integers as poles', () => {
		for (const source of ['(-2)!!', 'dfact(-4)']) {
			expect(() => Parser.parse(source)).toThrow(UndefinedError);
			expect(() => Parser.parse(source)).toThrow(message('doubleFactorialUndefined'));
		}
		expect(() => nerdamer('dfact(x)').evaluate({ x: '-2' })).toThrow(UndefinedError);
	});

	it('keeps symbolic and non-integer input unevaluated', () => {
		expect(Parser.parse('dfact(x)').text()).toEqual('dfact(x)');
		expect(Parser.parse('dfact(1/2)').text()).toEqual('dfact(1/2)');
	});
});

describe('Complex rounding functions', () => {
	it('applies floor and ceiling to each complex component', () => {
		expect(nerdamer('floor(3/2+7*i/3)').text()).toEqual('1+2*i');
		expect(nerdamer('ceil(3/2+7*i/3)').text()).toEqual('2+3*i');
		expect(nerdamer('ceiling(-3/2-7*i/3)').text()).toEqual('-1-2*i');
	});

	it('applies truncation and rounding to each complex component', () => {
		expect(nerdamer('trunc(-3/2+7*i/3)').text()).toEqual('-1+2*i');
		expect(nerdamer('round(3/2+7*i/3)').text()).toEqual('2+2*i');
		expect(nerdamer('round(31/20+47*i/20,1)').text()).toEqual('1.6+2.4*i');
	});
});

describe('Logarithms', () => {
	it('should be computed correctly', () => {
		expect(Parser.parse('log(e)').text()).toEqual('1');
		expect(Parser.parse('log(e^e)').text()).toEqual('e');
		expect(Parser.parse('log(1/e^e)').text()).toEqual('-e');
		expect(Parser.parse('log(1/sqrt(2))').text()).toEqual('(-1/2)*log(2)');
		expect(Parser.parse('e+log(6)').text()).toEqual('e+log(6)');
	});

	it('gives -Infinity for log(0), the limit from the right', () => {
		for (const source of ['log(0)', 'log(0.0)', 'log(x-x)']) {
			const value = Parser.parse(source);
			expect(Expression.isExpression(value) && value.isNegInf()).toBe(true);
		}
		expect(nerdamer('log(0)').evaluate().text()).toEqual('-Inf');
		expect(nerdamer('log(x)').evaluate({ x: '0' }).text()).toEqual('-Inf');
	});

	it('keeps the sign of log(0) correct for any base', () => {
		expect(nerdamer('log(0,2)').evaluate().text()).toEqual('-Inf');
		expect(nerdamer('log10(0)').evaluate().text()).toEqual('-Inf');
		expect(nerdamer('log(0,1/2)').evaluate().text()).toEqual('Inf');
	});

	it('resolves limits that approach log(0)', () => {
		expect(nerdamer('limit(log(x),x,0,right)').text()).toEqual('-Inf');
		expect(nerdamer('limit(x*log(x),x,0,right)').text()).toEqual('0');
		expect(nerdamer('limit(sqrt(x)*log(x),x,0,right)').text()).toEqual('0');
		expect(nerdamer('limit(x^x,x,0,right)').text()).toEqual('1');
	});
});

describe('Legacy issue #181 complex elementary functions', () => {
	it('evaluates log10 at the imaginary unit', () => {
		const actual = nerdamer('log10(i)');
		const expected = Expression.create('i*pi/(2*log(10))');

		expect(actual.eq(expected)).toBe(true);
	});

	it('evaluates acos at the imaginary unit on the principal branch', () => {
		const actual = nerdamer('acos(i)').evaluate();
		const expected = Expression.create('pi/2-i*log(1+sqrt(2))').evaluate();

		expect(Expression.isExpression(actual)).toBe(true);
		expect(Expression.isExpression(expected)).toBe(true);
		if (Expression.isExpression(actual) && Expression.isExpression(expected)) {
			expect(actual.minus(expected).isNearlyZero()).toBe(true);
		}
	});
});

describe('The erf, erfc function', () => {
	it('should calculate erf correctly', () => {
		expect(Parser.parse('erf(0)').text()).toEqual('0');
		expect(Parser.parse('erf(0.3)').text()).toEqual('0.32862675945912742764');
		expect(Parser.parse('erf(1)').text()).toEqual('0.84270079294971486934');
		expect(Parser.parse('erf(-0.67)').text()).toEqual('-0.65662770230030504644');
		expect(Parser.parse('erf(100)').text()).toEqual('1');
	});

	it('should calculate erfc correctly', () => {
		expect(Parser.parse('erfc(0)').text()).toEqual('1');
		expect(Parser.parse('erfc(0.3)').text()).toEqual('0.67137324054087257236');
		expect(Parser.parse('erfc(1)').text()).toEqual('0.15729920705028513066');
		expect(Parser.parse('erfc(-0.67)').text()).toEqual('1.6566277023003050464');
		expect(Parser.parse('erfc(100)').text()).toEqual('6.405961424921732039e-4346');
	});
});

describe('The buildFunction method', () => {
	it('should compile and evaluate correctly', () => {
		const f = (Parser.parse('cos(abs(x))+erf(y)') as Expression).buildFunction();
		expect(f(0.3, 0.5)).toEqual(1.4758363669386525);
	});
	it('should respect the order of provided arguments', () => {
		const f = (Parser.parse('cos(abs(x))+erf(y)') as Expression).buildFunction(['y', 'x']);
		expect(f(0.3, -0.5)).toEqual(1.2062093213495002);
	});
});

// Regression: https://github.com/jiggzson/nerdamer/issues/236
describe('Infinite geometric sums', () => {
	it.each([
		['sum(1/(2^x),x,1,Infinity)', '1'],
		['sum(2^(-x),x,0,Infinity)', '2'],
		['sum(3^(-2*x),x,1,Infinity)', '1/8'],
		['sum(2^x,x,1,Infinity)', 'sum(2^x,x,1,Infinity)'],
		['sum(x^(-2),x,1,Infinity)', 'sum(x^(-2),x,1,Infinity)'],
		['sum(2^(-x^2),x,1,Infinity)', 'sum(2^(-x^2),x,1,Infinity)'],
		['sum(2^(-x),x,n,Infinity)', 'sum(2^(-x),x,n,Infinity)'],
	])('handles infinite summation: %s', (input, expected) => {
		expect(Expression.create(input).text()).toEqual(Expression.create(expected).text());
	});
});

describe('Closed-form sums and products', () => {
	it.each([
		['sum((-1/2)^k,k,0,Infinity)', '2/3'],
		['sum((-1/2)^k,k,1,Infinity)', '-1/3'],
		['sum(0,k,1,Infinity)', '0'],
		['sum(k,k,1,n)', 'n*(n+1)/2'],
		['sum(k^2,k,1,n)', 'n*(n+1)*(2*n+1)/6'],
		['sum(k,k,3,n)', 'n*(n+1)/2-3'],
		['sum(2^k,k,0,n)', '2^(n+1)-1'],
		['sum(2^k,k,3,n)', '(2^(n+1)-8)'],
		['sum(a,k,1,n)', 'a*n'],
		['sum(k,k,1,20001)', '200030001'],
		['product(k,k,1,n)', 'factorial(n)'],
		['product(2^k,k,1,n)', '2^(n*(n+1)/2)'],
		['product(a,k,1,n)', 'a^n'],
	])('evaluates supported form %s', (input, expected) => {
		expect(Expression.create(input).eq(Expression.create(expected))).toBe(true);
	});

	it.each([
		'sum((-2)^k,k,0,Infinity)',
		'sum(2^(-k^2),k,1,Infinity)',
		'sum(k^3,k,1,20001)',
		'product(k+1,k,1,n)',
	])('preserves unsupported form %s', input => {
		const result = Expression.create(input);
		expect(result.isFunction(input.startsWith('sum') ? 'sum' : 'product')).toBe(true);
	});
});

describe('Additional infinite sum and product limits', () => {
	it.each([
		['sum((-2)^(-k),k,1,Infinity)', '-1/3'],
		['sum(2^k,k,-Infinity,0)', '2'],
		['sum((-2)^k,k,-Infinity,0)', '2/3'],
		['product(1,k,1,Infinity)', '1'],
		['product(1,k,-Infinity,0)', '1'],
		['product(1/2,k,1,Infinity)', '0'],
		['product(-1/2,k,1,Infinity)', '0'],
		['product(0,k,1,Infinity)', '0'],
		['product(1-1/k^2,k,1,Infinity)', '0'],
	])('evaluates %s exactly', (input, expected) => {
		const actual = Expression.create(input);
		expect(actual.eq(Expression.create(expected))).toBe(true);
		expect(actual.text()).toBe(Expression.create(expected).text());
	});

	it.each([
		'sum(2^k,k,1,Infinity)',
		'sum(2^(-k),k,-Infinity,0)',
		'product(2,k,1,Infinity)',
		'product(-1,k,1,Infinity)',
	])('preserves unsupported infinite form %s', input => {
		const actual = Expression.create(input);
		expect(actual.isFunction(input.startsWith('sum') ? 'sum' : 'product')).toBe(true);
	});
});

describe('Telescoping sums and products', () => {
	it.each([
		['sum(1/(k*(k+1)),k,1,Infinity)', '1'],
		['sum(1/(k*(k+1)),k,2,Infinity)', '1/2'],
		['sum(1/(k*(k+1)),k,1,n)', 'n/(n+1)'],
		['sum(1/(k*(k+1)),k,3,20000)', '1/3-1/20001'],
		['product(k/(k+1),k,1,Infinity)', '0'],
		['product(k/(k+1),k,1,n)', '1/(n+1)'],
		['product((k+1)/k,k,2,n)', '(n+1)/2'],
		['product((k+1)/k,k,1,20000)', '20001'],
		['product(1-1/k^2,k,2,Infinity)', '1/2'],
		['product(1-1/k^2,k,3,Infinity)', '2/3'],
		['product(1-1/k^2,k,2,n)', '(n+1)/(2*n)'],
		['product(0,k,1,Infinity)', '0'],
	])('evaluates %s', (input, expected) => {
		expect(Expression.create(input).eq(Expression.create(expected))).toBe(true);
	});

	it.each([
		'sum(1/(k*(k+1)),k,0,Infinity)',
		'product((k+1)/k,k,1,Infinity)',
		'product(2,k,1,Infinity)',
	])('preserves unsupported infinite form %s', input => {
		const result = Expression.create(input);
		expect(result.isFunction(input.startsWith('sum') ? 'sum' : 'product')).toBe(true);
	});
});

describe('sum and product (finite)', () => {
	describe('numeric evaluation', () => {
		it('evaluates simple sum', () => {
			expect(Expression.create('sum(k, k, 1, 5)').text()).toBe('15');
		});

		it('evaluates simple product', () => {
			expect(Expression.create('product(k, k, 1, 4)').text()).toBe('24');
		});

		it('evaluates finite complex sums', () => {
			expect(Expression.create('sum(i*k, k, 1, 4)').text()).toBe('10*i');
			expect(Expression.create('sum((1+i)*k, k, 1, 4)').text()).toBe('10+10*i');
			expect(Expression.create('sum(i^k, k, 0, 4)').text()).toBe('1');
		});

		it('evaluates finite complex products', () => {
			expect(Expression.create('product(i*k, k, 1, 4)').text()).toBe('24');
			expect(Expression.create('product((1+i)*k, k, 1, 3)').eq('-12+12*i')).toBe(true);
			expect(Expression.create('product(i^k, k, 1, 4)').text()).toBe('-1');
		});

		it('evaluates polynomial body', () => {
			// 1^2 + 2^2 + 3^2 = 14
			expect(Expression.create('sum(k^2, k, 1, 3)').text()).toBe('14');
		});

		it('evaluates shifted bounds', () => {
			// 3 + 4 + 5 = 12
			expect(Expression.create('sum(k, k, 3, 5)').text()).toBe('12');
		});
	});

	describe('constant body simplification', () => {
		it('simplifies constant sum', () => {
			// 3 + 3 + 3 + 3 = 12
			expect(Expression.create('sum(3, k, 1, 4)').text()).toBe('12');
		});

		it('simplifies constant product', () => {
			// 3^4 = 81
			expect(Expression.create('product(3, k, 1, 4)').text()).toBe('81');
		});

		it('simplifies symbolic constant body', () => {
			// a + a + a = 3*a
			expect(Expression.create('sum(a, k, 1, 3)').text()).toBe('3*a');
		});

		it('simplifies symbolic constant product', () => {
			// a * a * a = a^3
			expect(Expression.create('product(a, k, 1, 3)').text()).toBe('a^3');
		});
	});

	describe('empty range behavior', () => {
		it('sum returns 0 when lower > upper', () => {
			expect(Expression.create('sum(k, k, 5, 1)').text()).toBe('0');
		});

		it('product returns 1 when lower > upper', () => {
			expect(Expression.create('product(k, k, 5, 1)').text()).toBe('1');
		});
	});

	describe('symbolic fallback', () => {
		it('returns symbolic form for symbolic upper bound', () => {
			expect(Expression.create('sum(k^3, k, 1, n)').text()).toBe('sum(k^3, k, 1, n)');
		});

		it('returns symbolic form for symbolic lower bound', () => {
			expect(Expression.create('sum(k, k, n, 10)').text()).toBe('sum(k, k, n, 10)');
		});

		it('returns symbolic form when index is invalid', () => {
			expect(Expression.create('sum(k, k+1, 1, 5)').text()).toBe('sum(k, 1+k, 1, 5)');
		});

		it('returns symbolic form when bounds are non-integers', () => {
			expect(Expression.create('sum(k, k, 1/2, 5)').text()).toBe('sum(k, k, 1/2, 5)');
		});
	});

	describe('evaluation safety limit', () => {
		it('does not evaluate when term count exceeds limit', () => {
			expect(Expression.create('sum(k^3, k, 1, 20001)').text()).toBe('sum(k^3, k, 1, 20001)');
		});

		it('evaluates at limit boundary', () => {
			expect(Expression.create('sum(1, k, 1, 20000)').text()).toBe('20000');
		});
	});
});

describe('size', () => {
	it('returns the dimensions of structured parser values', () => {
		expect(nerdamer('size([a,b,c])').text()).toEqual('[3]');
		expect(nerdamer('size(matrix([1,2,3],[4,5,6]))').text()).toEqual('[2, 3]');
		expect(nerdamer('size({a,b,c})').text()).toEqual('[3]');
	});

	it('keeps unresolved input symbolic', () => {
		expect(nerdamer('size(x)').text()).toEqual('size(x)');
	});
});

describe('Function regressions', () => {
	// Regression: https://github.com/jiggzson/nerdamer/issues/267
	it('does not assign zero to undefined atan2(0,0)', () => {
		let result: string | undefined;
		let threwUndefined = false;

		try {
			result = nerdamer('atan2(0,0)').text();
		} catch (error) {
			expect(error).toBeInstanceOf(UndefinedError);
			threwUndefined = true;
		}

		expect(threwUndefined || result !== '0').toBe(true);
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/393
	it('treats exp(x) and e^x as the same symbolic expression', () => {
		expect(nerdamer('exp(x)-e^x').text()).toEqual('0');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/30
	it('evaluates the accepted ceil spelling', () => {
		expect(nerdamer('ceil(2.4)').text()).toEqual('3');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/143
	it('evaluates Fibonacci numbers across zero and negative indices', () => {
		const cases = [
			['fib(-15)', '610'],
			['fib(-14)', '-377'],
			['fib(-4)', '-3'],
			['fib(-3)', '2'],
			['fib(-2)', '-1'],
			['fib(-1)', '1'],
			['fib(0)', '0'],
			['fib(1)', '1'],
			['fib(2)', '1'],
			['fib(14)', '377'],
			['fib(15)', '610'],
			['fib(100)', '354224848179261915075'],
		];

		for (const [input, expected] of cases) {
			expect(nerdamer(input).text()).toEqual(expected);
		}

		expect(nerdamer('fib(x)').text()).toEqual('fib(x)');
		expect(nerdamer('fib(1/2)').text()).toEqual('fib(1/2)');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/148
	it('collapses repeated negative infinity from Ei(0)', () => {
		expect(nerdamer('Ei(0)+Ei(0)').evaluate().text()).toEqual('-Inf');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/150
	it('evaluates logarithms with a non-standard base', () => {
		expect(nerdamer('log(9,3)').text()).toEqual('2');
		expect(Number(nerdamer('log(3,9)').evaluate().text({ decimal: true }))).toBeCloseTo(
			0.5,
			15
		);
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/283
	it('handles negative factorials without finite values at gamma poles', () => {
		const result = Number(nerdamer('(-5.5)!').evaluate().text({ decimal: true }));

		expect(Number.isFinite(result)).toBe(true);
		expect(result).toBeCloseTo(-0.06001960130050425, 12);
		expect(() => nerdamer('(-5)!').evaluate()).toThrow();
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/285
	it('evaluates finite sums without producing NaN', () => {
		const result = Number(
			nerdamer('sum(e^(-x^2*pi/9),x,1,12)').evaluate().text({ decimal: true })
		);

		expect(Number.isFinite(result)).toBe(true);
		expect(result).toBeCloseTo(1.0000000000015774, 12);
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/289
	it('evaluates large numeric logarithms with an explicit base', () => {
		const base2 = Number(nerdamer('log(512,2)').evaluate().text({ decimal: true }));
		const base3 = Number(nerdamer('log(729,3)').evaluate().text({ decimal: true }));

		expect(Number.isFinite(base2)).toBe(true);
		expect(Number.isFinite(base3)).toBe(true);
		expect(base2).toBeCloseTo(9, 12);
		expect(base3).toBeCloseTo(6, 12);
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/550
	it('exposes completed nth-root and real cube-root behavior', () => {
		expect(nerdamer('nthroot(8,3)').text()).toEqual('2');
		expect(nerdamer('cbrt(-27)').evaluate().text()).toEqual('-3');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/576
	it('evaluates logarithms of scaled powers of e correctly', () => {
		const actual = Number(Expression.create('log(1.2*e^4.3,7.8*e^4.9)').evaluate().text({ decimal: true }));
		const expected = (Math.log(1.2) + 4.3) / (Math.log(7.8) + 4.9);

		expect(actual).toBeCloseTo(expected, 12);
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/389
	it('evaluates finite floor sums without hanging', () => {
		expect(nerdamer('sum(floor(4*x/2013),x,1,2012)').text()).toEqual('3018');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/392
	it('evaluates finite binomial sums with decimal probabilities', () => {
		const name = 'legacy_392_binomial_term';

		try {
			nerdamer.setFunction(
				name,
				['a', 'b', 'c'],
				'(factorial(a)/factorial(c)/factorial(a-c))*b^c*(1-b)^(a-c)'
			);
			const actual = Number(
				nerdamer(`sum(${name}(20,0.1,k),k,0,10)`).evaluate().text({ decimal: true })
			);

			expect(actual).toBeCloseTo(0.9999992911393668, 15);
		} finally {
			delete mathFunctionRegistry[name];
		}
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/399
	it('expands symbolic sinc during evaluation', () => {
		const actual = Expression.create('sinc(x)').evaluate();
		const expected = Expression.create('sin(x)/x');

		expect(actual.hasFunction('sinc')).toBe(false);
		expect(actual.minus(expected).text()).toEqual('0');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/357
	it('recognizes exact zeros of sinc before numeric evaluation', () => {
		expect(Expression.create('sinc(0)').text()).toEqual('1');
		expect(Expression.create('sinc(pi)').evaluate().isZero()).toBe(true);
		expect(Expression.create('sinc(2*pi)').evaluate().isZero()).toBe(true);
		expect(Expression.create('sin((20!-1)*pi)').evaluate().isZero()).toBe(true);
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/638
	it('registers max and min with parser dispatch', () => {
		expect(nerdamer('max(-5,1)').text()).toEqual('1');
		expect(nerdamer('min(-5,1)').text()).toEqual('-5');
	});

	it('compares indexed vector elements the same as assigned values (legacy #638)', () => {
		const names = ['legacy638v', 'legacy638a', 'legacy638b'];
		for (const name of names) {
			delete Parser.KNOWN_VALUES[name];
		}
		try {
			Parser.parse('legacy638v:[-5,1]');
			expect(Parser.parse('max(legacy638v[0],legacy638v[1])').text()).toEqual('1');
			expect(Parser.parse('min(legacy638v[0],legacy638v[1])').text()).toEqual('-5');
			Parser.parse('legacy638a:legacy638v[0]');
			Parser.parse('legacy638b:legacy638v[1]');
			expect(Parser.parse('max(legacy638a,legacy638b)').text()).toEqual('1');
			expect(Parser.parse('min(legacy638a,legacy638b)').text()).toEqual('-5');
		} finally {
			for (const name of names) {
				delete Parser.KNOWN_VALUES[name];
			}
		}
	});


	// Issue: Nerdamer 2.0 issue #2
	it('computes Gaussian integer modulo using Wolfram-compatible quotient rounding', () => {
		expect(nerdamer('mod(5+3*i,2+i)').text()).toEqual('-1');
		expect(nerdamer('mod(4+2*i,2+i)').text()).toEqual('0');
		expect(nerdamer('mod(-5+3*i,2+i)').text()).toEqual('-1');
		expect(nerdamer('mod(7*i,3*i)').text()).toEqual('i');
		expect(nerdamer('mod(7,2+i)').text()).toEqual('-i');
	});

	it('rounds Gaussian quotient midpoint ties to even', () => {
		expect(nerdamer('mod(3+4*i,1+i)').text()).toEqual('-1');
		expect(nerdamer('mod(5+3*i,2)').text()).toEqual('1-i');
		expect(nerdamer('mod(-5-3*i,2)').text()).toEqual('-1+i');
	});

	it('keeps non-Gaussian complex modulo symbolic', () => {
		expect(nerdamer('mod(1/2+i,2+i)').text()).toEqual('mod(1/2+i, 2+i)');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/358
	it('keeps both arguments when mod is symbolic', () => {
		expect(nerdamer('mod(a,b)').text()).toEqual('mod(a, b)');
	});

	// Regression: https://github.com/jiggzson/nerdamer/issues/358
	it('exposes nthroot as a parser-callable function', () => {
		const actual = Expression.create('nthroot(a,b)');
		const expected = Expression.create('a^(1/b)');
		expect(actual.minus(expected).simplify().text()).toEqual('0');
	});
});