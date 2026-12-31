import { BufferAttribute, Color, Mesh, ShaderMaterial } from "three";

// The source GLB contains only indexed positions. Smooth normals keep the
// lighting stable when turning the scan. Barycentric coordinates expose the
// source triangles on the outer shell without loading a second mesh.
export function prepareSurface(mesh: Mesh, shell: boolean) {
  mesh.geometry.computeVertexNormals();
  if (shell) {
    const indexed = mesh.geometry;
    mesh.geometry = indexed.toNonIndexed();
    indexed.dispose();
    const vertices = mesh.geometry.getAttribute("position").count;
    const corners = new Float32Array(vertices * 3);
    for (let i = 0; i < vertices; i++) corners[3 * i + i % 3] = 1;
    mesh.geometry.setAttribute("corner", new BufferAttribute(corners, 3));
  }
  mesh.renderOrder = shell ? 2 : 1;
  mesh.material = new ShaderMaterial({
    transparent: true,
    depthWrite: !shell,
    defines: shell ? { SHELL: 1 } : {},
    uniforms: {
      pigment: { value: new Color() },
      emphasis: { value: 0 },
      layerOpacity: { value: 1 },
      showEdges: { value: true },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      #ifdef SHELL
        attribute vec3 corner;
        varying vec3 vCorner;
      #endif
      void main() {
        vec4 point = modelViewMatrix * vec4(position, 1.);
        vNormal = normalMatrix * normal;
        vView = -point.xyz;
        #ifdef SHELL
          vCorner = corner;
        #endif
        gl_Position = projectionMatrix * point;
      }
    `,
    fragmentShader: `
      uniform vec3 pigment;
      uniform float emphasis;
      uniform float layerOpacity;
      varying vec3 vNormal;
      varying vec3 vView;
      #ifdef SHELL
        uniform bool showEdges;
        varying vec3 vCorner;
      #endif
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vView);
        float rim = pow(1. - clamp(dot(n, v), 0., 1.), 2.3);
        vec3 key = normalize(vec3(-.8, .95, .65));
        float light = max(0., dot(key, n));
        float gloss = pow(max(dot(n, normalize(key + v)), 0.), 46.);
        float edge = max(0., dot(n, normalize(vec3(.8, .32, -.42))));
        vec3 rgb = pigment * (.08 + .75 * light + .12 * emphasis);
        rgb += vec3(.42, .81, 1.) * (.18 * gloss + .35 * edge * edge);
        rgb += mix(pigment, vec3(1.), .4) * rim * (.5 + emphasis);
        float alpha = layerOpacity;
        #ifdef SHELL
          // Antialias the actual edges in screen space as the view changes.
          vec3 bands = smoothstep(vec3(0.), fwidth(vCorner) * .92, vCorner);
          float wire = showEdges ? 1. - min(min(bands.x, bands.y), bands.z) : 0.;
          rgb = mix(rgb, pigment, .68);
          alpha += .54 * rim + wire * (.12 + .08 * light);
        #endif
        gl_FragColor = vec4(rgb, min(alpha, 1.));
        #include <colorspace_fragment>
      }
    `,
  });
}
