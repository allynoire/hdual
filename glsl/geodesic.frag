#version 300 es

precision mediump float;

#include "com.glsl"

uniform mat4 u_projectionMatrix;
uniform vec3 u_translation;
uniform vec3 u_pointA;
uniform vec3 u_pointB;
uniform float u_scale;
uniform float u_thickness;
uniform float u_segment;
uniform vec3 u_color;

in vec4 v_position;

out vec4 o_color;

void main() {
    vec2 pos = (u_projectionMatrix * v_position).xy;

    if (m_outside(pos)) discard;

    vec2 a = m_from_polar(u_pointA.xy);
    vec2 b = m_from_polar(u_pointB.xy);
    vec2 z0 = m_from_polar(u_translation.xy);

    // transform endpoint into **world** space
    a = m_transform(a, z0);
    b = m_transform(b, z0);

    #ifdef HYPERBOLIC
        // create geodesic between `a` and `b` depending on model.
        #ifdef HALFPLANE
            vec3 g = h_create_geodesic(a, b);
        #else
            vec3 g = create_geodesic(a, b);
        #endif

        // check if `pos` is within the line segment.
        vec2 c = g.xy;
        if (u_segment * dot(perp(a-c), (pos-c)) * dot(perp(b-c), (pos-c)) > 0.0) discard;
        
        // get signed distance from line.
        float sd = sd_geodesic(pos, g);
    #else
        // create line between `a` and `b`.
        vec3 l = create_line(a, b);

        // check if `pos` is within the line segment
        if (u_segment * dot((a-b), (pos-b)) * dot((a-b), (pos-a)) > 0.0) discard;
        
        // get signed distance from line.
        float sd = sd_line(pos, l);
    #endif

    
    
    o_color = outline(u_color, u_thickness, abs(sd));
}
