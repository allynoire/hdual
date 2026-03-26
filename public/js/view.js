/**
 * Rendering the scene
 */

import { GeometryController } from './controller.js';
import { DiskModelGeometry, EuclideanGeometry, HalfplaneModelGeometry } from './geometry.js';
import * as twgl from './libs/twgl-full.module.js';
import { v3, m4 } from './libs/twgl-full.module.js';
import { DiskModelRenderer, EuclideanRenderer, HalfplaneModelRenderer } from './render.js';
import { GeometryScene } from './scene.js';


const QUAD_ATTR = {
    'indices': [ 0, 1, 2, 3, 1, 2 ],
    'position': [
        -1, -1, 0, 
        -1, 1, 0, 
        1, -1, 0,
        1, 1, 0,
    ]
}



/**
 * @typedef {Object} GeometryViewOptions
 * @property {HTMLCanvasElement} canvas
 * @property {GeometryScene} scene
 * @property { Map<string, any> } renderers
 * @property {GeometryModel} geometry
 * @property {GeometryController} controller
 */


/**
 * A view for rendering geometry to a HTML canvas using a geometry model.
 */
export class GeometryViewController {

    /**
     * 
     * @param {GeometryViewOptions} options
     */
    constructor(options) {
        // Setup options
        this.name = options.name;
        this.gl = twgl.getContext(options.canvas);
        this.scene = options.scene;
        this.geometries = {
            "euclidean": {
                renderer: new EuclideanRenderer(this.gl),
                controller: new GeometryController(this.scene, EuclideanGeometry)
            },
            "disk": {
                renderer: new DiskModelRenderer(this.gl),
                controller: new GeometryController(this.scene, DiskModelGeometry)
            },
            "halfplane": {
                renderer: new HalfplaneModelRenderer(this.gl),
                controller: new GeometryController(this.scene, HalfplaneModelGeometry)
            }
        }
        
        this.renderer = this.geometries[options.geometry].renderer;
        this.controller = this.geometries[options.geometry].controller
        // Setup instantiate variables
        this.resolution = v3.create();
        this.displayMatrix = m4.create();
        this.projectionMatrix = m4.create();
    
        // Setupt controller
        this.updateLock = null
    }


    /**
     * Start listening for events on the canvas and scene
     */
    attach() {

        // Observe size changes on the canvas element
        this.resizseObserver = new ResizeObserver(this.resize.bind(this))
        this.resizseObserver.observe(this.gl.canvas);

        // Observe all changes to the scene
        this.scene.addListener(this.onSceneChange.bind(this))

        // Observe mouse events
        this.gl.canvas.addEventListener('pointerdown', (ev) => this.onPointerEvent(ev, this.controller.onPointerDown))
        this.gl.canvas.addEventListener('pointerup', (ev) => this.onPointerEvent(ev, this.controller.onPointerUp))
        this.gl.canvas.addEventListener('pointermove', (ev) => this.onPointerEvent(ev, this.controller.onPointerMove))
        

        // Observe keyboard input
        document.addEventListener('keydown', (ev) => this.onKeyDown(ev, this.controller.onKeyDown))


        this.resize()
    }


    /**
     * Initialize resources for rendering
     */
    async init() {

        // Initialize vertex buffer and renderers for context
        this.vertexInfo = twgl.createBufferInfoFromArrays(this.gl, QUAD_ATTR)
        
        await Promise.all(
            Object.values(this.geometries).map(it => it.renderer.init())
        );

        this.gl.enable(this.gl.BLEND)
        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA)
    }
    

    /**
     * Update viewport and draw buffer
     */
    resize() {
        // console.log('Canvas resized, redrawing')
        
        const canvas = this.gl.canvas

        twgl.resizeCanvasToDisplaySize(canvas, window.devicePixelRatio)
        this.gl.viewport(0, 0, canvas.width, canvas.height)
        

        this.resolution[0] = canvas.width;
        this.resolution[1] = canvas.height;
        this.resolution[2] = 1;

        const aspect = v3.divScalar(this.resolution, Math.min(this.resolution[0], this.resolution[1]))
        m4.scaling(aspect, this.projectionMatrix);
        
        m4.translation(v3.create(-1, 1, 0), this.displayMatrix);
        m4.scale(this.displayMatrix, v3.divide(v3.create(2, -2, 0), this.resolution), this.displayMatrix);
        m4.multiply(this.projectionMatrix, this.displayMatrix, this.displayMatrix)
       
        this.render()
    }

    /**
     * Render the scene to the canvas
     */
    render() {
        
        if (!this.gl.canvas.checkVisibility())
            return;

        // console.log(`Rendering`);

        this.gl.clear(this.gl.COLOR_BUFFER_BIT)

        this.renderer.render({
            scene: this.scene,
            projectionMatrix: this.projectionMatrix,
            vertexInfo: this.vertexInfo
        })
        
    }


    setGeometry(geometry) {
        this.renderer = this.geometries[geometry].renderer;
        this.controller = this.geometries[geometry].controller
        this.render();
    }

    /**
     * Called if the scene is modified. Redraws the scene if necessary.
     */
    onSceneChange(property, lock) {
        // Avoid redrawing when receiving the same update notification for different properties.
        this.updateLock = lock
        this.render()
    }
    

    /**
     * Called on pointer events on the canvse. Used to relay events to the Controller.
     */
    /**
     * 
     * @param {PointerEvent} ev
     */
    onPointerEvent(ev, relay) {
        // Transform display space to view space
        const position = v3.create(ev.offsetX, ev.offsetY)
        const previous = v3.create(ev.movementX, ev.movementY)
        v3.subtract(position, previous, previous);

        v3.mulScalar(previous, window.devicePixelRatio, previous)
        v3.mulScalar(position, window.devicePixelRatio, position)

        m4.transformPoint(this.displayMatrix, previous, previous)
        m4.transformPoint(this.displayMatrix, position, position)

        if (!this.controller.geometry.contains(position))
            return;

        // relay the event
        relay({ 
            buttons: ev.buttons,
            position: position,
            previous: previous
        });
    }

    onKeyDown(ev, relay) {
        if (this.gl.canvas.matches(':hover')) {
            relay(ev)
        }
    }
}
