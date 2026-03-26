/**
 * Scene Model
 */

import { v3 } from './libs/twgl-full.module.js';


/**
 * 
 */
export class GeometryScene {

    invalidate() {
        this.listeners.forEach(callback => callback());        
    }

    addListener(callback) {
        this.listeners.push(callback);
    }

    getUserObjects() {
        return this.sceneObjects.filter(it => it.tag == 'userobject');
    }

    constructor() {
        this.listeners = []
        this.sceneObjects = []

        this.pointerPosition = v3.create();
    
        this.grid = new PolarGrid()
        this.wythoff = new WythoffTesselation({ isVisible: false })
        this.translation = { 
            theta: 0, radius: 0, invalidate: () => this.invalidate() 
        }
        this.selection = null

        this.addObject(this.wythoff)
        this.addObject(this.grid)
    }

    setSelection(obj) {
        if (this.selection != obj) {
            this.selection = obj;
            this.invalidate();
        }
    }

    setTranslation(z0) {
        this.translation.theta = z0[0]
        this.translation.radius = z0[1]
        this.invalidate();
    }

    getTranslation() {
        return v3.create(this.translation.theta, this.translation.radius);
    }

    addObject(object) {
        const idx = this.sceneObjects.findIndex(obj => obj === object)
        if (idx < 0)
        {
            this.sceneObjects.push(object)
            object.onAdded(this)
            this.invalidate()
        }
        return object
    }

    /**
     * 
     * @param {SceneObject} obj 
     */
    removeObject(object) {
        const idx = this.sceneObjects.findIndex(obj => obj === object)
        if (idx >= 0)
        {
            this.sceneObjects.splice(idx, 1)
            object.onRemoved(this);
            this.invalidate()
        }
    }

    addGeodesicCommand = () => {
        this.construction = new GeodesicConstruction(this);
    }

    addPointCommand = () => {
        this.construction = new PointConstruction(this)
    }

    addSegmentCommand = () => {
        this.construction = new GeodesicConstruction(this, {
            isSegment: true
        })
    }

    clearCommand = () => {
        this.getUserObjects().forEach(obj => this.removeObject(obj))
    }

    cancelConstructionCommand = () => {
        this.construction?.abort?.()
        this.construction = null;
    }

    resetTransformCommand = () => {
        this.setTranslation(v3.create())
    }
}

export class SceneObject {

    get typename() { return undefined }
    get sortOrder() { return undefined }
    
    constructor({ tag = null, isVisible = true } = {} ) {
        this.scene = null
        this.tag = tag;
        this.isVisible = isVisible
        this.dependentObjects = new Set()
    }

    invalidate() {
        this.scene?.invalidate()
    }

    onAdded(scene) {
        this.scene = scene
    }

    onRemoved(scene) {
        this.dependentObjects.forEach(obj => scene.removeObject(obj))
        this.scene = null
    }

    removeCommand = () => {
        this.scene.removeObject(this)
    }

    toggleVisibilityCommand = () => {
        this.isVisible = !this.isVisible;
        this.invalidate()
    }

    isSelected = () => {
        return this.scene?.selection == this
    }

    selectCommand = (ev) => {
        ev.preventDefault();
        this.scene.setSelection(this);
    }
}

export class Point extends SceneObject {

    get typename() { return 'point' }
    get sortOrder() { return 3 }

    getPolar() { return v3.create(this.theta, this.radius) }
    setPolar(p) { 
        this.theta = p[0];
        this.radius = p[1];
        this.invalidate();
    }
    
    constructor({ theta = 0, radius = 0, color = null }= {} ) {
        super(...arguments)
        this.theta = theta;
        this.radius = radius;
        this.color = color;
    }
}

export class Geodesic extends SceneObject {

    get typename() { return 'geodesic' }
    get sortOrder() { return 2 }

    constructor({ p, q, isSegment = false, color = null } = {}) {
        super(...arguments)
        if (!p) throw new Error();
        if (!q) throw new Error();
        this.p = p
        this.q = q
        this.color = color
        this.isSegment = isSegment
    }

