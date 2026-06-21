#version 460 core
in vec2 vTexCoord;
in float vLayer;
in float vIsTinted;

out vec4 FragColor;

uniform sampler2DArray uTextureArray;

uniform float uSkyLight;
uniform float uBlockLight;
uniform float uSunHeight;

void main() {
    vec4 texColor = texture(uTextureArray, vec3(vTexCoord, vLayer));
    if (texColor.a < 0.1) discard;
    
    if (vIsTinted > 0.5) {
        // Biome grass color multiplier (approximate plains biome)
        texColor.rgb *= vec3(0.56, 0.73, 0.35);
    }
    
    // Classic dynamic sunlight intensity
    float sunlightIntensity = clamp((uSunHeight + 0.15) / 0.35, 0.0, 1.0);
    float minSkyLight = (uSkyLight > 0.0) ? 4.0 : 0.0;
    float dynamicSkyLight = max(uSkyLight * sunlightIntensity, minSkyLight);

    // Classic Alpha Light Curve
    float skyCurve = pow(0.82, 15.0 - dynamicSkyLight);
    float blockCurve = pow(0.82, 15.0 - uBlockLight);
    
    // Warm/Cold mixing
    vec3 coldShadowTint = vec3(0.5, 0.6, 0.8);
    vec3 sunlightColor = vec3(1.0, 1.0, 1.0);
    vec3 torchColor = vec3(1.0, 0.85, 0.5); // Warm yellow
    
    vec3 lightColor = mix(coldShadowTint * 0.18, sunlightColor, skyCurve);
    lightColor = max(lightColor, torchColor * blockCurve);
    
    texColor.rgb *= lightColor * 0.95;

    FragColor = texColor;
}
