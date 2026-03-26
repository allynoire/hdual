/**
 * Manipulating the scene
 */

import { v3 } from "./libs/twgl-full.module.js";
import { GeometryScene } from "./scene.js";
import { sdPoint } from "./utility.js";

/**
 * @typedef GeometryPointerEvent
 * @property { import("./libs/twgl-full.module.js").Vec3 } position
 * @property { Number } buttons
 */

export class GeometryController {

    /**
     * 
     * @param {GeometryScene} scene 
     * @param {import("./geometry.js").IGeometryModel} geometry 
     */
    constructor(scene, geometry) {
        this.scene = scene
        this.geometry = geometry
        this.pointerDownPosition = v3.create();
        this.pointerPosition = v3.create();
    }


    /**
     * Returns the translation in geometry model space
     */
    get translation() { 
        return this.geometry.fromPolar(this.scene.getTranslation()) 
    }


    /**
     * Event handler for pointer down
     * @param {GeometryPointerEvent} ev 
     */
    onPointerDown = (ev) => {
        // console.log('BEGIN POINTER DOWN')
        this.geometry.transform_inverse(ev.position, this.translation, this.pointerDownPosition)
        this.scene.setSelection(this.getObjectAt(ev.position))
        // console.log('END POINTER DOWN')
    }
    

    /**
     * Event handler for pointer up
     * @param {GeometryPointerEvent} ev 
     */
    onPointerUp = (ev) => {
        // console.log('pointer up')
        this.scene.construction?.commit()
    }
    

    /**
     * Event handler for pointer move
     * @param {GeometryPointerEvent} ev 
     */
    onPointerMove = (ev) => {
        // console.log('BEGIN POINTER MOVE')
        const { scene, geometry, translation } = this

        geometry.transform_inverse(ev.position, translation, this.pointerPosition);
        //geometry.transform_inverse(ev.previous, translation, this.pointerDownPosition)

        v3.copy(geometry.toPolar(this.pointerPosition), scene.pointerPosition);

        const selected = scene.selection;

        if (scene.construction) {
            scene.construction.setParameter(geometry.toPolar(this.pointerPosition))
            scene.setSelection(this.getObjectAt(ev.position))
        }
        else if (ev.buttons == 1) {
            if (selected) {
                if (selected.typename == 'point') {
                    selected.setPolar(scene.pointerPosition);
                }
            } 
            else {
                
                this.updateTranslation()
                //v3.copy(this.pointerPosition, this.pointerDownPosition)
                //scene.transform.translation = geometry.toPolar(ev.position)
            }
        }
        else {
            const objectAt = this.getObjectAt(ev.position)
            scene.setSelection(objectAt)
        }
        // console.log('END POINTER MOVE')
    }


    updateTranslation() {
        const { scene, geometry, pointerPosition, pointerDownPosition, translation } = this

        const z0 = translation;
        geometry.transform(z0, pointerPosition, z0);
        geometry.transform_inverse(z0, pointerDownPosition, z0);
        scene.setTranslation(geometry.toPolar(z0))
    }


    /**
     * Event handler for key down
     * @param {KeyboardEvent} ev 
     */
    onKeyDown = (ev) => {
        if (ev.repeat) return
        const consumed = this.processKey(ev.key);
        if (consumed) ev.stopImmediatePropagation()
    }


    /**
     * Updates the object selection
     */
    getObjectAt(position) {
        const { scene, geometry, translation } = this
        let objectAt = null
        for (let obj of scene.sceneObjects) {
            if (obj.typename == 'point') {
                let pos = geometry.fromPolar(obj.getPolar());
                geometry.transform(pos, translation, pos);
                const d = sdPoint(pos, position);
                if (d < 0.1) objectAt = obj
            }
        }
        return objectAt;
    }


    /**
     * 
     * @param {} key 
     * @returns 
     */
    processKey(key) {
        const { scene, geometry, pointerPosition } = this

        switch (key) {
            case 'Backspace':
                if (scene.selection && scene.selection.tag == 'userobject')
                    scene.selection?.removeCommand()
                return true
            case 'r':
                scene.resetTransformCommand()
                return true
            case 'g':
                if (scene.construction)
                    scene.cancelCommand()
                else
                    scene.addGeodesicCommand()
                return true
            case 's':
                if (scene.construction)
                    scene.cancelCommand()
                else
                    scene.addSegmentCommand()
                return true
            case 'p':
                if (scene.construction)
                    scene.cancelCommand()
                else
                    scene.addPointCommand()
                return true
            case 'Escape':
                scene.cancelConstructionCommand()
                return true
        }

    }
}
