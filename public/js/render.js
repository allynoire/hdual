import { GeometryScene, PolarGrid, SceneObject } from "./scene.js";
import * as twgl from './libs/twgl-full.module.js';
import { v3 } from "./libs/twgl-full.module.js";
import { loadShaderSource } from "./loader.js";
import { toDeg } from "./utility.js";


/**
 * @typedef {Object} SceneRenderOptions
 * @property {GeometryScene} scene The scene to render
 * @property {any} projectionMatrix The view transform matrix
 * @property {any} vertexInfo The primitives to render
 */

/**
 * @typedef {Object} {ObjectRenderOptions}
 * @property {SceneObject} object
 * @property {GeometryScene} scene
 * @property {any} projectionMatrix
 * @property {any} vertexInfo
 */

/**
 * @typedef {Object} ObjectRenderAdapter
 * @property {(options: ObjectRenderOptions) => any} render
 * @property {(gl: WebGLRenderingContext) => void} init
 */


const RENDER_PARAMS = {

    lineThickness: 0.012,
    lineColor: v3.create(0.863, 0.208, 0.271),

    pointThickness: 0.012,
    pointColor: v3.create(0.161, 0.024, 0.38),

    wythoffLineThickness: 0.0075,
    wythoffPolyColor0: v3.create(0.9725, 0.8157, 0.1137),
    wythoffPolyColor1: v3.create(0.8588, 0.5882, 0.9686),
    wythoffPolyColor2: v3.create(0.5216, 0.9765, 0.9529),
    wythoffLineColor: v3.create(1, 1, 1),
    wythoffPointColor: v3.create(0, 0, 0),
    wythoffParityColor: new Float32Array([0.6275, 0.2078, 0.2078, 0.3]),
    
    gridPrimaryColor: v3.create(.8, .8, .8),
    gridSecondaryColor: v3.create(.9, .9, .9)
}


class GeometryRendererBase {

    /**
     * Construct a new geometry renderer for the given rendering context.
     * @param {WebGLRenderingContext} gl 
     */
    constructor(gl) {
        this.gl = gl
        this.adapters = new Map()
    }

    /** 
     * Initialize the rendering context.
     */
    async init() { }

    /**
     * Render the given scene to the rendering context.
     * @param {SceneRenderOptions} options 
     */
    render(options) {
        const { scene } = options;
        // console.log('rendering')
        scene.sceneObjects
            .filter(obj => obj.isVisible)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .forEach(obj => this.renderObject(obj, options));
    }


    renderObject(object, options) {
        // Check if object is visible
        if (!object.isVisible) return false;

        // Get render adapter for object
        const adapter = this.adapters.get(object.typename);
        if (adapter) 
            adapter.render({ object, ...options });
        else
            console.warn(`missing render adapter for ${object.typename}`)
        
    }
}


export class EuclideanRenderer extends GeometryRendererBase {

    async init() {
        const { gl, adapters } = this;

        // Fetch and preprocess shader sources
        const [
            flatVS,
            gridFS,
            pointFS,
            geodesicFS,
            wythoffFS
        ] = await Promise.all([
            loadShaderSource('flat.vert'),
            loadShaderSource('grid.frag'),
            loadShaderSource('point.frag'),
            loadShaderSource('geodesic.frag'),
            loadShaderSource('ewythoff.frag')
        ]);

        // Compile shader programs
        const infos = await twgl.createProgramInfosAsync(gl, {
            grid: [ flatVS, gridFS ],
            point: [ flatVS, pointFS ],
            geodesic: [ flatVS, geodesicFS ],
            wythoff: [ flatVS, wythoffFS ]
        });

        // Assign render adapters
        adapters.set('point',
            new PointRenderAdapter(gl, infos.point)
        )
        adapters.set('polargrid',
            new GridRenderAdapter(gl, infos.grid)
        )
        adapters.set('geodesic',
            new GeodesicRenderAdapter(gl, infos.geodesic)
        )
        adapters.set('wythoff',
            new EWythoffRenderAdapter(gl, infos.wythoff)
        )
    }
}


