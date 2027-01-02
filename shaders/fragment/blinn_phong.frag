/***************************************************************************************************
 * @file  blinn_phong.frag
 * @brief Fragment shader implementing the blinn-phong lighting model
 **************************************************************************************************/

#version 460 core

in vec3 v_position;
in vec3 v_normal;
in vec2 v_tex_coords;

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

const float PI = 3.141592653589793f;

uniform vec3 u_camera_position;

uniform vec3 u_ambient;
uniform vec3 u_diffuse;
uniform vec3 u_specular;
uniform float u_specular_exponent;
layout (binding = 0) uniform sampler2D u_diffuse_map;

void main() {
    vec4 diffuse_map = texture(u_diffuse_map, v_tex_coords);

    frag_color.a = diffuse_map.a;
    if (frag_color.a < 0.2f) { discard; }

    vec3 normal = normalize(v_normal);
    vec3 view_direction = normalize(u_camera_position - v_position);

    float ambient_strength = 0.2f;
    vec3 ambient = ambient_strength * u_ambient * diffuse_map.rgb;

    vec3 radiance = vec3(0.0f);
    for(int i = 0; i < u_light_count; ++i) {
        vec3 to_light = u_light[i].position - v_position;
        vec3 light_direction = normalize(u_light[i].type == 1 ? u_light[i].direction : to_light);
        float falloff = u_light[i].type == 1 ? 1.0f : 1.0f / max(dot(to_light, to_light), 1.0e-4f);
        vec3 light_color = u_light[i].intensity * u_light[i].color * falloff;

        float diffuse_strength = max(dot(normal, light_direction), 0.0f);
        vec3 diffuse = diffuse_strength * u_diffuse * diffuse_map.rgb;

        vec3 halfway_direction = normalize(view_direction + light_direction);
        float nh_cosine = max(dot(normal, halfway_direction), 0.0f);
        float specular_strength = (u_specular_exponent + 8.0f) / (8.0f * PI) * pow(nh_cosine, u_specular_exponent);
        vec3 specular = specular_strength * u_specular;

        radiance += (diffuse + specular) * light_color;
    }

    frag_color.rgb = ambient + radiance;
}
