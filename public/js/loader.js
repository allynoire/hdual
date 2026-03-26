const baseDir = './glsl/';
const includeRegex = /^#include\s+"(.+?)"$/gm;

const cache = new Map();


async function fetchShaderSoruce(fileName) {
    if (cache.has(fileName)) 
        return await cache.get(fileName);
    const filePath = baseDir + fileName;
    const promise = fetch(filePath).then(res => res.ok ? res.text() : Promise.reject(`failed to load shader source '${fileName}'`))
    cache.set(fileName, promise);
    return await promise;
}


/**
 * 
 * @param {String} fileName
 * @param { { definitions: string[] } } options
 * @returns {Promise<String>}
 */
export async function loadShaderSource(fileName, definitions) {
    
    let shaderSource = await fetchShaderSoruce(fileName)
    
    if (definitions) {
        const s = definitions.map(it => `#define ${it}\n`).join('')
        const idx = shaderSource.indexOf('\n') + 1;
        if (idx > 0) {
            shaderSource = shaderSource.substring(0, idx) + s + shaderSource.substring(idx);
        }
    }

    return inlineIncludes(shaderSource);
}


/**
 * 
 * @param {String} shaderSource 
 */
export async function inlineIncludes(shaderSource) {
    const includes = new Map();
    for (let match of shaderSource.matchAll(includeRegex)) {
        const fileName = match[1];
        includes.set(fileName, await loadShaderSource(fileName));
    }
    return shaderSource.replaceAll(includeRegex, (_, fileName) => includes.get(fileName));
}
