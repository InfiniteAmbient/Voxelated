#version 460 core

in vec2 vUV;
flat in uint vData;
in float vShading;
in float vDist;
in vec3 vFragPos;
flat in uint vSkyLight;
flat in uint vBlockLight;

out vec4 FragColor;

uniform sampler2DArray uTextureArray;
uniform vec3 uViewPos;
uniform vec3 uSkyColor;
uniform int uIsUnderwater;
uniform float uSunHeight;

void main() {
    uint normalIdx = vData & 0x7u;
    uint layerIdx  = (vData >> 3) & 0x1FFFu;
    uint tintType  = (vData >> 16) & 0x3u;

    vec4 texColor;
    float distToPlayer = length(vFragPos - uViewPos);

    // LOD: If chunk is > 80 blocks away (5 chunks), sample low-res mipmap
    if (distToPlayer > 80.0) {
        texColor = textureLod(uTextureArray, vec3(vUV, float(layerIdx)), 10.0);
    } else {
        texColor = texture(uTextureArray, vec3(vUV, float(layerIdx)));
    }

    if (texColor.a < 0.01) discard;

    if (tintType == 1u && normalIdx == 2u) {
        texColor.rgb *= vec3(0.44, 0.74, 0.28);
    } else if (tintType == 2u) {
        texColor.rgb *= vec3(0.34, 0.63, 0.17);
    } else if (tintType == 3u) {
        texColor.rgb *= vec3(0.30, 0.52, 0.90);
        texColor.a = 0.45;
    }

    // Apply flat face shading
    texColor.rgb *= vShading;

    float sunlightIntensity = pow(clamp((uSunHeight + 0.3) / 0.6, 0.0, 1.0), 0.7);
    float minSkyLight = (vSkyLight > 0u) ? 4.0 : 0.0;
    float dynamicSkyLight = max(float(vSkyLight) * sunlightIntensity, minSkyLight);

    float skyCurve = pow(0.82, 15.0 - dynamicSkyLight);
    float blockCurve = pow(0.82, 15.0 - float(vBlockLight));
    
    vec3 coldShadowTint = vec3(0.5, 0.6, 0.8);
    vec3 sunlightColor = vec3(1.0, 1.0, 1.0);
    vec3 torchColor = vec3(1.0, 0.85, 0.5);
    
    vec3 lightColor = mix(coldShadowTint * 0.25, sunlightColor, skyCurve);
    lightColor = max(lightColor, torchColor * blockCurve);
    
    texColor.rgb *= lightColor * 0.95;

    // Apply Misty Quadratic Fog (Classic boundaries: 40m to 120m, but with non-linear stronger mist)
    vec3 skyColor = uSkyColor;
    float fogFactor = 1.0;
    
    if (uIsUnderwater == 1) {
        float fogStart = 0.0;
        float fogEnd = 25.0;
        float distFactor = clamp((vDist - fogStart) / (fogEnd - fogStart), 0.0, 1.0);
        fogFactor = 1.0 - pow(distFactor, 2.0);
    } else {
        // Deep Cave Fog: trigger as player goes deep underground (Y < 36)
        float caveFactor = clamp((36.0 - uViewPos.y) / 36.0, 0.0, 1.0);
        
        // Blend sky color to dark cavern black/grey
        vec3 targetCaveColor = vec3(0.015, 0.015, 0.02);
        skyColor = mix(uSkyColor, targetCaveColor, caveFactor);
        
        // Blend fog boundaries down to a spooky, closed-in cave feel
        float fogStart = mix(40.0, 10.0, caveFactor);
        float fogEnd = mix(120.0, 30.0, caveFactor);
        
        float distFactor = clamp((vDist - fogStart) / (fogEnd - fogStart), 0.0, 1.0);
        
        // Height decay: only applies above caves
        float heightDecay = 0.015;
        float heightFactor = exp(-max(vFragPos.y - 40.0, 0.0) * heightDecay);
        
        // Scale distance factor: mist is thicker at valleys, but deep cave fog is uniform
        float valleyFactor = mix(0.4 + 0.6 * heightFactor, 1.0, caveFactor);
        distFactor = clamp(distFactor * valleyFactor, 0.0, 1.0);
        
        fogFactor = 1.0 - pow(distFactor, 2.0);
    }

    // Bypass fog for sun/moon: discard mostly fogged geometry (fogFactor <= 0.15)
    // when not underwater, letting the skybox/sun/moon render clearly through far-away terrain.
    if (uIsUnderwater == 0 && fogFactor <= 0.15) {
        discard;
    }

    FragColor = mix(vec4(skyColor, texColor.a), texColor, fogFactor);
}
