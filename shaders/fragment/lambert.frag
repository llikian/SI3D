/***************************************************************************************************
 * @file  phong.frag
 * @brief Fragment shader implementing a basic lambertian diffuse
 **************************************************************************************************/

#version 460 core

in vec3 v_position;
in vec3 v_normal;

out vec4 frag_color;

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
uniform int u_light_count;

uniform vec4 u_color;

void main() {
    const float ambient = 0.2f;

    vec3 normal = normalize(v_normal);
    vec3 radiance = vec3(0.0f);

    for(int i = 0; i < u_light_count; ++i) {
        vec3 to_light = u_light[i].position - v_position;
        vec3 light_direction = normalize(u_light[i].type == 1 ? u_light[i].direction : to_light);
        float falloff = u_light[i].type == 1 ? 1.0f : 1.0f / max(dot(to_light, to_light), 1.0e-4f);

        float diffuse = max(dot(normal, light_direction), 0.0f);
        radiance += diffuse * falloff * u_light[i].intensity * u_light[i].color;
    }

    frag_color = vec4(u_color.rgb * (ambient + radiance), u_color.a);
}
