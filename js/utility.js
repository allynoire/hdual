import { v3 } from "./libs/twgl-full.module.js";


export function toDeg(rad) { return 180 * rad / Math.PI }

export function toRad(deg) { return Math.PI * deg / 180 }

export class cx {
    static get zero() { return v3.create(0, 0) }
    static get one() { return v3.create(1, 0) }
    static get i() { return v3.create(0, 1) }

    static conjugate(z) {
        return v3.create(z[0], -z[1])
    }

    static negate(z) { 
        return v3.create(-z[0], -z[1])
    }

    static reciprocal(z) {
        const q = z[0] * z[0] + z[1] * z[1];
        return v3.create(z[0] / q, -z[1] / q);
    }

    static multiply(z1, z2) {
        const r = z1[0] * z2[0] - z1[1] * z2[1];
        const i = z1[0] * z2[1] + z1[1] * z2[0];
        return v3.create(r, i);
    }

    static divide(z1, z2) {
        return cx.multiply(z1, cx.reciprocal(z2));
    }
}


export const moebius = {
    inverse: function(M) {
        return {
            a: M.d,
            b: cx.negate(M.b),
            c: cx.negate(M.c),
            d: M.a
        }
    },
    translation: function(z0) {
        return {
            a: cx.one,
            b: cx.negate(z0),
            c: cx.negate(cx.conjugate(z0)),
            d: cx.one
        }
    },
    compose: function(M1, M2) {
        return {
            a: v3.add(cx.multiply(M1.a, M2.a), cx.multiply(M1.b, M2.c)),
            b: v3.add(cx.multiply(M1.a, M2.b), cx.multiply(M1.b, M2.d)),
            c: v3.add(cx.multiply(M1.c, M2.a), cx.multiply(M1.d, M2.c)),
            d: v3.add(cx.multiply(M1.c, M2.b), cx.multiply(M1.d, M2.d))
        }
    },
    transform: function(z, M) {
        const p = v3.add(cx.multiply(z, M.a), M.b)
        const q = v3.add(cx.multiply(z, M.c), M.d);
        return cx.divide(p, q)
    },
    I: { 
        a: cx.one, 
        b: cx.zero, 
        c: cx.zero,
        d: cx.one,
    }
}

export function line(p, q) {

}

export function sdPoint(p, q) {
    return v3.distance(p, q);
}
