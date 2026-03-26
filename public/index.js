import { GeometryScene, Point, Geodesic } from './js/scene.js';
import { GeometryViewController } from './js/view.js';
import tiny from './js/libs/tinybind.esm.js'
import { toDeg, toRad } from './js/utility.js';

const DOCS_URL = 'https://thesis-docs-b7b3f5.pages.ti.bfh.ch'

const scene = new GeometryScene();
const presets = [
    { key: '3-33', label: 'Regular Triangle', p: 3, q: 3, r: 3 },
    { key: '4-24', label: 'Regular Square', p: 4, q: 2, r: 4 },
    { key: '4-52', label: 'Regular Pentagonal', p: 4, q: 5, r: 2 }, 
    { key: '3-62', label: 'Regular Hexagonal', p: 3, q: 6, r: 2 }, 
    { key: '3-72', label: 'Regular Heptagonal', p: 3, q: 7, r: 2 }, 
]

setupTinybind();
setupScene();

document.addEventListener('DOMContentLoaded', load)


function load() {

    const canvas = document.querySelectorAll('canvas');
    const inspector = document.querySelector('body');
    
    const mainView = new GeometryViewController({
        name: 'Euclidean View',
        canvas: canvas[0],
        scene: scene,
        geometry: 'disk'
    });
    
    const splitView = new GeometryViewController({
        name: 'Hyperblic View',
        canvas: canvas[1],
        scene: scene,
        geometry: 'euclidean'
    });

    mainView.init().then(() => mainView.attach());
    splitView.init().then(() => splitView.attach());

    const model = {
        scene,
        presets,
        docs_url: DOCS_URL,
        showSplit: true,
        setMainView: (ev) => {
            mainView.setGeometry(ev.target.value)
        },
        setSplitView: (ev) => {
            splitView.setGeometry(ev.target.value)
        },
        applyTessellation: (ev) => {
            ev.preventDefault()
            const key = ev.target.dataset['key']
            const preset = presets.find(it => it.key == key)
            if (!preset) {
                console.warn('unknown preset', key)
                return
            }
            const { p, q, r, theta=0, radius=0 } = preset
            const wythoff = scene.wythoff
            wythoff.p = p
            wythoff.q = q
            wythoff.r = r
            wythoff.gen.theta = theta
            wythoff.gen.radius = radius
            wythoff.invalidate()
        }
    }

    tiny.bind(inspector, model);
    

}

function setupTinybind()
{
    const setter = tiny.adapters['.'].set;
    tiny.adapters['.'].set = function(obj, keypath, value) {
        setter(obj, keypath, value);
        obj.invalidate?.() // invalidate the scene if a scene property is changed
    }
    
    tiny.formatters.is = function(value, other) {
        return value === other;
    }
    
    tiny.formatters.locale = function(value) {
        return value.toLocaleString('en', {
    
        })
    }
    
    tiny.formatters.deg = {
        read: function(value) {
            return toDeg(value) % 360
        },
        publish: function(value) {
            return toRad(value % 360)
        }
    }
}

function setupScene() {

    const wythoff = scene.wythoff;

    wythoff.isVisible = true
    wythoff.p = 4
    wythoff.q = 3
    wythoff.r = 5
    wythoff.gen.theta = toRad(20)
    wythoff.gen.radius = 0.9

    const r = 1;

    for (let i = 0; i < 4; ++i) {

        const theta = i * Math.PI / 2 + Math.PI / 4

        const p = new Point({
            theta: theta + toRad(10),
            radius: r,
            tag: 'userobject'
        })

        const q = new Point({
            theta: theta - toRad(10),
            radius: r,
            tag: 'userobject'
        })

        const g = new Geodesic({ p, q, tag: 'userobject' })

        scene.addObject(p);
        scene.addObject(q);
        scene.addObject(g)
    }
}