export class DiskModelRenderer extends GeometryRendererBase {

    async init() {
        const { gl, adapters } = this;

        // Fetch and preprocess shader sources
        const [
            flatVS,
            gridFS,
            pointFS,
            geodesicFS,
            wythoffFS
        ] = await Promise.all([
            loadShaderSource('flat.vert'),
            loadShaderSource('grid.frag', ['HYPERBOLIC']),
            loadShaderSource('point.frag', ['HYPERBOLIC']),
            loadShaderSource('geodesic.frag', ['HYPERBOLIC']),
            loadShaderSource('hwythoff.frag')
        ]);

        // Compile shader programs
        const infos = await twgl.createProgramInfosAsync(gl, {
            grid: [ flatVS, gridFS ],
            point: [ flatVS, pointFS ],
            geodesic: [ flatVS, geodesicFS ],
            wythoff: [ flatVS, wythoffFS ]
        });

        // Assign render adapters
        adapters.set('point',
            new PointRenderAdapter(gl, infos.point)
        )
        adapters.set('polargrid',
            new GridRenderAdapter(gl, infos.grid)
        )
        adapters.set('geodesic',
            new GeodesicRenderAdapter(gl, infos.geodesic)
        )
        adapters.set('wythoff',
            new HWythoffRenderAdapter(gl, infos.wythoff)
        )
    }
}


export class HalfplaneModelRenderer extends GeometryRendererBase {

    async init() {
        const { gl, adapters } = this;

        // Fetch and preprocess shader sources
        const [
            flatVS,
            gridFS,
            pointFS,
            geodesicFS,
            wythoffFS
        ] = await Promise.all([
            loadShaderSource('flat.vert'),
            loadShaderSource('grid.frag', ['HYPERBOLIC', 'HALFPLANE']),
            loadShaderSource('point.frag', ['HYPERBOLIC', 'HALFPLANE']),
            loadShaderSource('geodesic.frag', ['HYPERBOLIC', 'HALFPLANE']),
            loadShaderSource('hwythoff.frag', ['HALFPLANE'])
        ]);

        // Compile shader programs
        const infos = await twgl.createProgramInfosAsync(gl, {
            grid: [ flatVS, gridFS ],
            point: [ flatVS, pointFS ],
            geodesic: [ flatVS, geodesicFS ],
            wythoff: [ flatVS, wythoffFS ]
        });

        // Assign render adapters
        adapters.set('point',
            new PointRenderAdapter(gl, infos.point)
        )
        adapters.set('polargrid',
            new GridRenderAdapter(gl, infos.grid)
        )
        adapters.set('geodesic',
            new GeodesicRenderAdapter(gl, infos.geodesic)
        )
        adapters.set('wythoff',
            new HWythoffRenderAdapter(gl, infos.wythoff)
        )
    }
}


class ObjectRenderAdapterBase {

    constructor(gl, programInfo) {
        this.gl = gl;
        this.programInfo = programInfo;
    }

    getUniforms(options) { return { } }

    render(options) {
        const { vertexInfo } = options;
        const { gl, programInfo, getUniforms } = this;
        const uniforms = getUniforms(options);

        gl.useProgram(programInfo.program);
        twgl.setUniforms(programInfo, uniforms);
        twgl.setBuffersAndAttributes(gl, programInfo, vertexInfo);
        twgl.drawBufferInfo(gl, vertexInfo);
    }
}


class GridRenderAdapter extends ObjectRenderAdapterBase {
    /**
     * 
     * @param {{object: PolarGrid, scene:GeometryScene}} param0 
     * @returns 
     */
    getUniforms({object, scene, projectionMatrix}) {
        return {
            'u_projectionMatrix': projectionMatrix,
            'u_translation': scene.getTranslation(),
            'u_angleDivisions': object.angleDivisions,
            'u_distanceDivisions': object.distanceDivisions,
            'u_color0': RENDER_PARAMS.gridPrimaryColor,
            'u_color1': RENDER_PARAMS.gridSecondaryColor,
        }
    }
}


