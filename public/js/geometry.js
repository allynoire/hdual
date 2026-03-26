/**
 * Models for different geometries and displaying them
 */

import { v3 } from './libs/twgl-full.module.js';
import { cx, moebius } from './utility.js';


/**
 * @typedef {Object} IGeometryModel
 * @property {(v: any) => any} fromPolar - Converts world coordinates to model coordinates.
 * @property {(v: any) => any} toPolar - Converts model coordinates to world coordinates.
 * @property {(v: any, t: any) => any} transform
 * @property {(v: any, t: any, dst) => any} transform_inverse
 * @property {(a: any, b: any) => Number} distance
 */


/**
 * @implements IGeometryModel
 */
export const EuclideanGeometry = {

    contains: function(z) {
        return true;
    },

    toPolar: function(v) {
        if (v[2] != 0) throw new Error();
        return v3.create(Math.atan2(v[1], v[0]), v3.length(v));
    },

    fromPolar: function(v) {
        return v3.create(Math.cos(v[0]) * v[1], Math.sin(v[0]) * v[1]);
    },

    transform: function(v, t, dst) {
        dst = dst || v3.create()
        return v3.add(v, t, dst);
    },
    
    transform_inverse: function(v, t, dst) {
        dst = dst || v3.create()
        return v3.subtract(v, t, dst);
    },

    distance(u, v) {
        return v3.distance(u, v);
    }
 
}

/**
 * @implements IGeometryModel
 */
export const DiskModelGeometry = {

    contains: function(z) {
        return v3.lengthSq(z) < 1.0;
    },

    toPolar(v) {
        if (v[2] != 0) throw new Error();
        const d = 2 * Math.atanh(v3.length(v));
        return v3.create(Math.atan2(v[1], v[0]), d);
    },

    fromPolar(v) {
        const d = Math.tanh(0.5 * v[1]);
        return v3.create(Math.cos(v[0]) * d, Math.sin(v[0]) * d);
    },
    
    transform_inverse: function(v, t, dst) {
        const b = v3.negate(t)
        const c = cx.conjugate(b)
        v = moebius.transform(v, { a: cx.one, b, c, d: cx.one })
        return dst ? v3.copy(v, dst) : v
    },

    transform: function(v, t, dst) {
        const c = cx.conjugate(t)
        const b = t
        v = moebius.transform(v, { a: cx.one, b, c, d: cx.one })
        return dst ? v3.copy(v, dst) : v
    },

    distance(u, v) {
        
        const uv2 = v3.distanceSq(u, v);
        const u2 = v3.lengthSq(u);
        const v2 = v3.lengthSq(v);
        const d = 2.0 * uv2 / (1 - u2) / (1 - v2);
        return Math.acosh(1 + d);
    } 
}


/**
 * @implements IGeometryModel
 */
export const HalfplaneModelGeometry = {

    contains: function(z) {
        return z[1] > 0
    },

    toDisk(z) {
        return moebius.transform(z, {
            a: cx.i, b: cx.one,
            c: cx.one, d: cx.i
        });
    },

    fromDisk(z) {
        return moebius.transform(z, {
            a: cx.i, b: v3.negate(cx.one),
            c: v3.negate(cx.one), d: cx.i
        });
    },

    toPolar(v) {
        return DiskModelGeometry.toPolar(this.toDisk(v))
    },

    fromPolar(v) {
        return this.fromDisk(DiskModelGeometry.fromPolar(v))
    },
    
    transform: function(z, z0, dst) {
        z = this.toDisk(z);
        z0 = this.toDisk(z0);
        z = this.fromDisk(DiskModelGeometry.transform(z, z0));
        return dst ? v3.copy(z, dst) : z
    },

    transform_inverse: function(z, z0, dst) {
        z = this.toDisk(z);
        z0 = this.toDisk(z0);
        z = this.fromDisk(DiskModelGeometry.transform_inverse(z, z0));
        return dst ? v3.copy(z, dst) : z
    },

    distance(u, v) {
        
        const uv2 = v3.distanceSq(u, v);
        const u2 = v3.lengthSq(u);
        const v2 = v3.lengthSq(v);
        const d = 2.0 * uv2 / (1 - u2) / (1 - v2);
        return Math.acosh(1 + d);
    } 
}
