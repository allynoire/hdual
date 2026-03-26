import { cx } from '../public/js/utility'
import { v3 } from '../public/js/libs/twgl-full.module'
import {toBeDeepCloseTo,toMatchCloseTo} from 'jest-matcher-deep-close-to';
import { DiskModelGeometry as D, HalfplaneModelGeometry as H } from '../public/js/geometry';
expect.extend({toBeDeepCloseTo, toMatchCloseTo});



test("Halfplane-Disk Conversion", () => {
    expect(H.fromDisk(cx.zero)).toBeDeepCloseTo(cx.i);
    expect(H.toDisk(cx.i)).toBeDeepCloseTo(cx.zero);
    const z = v3.create(56, -12)
    expect(H.fromDisk(H.toDisk(z))).toBeDeepCloseTo(z);
});

test("Halfplane-Scene Conversion", () => {
    const v = v3.create(0, 0);
    expect(D.fromPolar(v)).toBeDeepCloseTo(cx.zero)
    expect(H.fromPolar(v)).toBeDeepCloseTo(cx.i);
    expect(H.toPolar(cx.i)).toBeDeepCloseTo(v);
});

test("Halfplane Transform", () => {
    const z0 = v3.create(54, 0.003);
    expect(H.transform(cx.i, z0)).toBeDeepCloseTo(z0);
    expect(H.transform_inverse(z0, z0)).toBeDeepCloseTo(cx.i);
    expect(H.transform_inverse(z0, cx.i)).toBeDeepCloseTo(z0);
})