/***************************************************************************************************
 * @file  Light.hpp
 * @brief Declaration of the Light struct
 **************************************************************************************************/

#pragma once

#include <cstddef>
#include <string>
#include "engine/Node.hpp"
#include "maths/vec3.hpp"

constexpr unsigned int MAX_LIGHTS = 16; ///< The maximum amount of lights. Must match the shaders' MAX_LIGHTS define.

/**
 * @struct Light
 * @brief Holds the data of a light. A light's transform is carried by its node.
 */
struct Light {
    /**
     * @brief The type of a light, as defined by the KHR_lights_punctual extension.
     */
    enum class Type : int {
        POINT = 0,
        DIRECTIONAL = 1,
        SPOT = 2,
    };

    /**
     * @brief Getter for the light's type as a string.
     * @return The light's type.
     */
    const char* type_to_string() const {
        switch(type) {
            case Type::POINT:       return "Point";
            case Type::DIRECTIONAL: return "Directional";
            case Type::SPOT:        return "Spot";
            default:                return "Unknown";
        }
    }

    std::string name;                         ///< The light's name.
    Type type = Type::POINT;                  ///< The light's type.
    vec3 color = vec3(1.0f);                  ///< The light's color.
    float intensity = 1.0f;                   ///< The light's intensity, in candela for punctual lights.
    float range = 0.0f;                       ///< The light's range. 0 means infinite.
    float inner_cone_cosine = 1.0f;           ///< The cosine of the spot's inner cone angle.
    float outer_cone_cosine = 0.0f;           ///< The cosine of the spot's outer cone angle.
    std::size_t node_index = INVALID_INDEX;   ///< The index of the node carrying the light.
    vec3 position;                            ///< The light's global position. Updated every frame.
    vec3 direction = vec3(0.0f, 0.0f, -1.0f); ///< The light's global direction. Updated every frame.
};
