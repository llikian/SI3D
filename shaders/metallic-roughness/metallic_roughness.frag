/***************************************************************************************************
 * @file  metallic_roughness.frag
 * @brief Fragment shader implementing the metallic-roughness shading model
 **************************************************************************************************/

#version 460 core

in vec2 v_tex_coords;

out vec4 frag_color;

const float PI = 3.141592653589793f;
const float INV_PI = 0.318309886183790f;

#define MAX_LIGHTS 16

struct Light {
    float intensity;
    vec3 color;
    vec3 position;
    vec3 direction;
    int type;               // 0: point, 1: directional, 2: spot
    float range;            // 0 = infinite
    float inner_cone_cosine;
    float outer_cone_cosine;
};

uniform Light u_light[MAX_LIGHTS];
uniform int u_light_count;

layout (binding = 0) uniform sampler2D u_base_color_map;
layout (binding = 1) uniform sampler2D u_metallic_roughness_map;
layout (binding = 3) uniform sampler2D u_emissive_map;
uniform vec4 u_base_color;
uniform float u_metallic;
uniform float u_roughness;
uniform float u_reflectance;
uniform vec3 u_emissive_color;

// Needs to be defined in another .frag file.
void get_directions(out vec3 normal,
                    out vec3 light_direction,
                    out vec3 view_direction,
                    out float light_attenuation,
                    int light_index);

float pow2(float x) { return x * x; }
float pow5(const float x) {
    float x2 = x * x;
    return x2 * x2 * x;
}

vec3 F_Schlick(vec3 F0, float light_dot_halfway) {
    float f = pow5(1.0f - light_dot_halfway);
    return f + (1.0f - f) * F0;
}

float D_GGX(float normal_dot_halfway, float roughness) {
    float roughness2 = roughness * roughness;
    return roughness2 * INV_PI / pow2(pow2(normal_dot_halfway) * (roughness2 - 1.0f) + 1.0);
}

float V_Smith_GGX_correlated(float normal_dot_view, float normal_dot_light, float roughness) {
    float roughness2 = roughness * roughness;
    float view_GGX = normal_dot_light * sqrt(roughness2 + (1.0f - roughness2) * normal_dot_view);
    float light_GGX = normal_dot_view * sqrt(roughness2 + (1.0f - roughness2) * normal_dot_light);
    return 0.5f / (view_GGX + light_GGX);
}

float diffuse_lambert() {
    return INV_PI;
}

// to_light goes from the fragment to the light.
float get_attenuation(int light_index, vec3 to_light) {
    Light light = u_light[light_index];

    if(light.type == 1) { return 1.0f; } // Directional lights have no falloff.

    float distance_squared = max(dot(to_light, to_light), 1.0e-4f);
    float attenuation = 1.0f / distance_squared; // glTF's falloff: candela to irradiance.

    if(light.range > 0.0f) {
        float distance_over_range = distance_squared / (light.range * light.range); // (distance / range)^2
        float range_falloff = clamp(1.0f - distance_over_range * distance_over_range, 0.0f, 1.0f);
        attenuation *= range_falloff * range_falloff;
    }

    if(light.type == 2) {
        float cone_cosine = dot(normalize(-to_light), light.direction);
        attenuation *= smoothstep(light.outer_cone_cosine, light.inner_cone_cosine, cone_cosine);
    }

    return attenuation;
}

vec3 brdf(vec3 base_color, float metallic, float roughness, int light_index) {
    vec3 normal;
    vec3 light_direction;
    vec3 view_direction;
    float light_attenuation;
    get_directions(normal, light_direction, view_direction, light_attenuation, light_index);

    vec3 halfway_direction = normalize(view_direction + light_direction);

    float normal_dot_light = max(dot(normal, light_direction), 0.0f);
    float normal_dot_view = max(dot(normal, view_direction), 0.0f);
    float normal_dot_halfway = max(dot(normal, halfway_direction), 0.0f);

    vec3 F0 = mix(vec3(0.16f * pow2(u_reflectance)), base_color, metallic);

    vec3 F = F_Schlick(F0, max(dot(light_direction, halfway_direction), 0.0f));
    float D = D_GGX(normal_dot_halfway, roughness);
    float V = V_Smith_GGX_correlated(normal_dot_view, normal_dot_light, roughness);
    vec3 specular = D * V * F;

    vec3 diffuse_color = (1.0f - F) * (1.0f - metallic) * base_color;
    vec3 diffuse = diffuse_lambert() * diffuse_color;

    vec3 illuminance = normal_dot_light * light_attenuation * u_light[light_index].intensity
                     * u_light[light_index].color;

    return (diffuse + specular) * illuminance;
}

void main() {
    vec4 base_color = u_base_color * texture(u_base_color_map, v_tex_coords);

    frag_color.a = base_color.a;
    if (frag_color.a < 0.2f) { discard; }

    vec2 metallic_roughness = texture(u_metallic_roughness_map, v_tex_coords).bg;
    float metallic = u_metallic * metallic_roughness.x;
    float roughness = u_roughness * metallic_roughness.y;
    roughness = max(roughness * roughness, 0.01f);

    vec3 emissive = u_emissive_color * texture(u_emissive_map, v_tex_coords).rgb;

    vec3 radiance = vec3(0.0f);
    for(int i = 0; i < u_light_count; ++i) {
        radiance += brdf(base_color.rgb, metallic, roughness, i);
    }

    frag_color.rgb = radiance + emissive;
}
