/**
 * Constants
 */

const float TOL = 1e-6;
const float PI = acos(-1.);
const vec2 cx_i = vec2(0, 1);
const vec2 cx_one = vec2(1, 0);


/**
 * Geometry Operations
 */

vec2 perp(vec2 v) { return vec2(-v.y, v.x); }

float len_sq(vec2 v) { return dot(v, v); }

/**
 * Signed Distance Functions
 */

float sd_point(vec2 v, vec2 p) { return length(v - p); }

float sd_line(vec2 v, vec3 l) { return dot(v, l.xy) - l.z; }

float sd_circle(vec2 v, vec3 c) { return length(v - c.xy) - sqrt(c.z); }

float sd_geodesic(vec2 v, vec3 g) { return g.z == 0.0 ? sd_line(v, g) : sd_circle(v, g); }

/**
 * @author Inigo Quilez
 * @source <https://iquilezles.org/articles/distfunctions2d/>
 */
float sd_segment(vec2 v, vec2 p, vec2 q) {
    vec2 vp = v-p;
    vec2 qp = q-p;
    float h = clamp(dot(vp, qp) / dot(qp, qp), 0.0, 1.0 );
    return length(vp - qp*h);
}




/**
 * Reflections
 */

vec2 reflect_pl(vec2 p, vec3 l) {
    return p - l.xy * sd_line(p, l) * 2.0;
}

vec2 reflect_pg(vec2 p, vec3 g) {
    if (g.z == 0.0) {
        return p - g.xy * 2.0 * dot(p, g.xy);
    } 
    else {
        p -= g.xy;
        g.z /= len_sq(p);
        return p * g.z + g.xy;
    }
}


vec2 intersect_ll(vec3 l1, vec3 l2) {
    vec3 a = cross(l1, l2);
    return -a.xy / a.z;
}


/**
 * Geometric elements
 */

vec3 create_polar(vec2 p) { return vec3(p.xy, -0.5 * dot(p, p) - 0.5); }

vec3 h_create_geodesic(vec2 p, vec2 q) {
    if (abs(p.x - q.x) < TOL) {
        return vec3(1, 0, p.x);
    }
    else {
        vec2 c = vec2((len_sq(q) - len_sq(p))/(q.x - p.x)/2.0, 0);
        return vec3(c, len_sq(c - p));
    }
}

vec3 create_geodesic(vec2 p, vec2 q) {
    vec3 l1 = create_polar(p);
    vec3 l2 = create_polar(q);
    vec3 a = cross(l1, l2); // intersect
    if (abs(a.z) < TOL) {
        vec2 n = normalize(perp(p-q));
        return vec3(n, 0.0);
    }
    else {
        vec2 c = a.xy / a.z;
        float r2 = len_sq(c - p);
        return vec3(c, r2);
    }
}

vec3 create_line(vec2 p, vec2 q) {
    vec2 n = normalize(perp(q - p));
    return vec3(n, dot(n, p));
}


/**
 * Complex number operations
 */

vec2 cx_recp(vec2 z) {
    float q = z.x * z.x + z.y * z.y;
    return vec2(z.x / q, -z.y / q);
}
vec2 cx_conj(vec2 z) { 
    return vec2(z.x, -z.y);
}

vec2 cx_mul(vec2 z1, vec2 z2) { 
    return vec2(z1.x * z2.x - z1.y * z2.y, z1.x * z2.y + z1.y * z2.x); 
}

vec2 cx_div(vec2 z1, vec2 z2) { 
    return cx_mul(z1, cx_recp(z2));
} 

float cx_arg(vec2 z);

float cx_mag(vec2 z) { return length(z); }


vec2 halfplane_to_disk(vec2 z) {
    return cx_div(cx_mul(z, cx_i) + cx_one, z + cx_i);
}

vec2 disk_to_halfplane(vec2 z) {
    return cx_div(cx_mul(z, cx_i) - cx_one, -z + cx_i);
}

/**
 * Model specific functions
 */

vec2 m_from_polar(vec2 v) {
    #ifdef HYPERBOLIC
    return vec2(cos(v.x), sin(v.x)) * tanh(v.y * 0.5);
    #else
    return vec2(cos(v.x), sin(v.x)) * v.y;
    #endif
}

float m_dist(vec2 v) {
    #ifdef HYPERBOLIC
    return 2.0 * atanh(length(v));
    #else
    return length(v);
    #endif
}

vec2 m_transform(vec2 z, vec2 z0) {
    #ifdef HYPERBOLIC
    z = cx_div(z + z0, cx_mul(cx_conj(z0), z) + vec2(1, 0));
    #ifdef HALFPLANE
    z = disk_to_halfplane(z);
    #endif
    return z;
    #else
    return z + z0;
    #endif
}

vec2 m_transform_inv(vec2 z, vec2 z0) {
    #ifdef HYPERBOLIC
    #ifdef HALFPLANE
    z = halfplane_to_disk(z);
    #endif
    return cx_div(z - z0, cx_mul(cx_conj(-z0), z) + vec2(1, 0));
    #else
    return z - z0;
    #endif
}

bool m_outside(vec2 z) {
    #ifdef HYPERBOLIC
    #ifdef HALFPLANE
    return z.y < 0.0;
    #endif
    return len_sq(z) > 1.0;
    #else
    return false;
    #endif
}

vec4 outline(vec3 color, float thickness, float d) {
    vec4 clr = vec4(0);
    clr = mix(vec4(color, 1), clr, step(thickness, d));
    return clr;
}

