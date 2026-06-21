#version 460 core

layout (location = 0) in vec3 aPos;
layout (location = 1) in vec2 aUV;
layout (location = 2) in uint aData;

uniform mat4 uView;
uniform mat4 uProjection;

out vec2 vUV;
flat out uint vData;
out float vShading;
out float vDist;
out vec3 vFragPos;
flat out uint vSkyLight;
flat out uint vBlockLight;

const float FACE_SHADING[6] = float[6](
    0.75, 0.75, 1.0, 0.40, 0.60, 0.60
);

void main() {
    vec4 worldPos = vec4(aPos, 1.0);
    gl_Position = uProjection * uView * worldPos;
    vUV = aUV;
    vData = aData;
    vFragPos = aPos;

    // Distance for LOD and fog
    vDist = length(uView * worldPos);

    uint normalIdx = aData & 0x7u;
    uint shadowLevel = (aData >> 18u) & 0x3u;
    
    vSkyLight = (aData >> 20u) & 0xFu;
    vBlockLight = (aData >> 24u) & 0xFu;

    float shadowMult = 1.0;
    if (shadowLevel == 3u) shadowMult = 0.4;
    else if (shadowLevel == 2u) shadowMult = 0.6;
    else if (shadowLevel == 1u) shadowMult = 0.8;
    
    vShading = FACE_SHADING[normalIdx] * shadowMult;
}
