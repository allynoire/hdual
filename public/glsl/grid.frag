#version 300 es

precision mediump float;

#include "com.glsl"

uniform mat4 u_projectionMatrix;
uniform vec3 u_translation;
uniform float u_angleDivisions;
uniform float u_distanceDivisions;
uniform float u_scale;
uniform vec3 u_color0;
uniform vec3 u_color1;

in vec4 v_position;

out vec4 o_color;

void main() {
    vec2 pos = (u_projectionMatrix * v_position).xy;
 
    if (m_outside(pos)) discard;

    vec2 z0 = m_from_polar(u_translation.xy);
    pos = m_transform_inv(pos, z0);
    
    float d = m_dist(pos) / u_distanceDivisions;
    float fract_d = fract(d * 0.5);
    float step_d = step(0.5, fract_d);

    float a = atan(pos.y, pos.x) * u_angleDivisions / PI;
    float fract_a = fract(a * 0.5);
    float step_a = step(0.5, fract_a);

    vec3 clr = mix(u_color0, u_color1, ((1.0-step_a) * (1.0-step_d)) + (step_a * step_d));

    o_color = vec4(clr, 1);
}