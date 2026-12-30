/***************************************************************************************************
 * @file  get_directions_no_tangent.frag
 * @brief Implementation of the get_directions function for a mesh without tangents
 **************************************************************************************************/

#version 460 core

in vec3 v_position;
in vec3 v_normal;
in vec2 v_tex_coords;

struct Light {
    float intensity;
    vec3 color;
    vec3 position;
};
uniform Light u_light;

uniform vec3 u_camera_position;

layout(binding = 2) uniform sampler2D u_normal_map;

void get_directions(out vec3 normal, out vec3 light_direction, out vec3 view_direction) {
    vec3 dp1 = dFdx(v_position);
    vec3 dp2 = dFdy(v_position);
    vec2 duv1 = dFdx(v_tex_coords);
    vec2 duv2 = dFdy(v_tex_coords);

    vec3 dp2perp = cross(dp2, v_normal);
    vec3 dp1perp = cross(v_normal, dp1);
    vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
    vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;

    float m = max(dot(T, T), dot(B, B));
    if (m <= 0.0) {
        normal = v_normal;
    } else {
        float invMax = inversesqrt(m);

        vec3 n = texture(u_normal_map, v_tex_coords).xyz * 2.0 - 1.0;

        mat3 TBN = mat3(T * invMax, -B * invMax, v_normal);
        normal = normalize(TBN * n);
    }

    light_direction = normalize(u_light.position - v_position);
    view_direction = normalize(u_camera_position - v_position);
}
