import { cx } from '../public/js/utility'
import { v3 } from '../public/js/libs/twgl-full.module'
import {toBeDeepCloseTo,toMatchCloseTo} from 'jest-matcher-deep-close-to';
expect.extend({toBeDeepCloseTo, toMatchCloseTo});

function c(re, im) { return v3.create(re, im, 0) };

test("multiplication", () => {
    expect(cx.multiply(c(2, 0), c(5, 0))).toEqual(c(10, 0));
    expect(cx.multiply(c(0, 1), c(0, 1))).toEqual(c(-1, 0));
    expect(cx.multiply(c(2, 4), c(5, 6))).toEqual(c(10-4*6, 12+4*5));

    const a = c(23, 14)
    expect(cx.multiply(a, cx.reciprocal(a))).toBeDeepCloseTo(c(1, 0));
    expect(cx.multiply(a, cx.reciprocal(a))).not.toBeDeepCloseTo(c(1, 0.1));

    // Commutativity
    expect(cx.multiply(c(4, 5), c(8, 2))).toEqual(cx.multiply(c(8, 2), c(4, 5)))
});

test("conjugate", () => {
    expect(cx.conjugate(c(27, 42))).toEqual(c(27, -42));
    expect(cx.conjugate(cx.conjugate(c(27, 42)))).toEqual(c(27, 42));
});

test("division", () => {
    expect(cx.divide(c(64, 0), c(2, 0))).toEqual(c(32, 0))
    expect(cx.divide(cx.multiply(c(64, 97), c(46, 32)), c(46, 32))).toBeDeepCloseTo(c(64, 97))
});

test("constants", () => {
    expect(cx.i).toEqual(c(0, 1))
    expect(cx.one).toEqual(c(1, 0))
    expect(cx.zero).toEqual(c(0, 0))
});
