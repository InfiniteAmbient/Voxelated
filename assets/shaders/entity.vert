#version 460 core
layout (location = 0) in vec3 aPos;
layout (location = 1) in vec2 aTexCoord;

out vec2 vTexCoord;
out float vLayer;
out float vIsTinted;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProjection;
uniform vec3 uLayers[6]; // x = layer, y = isTinted, z = unused

void main() {
    vTexCoord = aTexCoord;
    
    int faceIndex = (gl_VertexID / 6) % 6;
    vLayer = uLayers[faceIndex].x;
    vIsTinted = uLayers[faceIndex].y;
    
    gl_Position = uProjection * uView * uModel * vec4(aPos, 1.0);
}
