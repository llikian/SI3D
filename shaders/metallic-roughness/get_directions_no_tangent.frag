/***************************************************************************************************
 * @file  get_directions_no_tangent.frag
 * @brief Implementation of the get_directions function for a mesh without tangents
 **************************************************************************************************/

#version 460 core

in vec3 v_position;
in vec3 v_normal;
in vec2 v_tex_coords;

#define MAX_LIGHTS 16

struct Light {
    float intensity;
    vec3 color;
    vec3 position;
    vec3 direction;
    int type;               // 0: point, 1: directional, 2: spot
    float range;            // 0 means infinite
    float inner_cone_cosine;
    float outer_cone_cosine;
};

uniform Light u_light[MAX_LIGHTS];
uniform int u_light_count; // Only used to declare the lights' uniforms in this program.

uniform vec3 u_camera_position;

layout(binding = 2) uniform sampler2D u_normal_map;

// Needs to be defined in another .frag file.
float get_attenuation(int light_index, vec3 to_light);

void get_directions(out vec3 normal,
                    out vec3 light_direction,
                    out vec3 view_direction,
                    out float light_attenuation,
                    int light_index) {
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

    vec3 to_light = u_light[light_index].position - v_position;

    light_direction = normalize(u_light[light_index].type == 1 ? u_light[light_index].direction : to_light);
    light_attenuation = get_attenuation(light_index, to_light);
    view_direction = normalize(u_camera_position - v_position);
}
