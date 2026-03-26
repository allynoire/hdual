#version 300 es

/*
 * This shader is based on the work of Mattz.
 * Their implementation can be found on shadertoy: <https://www.shadertoy.com/view/wtj3Ry>
 */

#define HYPERBOLIC

precision mediump float;

#include "com.glsl"

uniform mat4 u_projectionMatrix;
uniform vec3 u_translation;
uniform vec3 u_pqr;
uniform vec3 u_gen;
uniform float u_thickness;
uniform float u_polyAlpha;
uniform vec3 u_polyColor0;
uniform vec3 u_polyColor1;
uniform vec3 u_polyColor2;
uniform vec3 u_lineColor;
uniform vec3 u_pointColor;
uniform vec4 u_parityColor;
uniform int u_iter;

in vec4 v_position;

out vec4 o_color;


/**
 * @source Calculations by Mattz <https://www.shadertoy.com/view/wtj3Ry>
 */
void setup_triangle(in vec3 pqr, out vec3[3] edges) {

    vec3 angles = PI / vec3(pqr);
    
    vec3 c = cos(angles);
    vec3 s = sin(angles);

    float cpqr = (c.x*c.y + c.z);
    
    float f2 = 1./(cpqr*cpqr - s.x*s.x*s.y*s.y);
    float f = sqrt(f2);
   
    float d2 = s.x*s.x*f2;
    
    float k = (cpqr - s.x*s.y)*f;

    float bsz = (c.x*c.z + c.y - s.x*s.z)*f;

    edges[0] = vec3(f*cpqr, s.x*f*c.y, d2);    
    edges[1] = vec3(s.x, -c.x, 0);
    edges[2] = vec3(0, 1, 0);
}


vec2 involution(vec2 z, vec3 edges[3], int iter, out float parity) {
    parity = 1.0;
    for (int i = 0; i < 32; ++i) {

        if (i >= iter) break;
        // reflection on j-th edge
        int j = 0;
        while (j < 3) {
            float d = sd_geodesic(z, edges[j]); // distance to the j-th edge
            
            // if the point is on the wrong side of the edge (not near the triangle) 
            if (d < 0.) { 
                // reflect
                z = reflect_pg(z, edges[j]);
                parity *= -1.0;
                break;
            }
            ++j; // count how many times the point is on the correct side
        }

        if (j == 3) // if the point is whitin the fundamental domain
            return z;
    }

    discard;
}


void main() {
    
    // position
    vec2 pos = (u_projectionMatrix * v_position).xy;
    vec2 gen = m_from_polar(u_gen.xy);
    vec2 z0 = m_from_polar(u_translation.xy);

    pos = m_transform_inv(pos, z0);

    if (len_sq(pos) > 1.0) discard;

    // setup triangle
    vec3 edges[3];
    setup_triangle(u_pqr, edges);

    // bring points into fundamental domain
    float parity;
    gen = involution(gen, edges, 32, parity);
    vec2 z = involution(pos, edges, u_iter, parity);

    float sides[3];
    float linedist = 1e6;
    float pointdist = sd_point(z, gen);
    for (int i = 0; i < 3; ++i) {
        vec2 gk = reflect_pg(gen, edges[i]);
        vec3 g = create_geodesic(gen, gk);
        sides[i] = sd_geodesic(z, g);
        // if dot is withing segment
        if (dot(gk-gen, z-gen) > 0.0)
            linedist = min(linedist, abs(sides[i]));
    }

    // correct parity for bowed side
    vec2 l = perp(reflect_pg(vec2(0), edges[0]));
    sides[0] *= sign(sd_line(gen, vec3(l, 0)));

    // color segments
    vec3 clr;
    if (sides[0] < 0.0 && sides[1] < 0.0)
        clr = u_polyColor1;
    else if(sides[2] < 0.0 && sides[0] > 0.0)
        clr = u_polyColor0;
    else
        clr = u_polyColor2;

    // color parity, lines, points
    clr = mix(clr, u_parityColor.rgb, u_parityColor.a * step(0.0, parity));
    clr = mix(clr, u_lineColor, 1.0 - step(u_thickness, linedist));
    clr = mix(clr, u_pointColor, 1.0 - step(u_thickness, pointdist));

    o_color = vec4(clr, 1);
}