    onAdded(scene) {
        super.onAdded(scene)
        this.p.dependentObjects.add(this)
        this.q.dependentObjects.add(this)
    }

    onRemoved(scene) {
        super.onRemoved(scene)
        this.p.dependentObjects.delete(this)
        this.q.dependentObjects.delete(this)
    }
}

export class PolarGrid extends SceneObject {

    get typename() { return 'polargrid' }
    get sortOrder() { return 0 }

    getThetaStep() { return Math.PI / this.angleDivisions; }
    getRadiusStep() { return this.distanceDivisions }

    constructor({angleDivisions=8, distanceDivisions=0.5}={}) {
        super(...arguments)
        this.angleDivisions = angleDivisions;
        this.distanceDivisions = distanceDivisions;
    }
}

export class WythoffTesselation extends SceneObject {

    get typename() { return 'wythoff' }
    get sortOrder() { return 1 }

    getSymbol() { return v3.create(this.p, this.q, this.r) }

    getAngleSum() {
        return Math.PI / this.p + Math.PI / this.q + Math.PI / this.r;
    }

    constructor({p=3, q=3, r=3, showOutline=true, showParity=true}={}) {
        super(...arguments)
        this.p = p;
        this.q = q;
        this.r = r;
        this.showOutline = showOutline;
        this.showParity = showParity;
        this.gen = new Point()
        this.iterations = 32;
    }

    onAdded(scene)
    {
        super.onAdded(scene)
        this.gen.dependentObjects.add(this)
        this.scene.addObject(this.gen)
    }

    onRemoved(scene)
    {
        this.geb.dependentObjects.delete(this)
        this.scene.removeObject(this.gen)
        super.onRemoved(scene)
    }

}

/**
 * @typedef Construction
 * @param {Boolean} isComplete
 * @param {String} instructionString
 * @param {Object} preview
 * @param {} setStep
 */

class PointConstruction
{
    constructor(scene) {
        this.scene = scene;
    }

    hint() {
        return "Select a point to construct."
    }

    setParameter(param) {
        
    }

    commit() {
        const point = this.scene.selection ?? new Point({ 
            theta: this.scene.pointerPosition[0],
            radius: this.scene.pointerPosition[1],
            tag: 'userobject'
        });
        this.scene.addObject(point)
    }
}

class GeodesicConstruction {

    constructor(scene, { isSegment = false } = {}) {
        this.scene = scene;
        this.isSegment = isSegment
        this.step = 0
    }

    hint() { 
        return [ 
            'Choose a start point.', 
            'Choose an end point.' 
        ][this.step]
    }

    setParameter(param) {
        switch (this.step) {
            case 0:
                break;
            case 1:
                this.q.setPolar(this.scene.pointerPosition);
                this.scene.invalidate()
                break;
        }
    }

    abort() {
        switch (this.step)
        {
            case 1:
                this.scene.removeObject(this.g);
                this.p = null;
                this.q = null;
                this.g = null;
                break;
        }
    }

    commit() {
        const { scene } = this;
        switch (this.step) {
            case 0:
                this.p = scene.selection ?? new Point({ 
                    theta: this.scene.pointerPosition[0],
                    radius: this.scene.pointerPosition[1],
                    tag: 'userobject'
                });

                this.q = new Point({ 
                    theta: this.scene.pointerPosition[0],
                    radius: this.scene.pointerPosition[1],
                });

                this.g = new Geodesic({
                    p: this.p, 
                    q: this.q,
                    isSegment: this.isSegment,
                    tag: 'userobject'
                })

                scene.addObject(this.p);
                scene.addObject(this.g);
                this.step = 1
                break

            case 1:
                if (scene.selection && scene.selection.typename == 'point') {
                    this.g.q = scene.selection
                    this.g.invalidate()
                }
                else {
                    this.q.tag = 'userobject'
                    scene.addObject(this.q);
                }
                
                this.p = null;
                this.q = null;
                this.g = null;
                this.step = 0;
                break
        }
    }
}