class PointRenderAdapter extends ObjectRenderAdapterBase {
    getUniforms(options) {
        const { object, scene, projectionMatrix } = options;
        const highlight = object == scene.selection || object == scene.hover
        return {
            'u_projectionMatrix': projectionMatrix,
            'u_translation': scene.getTranslation(),
            'u_point': object.getPolar(),
            'u_selected': highlight ? 1.0 : 0.0,
            'u_color': RENDER_PARAMS.pointColor,
            'u_thickness': RENDER_PARAMS.pointThickness
        };
    }
}


class GeodesicRenderAdapter extends ObjectRenderAdapterBase {
    getUniforms(options) {
        const { object, scene, projectionMatrix } = options;
        return {
            'u_projectionMatrix': projectionMatrix,
            'u_translation': scene.getTranslation(),
            'u_pointA': object.p.getPolar(),
            'u_pointB': object.q.getPolar(),
            'u_segment': object.isSegment ? 1.0 : 0.0,
            'u_thickness': RENDER_PARAMS.lineThickness,
            'u_color': RENDER_PARAMS.lineColor
        };
    }
    render(options) {
        const { object: g } = options;
        if (g.p.theta == g.q.theta && g.p.radius == g.q.radius)
            return;
        if (g.p.radius == 0 && g.q.radius == 0)
            return
        super.render(options);
    }
}


class EWythoffRenderAdapter extends ObjectRenderAdapterBase {
    getUniforms(options) {
        const { object, scene, projectionMatrix } = options;
        return {
            'u_projectionMatrix': projectionMatrix,
            'u_translation': scene.getTranslation(),
            'u_pqr': object.getSymbol(),
            'u_gen': object.gen.getPolar(),
            'u_thickness': object.showOutline ? RENDER_PARAMS.wythoffLineThickness : 0.0,
            'u_polyColor0': RENDER_PARAMS.wythoffPolyColor0,
            'u_polyColor1': RENDER_PARAMS.wythoffPolyColor1,
            'u_polyColor2': RENDER_PARAMS.wythoffPolyColor2,
            'u_lineColor': RENDER_PARAMS.wythoffLineColor,
            'u_pointColor': RENDER_PARAMS.wythoffPointColor,
            'u_parityColor': object.showParity ? RENDER_PARAMS.wythoffParityColor : [ 0, 0, 0, 0 ],
            'u_iter': object.iterations
        };
    }

    render(options) {
        if (Math.round(toDeg(options.object.getAngleSum())) != 180) return;
        super.render(options);
    }
}


class HWythoffRenderAdapter extends ObjectRenderAdapterBase {
    getUniforms(options) {
        const { object, scene, projectionMatrix } = options;
        return {
            'u_projectionMatrix': projectionMatrix,
            'u_translation': scene.getTranslation(),
            'u_pqr': object.getSymbol(),
            'u_gen': object.gen.getPolar(),
            'u_thickness': object.showOutline ? RENDER_PARAMS.wythoffLineThickness : 0.0,
            'u_polyColor0': RENDER_PARAMS.wythoffPolyColor0,
            'u_polyColor1': RENDER_PARAMS.wythoffPolyColor1,
            'u_polyColor2': RENDER_PARAMS.wythoffPolyColor2,
            'u_lineColor': RENDER_PARAMS.wythoffLineColor,
            'u_pointColor': RENDER_PARAMS.wythoffPointColor,
            'u_parityColor': object.showParity ? RENDER_PARAMS.wythoffParityColor : [ 0, 0, 0, 0 ],
            'u_iter': object.iterations
        };
    }

    render(options) {
        if (Math.round(toDeg(options.object.getAngleSum())) >= 180) return;
        super.render(options);
    }
}
