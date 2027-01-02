/***************************************************************************************************
 * @file  get_directions_tangent.frag
 * @brief Implementation of the get_directions function for a mesh with tangents
 **************************************************************************************************/

#version 460 core

in vec2 v_tex_coords;
in vec3 v_tangent;
in vec3 v_bitangent;
in vec3 v_normal_tangent;
in vec3 v_tangent_view_position;
in vec3 v_tangent_position;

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

layout (binding = 2) uniform sampler2D u_normal_map;

// Needs to be defined in another .frag file.
float get_attenuation(int light_index, vec3 to_light);

void get_directions(out vec3 normal,
                    out vec3 light_direction,
                    out vec3 view_direction,
                    out float light_attenuation,
                    int light_index) {
    normal = normalize(texture(u_normal_map, v_tex_coords).rgb * 2.0f - 1.0f);

    mat3 tangent_to_world = mat3(v_tangent, v_bitangent, v_normal_tangent);
    mat3 world_to_tangent = transpose(tangent_to_world);

    vec3 to_light = world_to_tangent * u_light[light_index].position - v_tangent_position;

    light_direction = normalize(
        u_light[light_index].type == 1 ? world_to_tangent * u_light[light_index].direction : to_light);

    // The tangent space is orthonormal, so distances are the same in both spaces.
    light_attenuation = get_attenuation(light_index, tangent_to_world * to_light);

    view_direction = normalize(v_tangent_view_position - v_tangent_position);
}
