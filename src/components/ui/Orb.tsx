import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Canvas, Rect, Skia, Shader } from '@shopify/react-native-skia';
import { useSharedValue, useAnimatedReaction, useDerivedValue, withTiming } from 'react-native-reanimated';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';

interface OrbProps {
  hue?: number;
  hoverIntensity?: number;
  rotateOnHover?: boolean;
  forceHoverState?: boolean;
  isSpeaking?: boolean;
  isListening?: boolean;
}

export default function Orb({
  hue = 0,
  hoverIntensity = 0.2,
  rotateOnHover = true,
  forceHoverState = false,
  isSpeaking = false,
  isListening = false
}: OrbProps) {
  const size = 200;
  const time = useSharedValue(0);
  const hover = useSharedValue(0);
  const rot = useSharedValue(0);
  const targetHover = useSharedValue(0);
  const currentRot = useSharedValue(0);
  const rotationSpeed = 0.3;

  const shaderSource = `
    uniform float iTime;
    uniform vec2 iResolution;
    uniform float hue;
    uniform float hover;
    uniform float rot;
    uniform float hoverIntensity;

    vec3 rgb2yiq(vec3 c) {
      float y = dot(c, vec3(0.299, 0.587, 0.114));
      float i = dot(c, vec3(0.596, -0.274, -0.322));
      float q = dot(c, vec3(0.211, -0.523, 0.312));
      return vec3(y, i, q);
    }
    
    vec3 yiq2rgb(vec3 c) {
      float r = c.x + 0.956 * c.y + 0.621 * c.z;
      float g = c.x - 0.272 * c.y - 0.647 * c.z;
      float b = c.x - 1.106 * c.y + 1.703 * c.z;
      return vec3(r, g, b);
    }
    
    vec3 adjustHue(vec3 color, float hueDeg) {
      float hueRad = hueDeg * 3.14159265 / 180.0;
      vec3 yiq = rgb2yiq(color);
      float cosA = cos(hueRad);
      float sinA = sin(hueRad);
      float i = yiq.y * cosA - yiq.z * sinA;
      float q = yiq.y * sinA + yiq.z * cosA;
      yiq.y = i;
      yiq.z = q;
      return yiq2rgb(yiq);
    }
    
    vec3 hash33(vec3 p3) {
      p3 = fract(p3 * vec3(0.1031, 0.11369, 0.13787));
      p3 += dot(p3, p3.yxz + 19.19);
      return -1.0 + 2.0 * fract(vec3(
        p3.x + p3.y,
        p3.x + p3.z,
        p3.y + p3.z
      ) * p3.zyx);
    }
    
    float snoise3(vec3 p) {
      const float K1 = 0.333333333;
      const float K2 = 0.166666667;
      vec3 i = floor(p + (p.x + p.y + p.z) * K1);
      vec3 d0 = p - (i - (i.x + i.y + i.z) * K2);
      vec3 e = step(vec3(0.0), d0 - d0.yzx);
      vec3 i1 = e * (1.0 - e.zxy);
      vec3 i2 = 1.0 - e.zxy * (1.0 - e);
      vec3 d1 = d0 - (i1 - K2);
      vec3 d2 = d0 - (i2 - K1);
      vec3 d3 = d0 - 0.5;
      vec4 h = max(0.6 - vec4(
        dot(d0, d0),
        dot(d1, d1),
        dot(d2, d2),
        dot(d3, d3)
      ), 0.0);
      vec4 n = h * h * h * h * vec4(
        dot(d0, hash33(i)),
        dot(d1, hash33(i + i1)),
        dot(d2, hash33(i + i2)),
        dot(d3, hash33(i + 1.0))
      );
      return dot(vec4(31.316), n);
    }
    
    vec4 extractAlpha(vec3 colorIn) {
      float a = max(max(colorIn.r, colorIn.g), colorIn.b);
      return vec4(colorIn.rgb / (a + 1e-5), a);
    }
    
    const vec3 baseColor1 = vec3(0.611765, 0.262745, 0.996078);
    const vec3 baseColor2 = vec3(0.298039, 0.760784, 0.913725);
    const vec3 baseColor3 = vec3(0.062745, 0.078431, 0.600000);
    const float innerRadius = 0.6;
    const float noiseScale = 0.65;
    
    float light1(float intensity, float attenuation, float dist) {
      return intensity / (1.0 + dist * attenuation);
    }
    
    float light2(float intensity, float attenuation, float dist) {
      return intensity / (1.0 + dist * dist * attenuation);
    }
    
    vec4 draw(vec2 uv) {
      vec3 color1 = adjustHue(baseColor1, hue);
      vec3 color2 = adjustHue(baseColor2, hue);
      vec3 color3 = adjustHue(baseColor3, hue);
      
      float ang = atan(uv.y, uv.x);
      float len = length(uv);
      float invLen = len > 0.0 ? 1.0 / len : 0.0;
      
      float n0 = snoise3(vec3(uv * noiseScale, iTime * 0.5)) * 0.5 + 0.5;
      float r0 = mix(mix(innerRadius, 1.0, 0.4), mix(innerRadius, 1.0, 0.6), n0);
      float d0 = distance(uv, (r0 * invLen) * uv);
      float v0 = light1(1.0, 10.0, d0);
      v0 *= smoothstep(r0 * 1.05, r0, len);
      float cl = cos(ang + iTime * 2.0) * 0.5 + 0.5;
      
      float a = iTime * -1.0;
      vec2 pos = vec2(cos(a), sin(a)) * r0;
      float d = distance(uv, pos);
      float v1 = light2(1.5, 5.0, d);
      v1 *= light1(1.0, 50.0, d0);
      
      float v2 = smoothstep(1.0, mix(innerRadius, 1.0, n0 * 0.5), len);
      float v3 = smoothstep(innerRadius, mix(innerRadius, 1.0, 0.5), len);
      
      vec3 col = mix(color1, color2, cl);
      col = mix(color3, col, v0);
      col = (col + v1) * v2 * v3;
      col = clamp(col, 0.0, 1.0);
      
      return extractAlpha(col);
    }
    
    vec4 mainImage(vec2 fragCoord) {
      vec2 center = iResolution * 0.5;
      float size = min(iResolution.x, iResolution.y);
      vec2 uv = (fragCoord - center) / size * 2.0;
      
      float angle = rot;
      float s = sin(angle);
      float c = cos(angle);
      uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);
      
      uv.x += hover * hoverIntensity * 0.1 * sin(uv.y * 10.0 + iTime);
      uv.y += hover * hoverIntensity * 0.1 * sin(uv.x * 10.0 + iTime);
      
      return draw(uv);
    }

    vec4 main(vec2 fragCoord) {
      vec4 col = mainImage(fragCoord);
      return vec4(col.rgb * col.a, col.a);
    }
  `;

  const shader = Skia.RuntimeEffect.Make(shaderSource);
  if (!shader) {
    console.error('Failed to create shader');
    return null;
  }

  const uniforms = useDerivedValue(() => {
    const effectiveHover = forceHoverState ? 1 : targetHover.value;
    // Uniforms as object with uniform names as keys
    return {
      iTime: time.value,
      iResolution: [size, size],
      hue: hue,
      hover: hover.value,
      rot: rot.value,
      hoverIntensity: hoverIntensity,
    };
  }, [time, hover, rot, targetHover, hue, hoverIntensity, forceHoverState]);

  const panGesture = Gesture.Pan()
    .onStart((e) => {
      const centerX = size / 2;
      const centerY = size / 2;
      const uvX = ((e.x - centerX) / size) * 2.0;
      const uvY = ((e.y - centerY) / size) * 2.0;
      
      if (Math.sqrt(uvX * uvX + uvY * uvY) < 0.8) {
        targetHover.value = 1;
      } else {
        targetHover.value = 0;
      }
    })
    .onUpdate((e) => {
      const centerX = size / 2;
      const centerY = size / 2;
      const uvX = ((e.x - centerX) / size) * 2.0;
      const uvY = ((e.y - centerY) / size) * 2.0;
      
      if (Math.sqrt(uvX * uvX + uvY * uvY) < 0.8) {
        targetHover.value = 1;
      } else {
        targetHover.value = 0;
      }
    })
    .onEnd(() => {
      targetHover.value = 0;
    });

  useAnimatedReaction(
    () => [targetHover.value, isSpeaking, isListening] as const,
    ([currentHover, speaking, listening]) => {
      // When speaking: full intensity animation (like hover)
      // When listening: subtle pulse animation (gentle breathing effect)
      let stateHover = 0;
      if (speaking) {
        stateHover = 1; // Full animation when speaking
      } else if (listening) {
        // Subtle pulse for listening - oscillates between 0.2 and 0.4
        const pulseTime = time.value * 2; // Slower pulse
        stateHover = 0.3 + Math.sin(pulseTime) * 0.1; // Gentle breathing
      }
      
      const effectiveHover = forceHoverState ? 1 : Math.max(currentHover, stateHover);
      hover.value = withTiming(effectiveHover, { duration: 100 });
      
      // Rotate when speaking or hovering, but not when just listening
      if (rotateOnHover && (effectiveHover > 0.5 || speaking)) {
        const dt = 0.016;
        currentRot.value += dt * rotationSpeed;
      }
      rot.value = currentRot.value;
    },
    [forceHoverState, rotateOnHover, isSpeaking, isListening, time]
  );

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      time.value = (Date.now() - startTime) / 1000;
    }, 16);

    return () => clearInterval(interval);
  }, [time]);

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.container}>
        <Canvas style={styles.canvas}>
          <Rect x={0} y={0} width={size} height={size}>
            <Shader source={shader} uniforms={uniforms} />
          </Rect>
        </Canvas>
    </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  canvas: {
    width: 200,
    height: 200,
  },
});
