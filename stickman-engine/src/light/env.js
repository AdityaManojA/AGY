import * as THREE from 'three';

// Golden-hour sky as an environment map: what glossy and metal surfaces reflect when film.look.env is set.
export function makeSkyEnv(renderer) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSun: { value: new THREE.Vector3(-0.5, 0.35, 0.45).normalize() } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSun;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 zenith = vec3(0.30, 0.48, 0.85);
        vec3 horizon = vec3(1.25, 0.95, 0.70);
        vec3 ground = vec3(0.22, 0.20, 0.17);
        vec3 col = h > 0.0 ? mix(horizon, zenith, pow(h, 0.6)) : mix(horizon * 0.6, ground, pow(-h, 0.5));
        float s = max(dot(d, uSun), 0.0);
        col += vec3(6.0, 4.6, 3.0) * pow(s, 400.0) + vec3(0.9, 0.6, 0.35) * pow(s, 12.0);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), mat));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  mat.dispose();
  return target.texture;
}
