#version 300 es

precision mediump float;

#include "com.glsl"

uniform mat4 u_projectionMatrix;
uniform vec3 u_translation;
uniform vec3 u_point;
uniform float u_selected;
uniform float u_thickness;
uniform vec3 u_color;

in vec4 v_position;

out vec4 o_color;

void main() {
    vec2 pos = (u_projectionMatrix * v_position).xy;
    vec2 p = m_from_polar(u_point.xy);
    vec2 z0 = m_from_polar(u_translation.xy);

    p = m_transform(p, z0);

    float sd = sd_point(pos, p);
    if (u_selected > 0.0) sd *= 0.5;

    o_color = outline(u_color, u_thickness, sd);
}
