// Orthographic hemisphere. The 193² samples use the same view and datum as the
// NASA LOLA relief plate. No WebGL work occurs after the camera settles.
window.periluneMesh = async function (canvas, image) {
  const gl = canvas.getContext('webgl', {
    alpha: false, depth: false, antialias:false, preserveDrawingBuffer:false,
    powerPreference:'low-power',failIfMajorPerformanceCaveat:false
  });
  if (!gl) return null;
  const parent = canvas.parentNode;
  const n = 192, N = n+1;
  const dem = await fetch('media/luna.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b)).catch(()=>null);
  await image.decode();
  const geo = new Float32Array(N*N*3), idx = new Uint16Array(6*n*n);
  let q=0;
  for (let j=0;j<=n;j++) {
    for(let i=0;i<=n;i++) {
      const k = j*N+i, x = i*2/n-1, y = 1-j*2/n;
      const r = .996 + ((dem?.[k]??128)-128)*90/1737400;
      geo.set([x,y,Math.sqrt(Math.max(r*r-x*x-y*y,0))],3*k);
      if(i!==n && j!==n){
        idx.set([k,k+N,k+1,k+N,k+N+1,k+1],q);
        q+=6;
      }
    }
  }
  function compile(type,source) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  const program = gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,
    'attribute vec3 point; uniform vec4 rotation; varying vec2 uv;'+
    'void main(){uv=vec2(point.x,-point.y)*.5+.5;'+
    'float x=point.x*rotation.x+point.z*rotation.y;'+
    'float z=point.z*rotation.x-point.x*rotation.y;'+
    'float y=point.y*rotation.z-z*rotation.w;'+
    'gl_Position=vec4(x,y,0.,1.);}'));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,
    'precision mediump float; uniform sampler2D terrain; varying vec2 uv;'+
    'void main(){float g=texture2D(terrain,uv).r;'+
    'gl_FragColor=vec4(g*.99,g,g*1.015,1.);}'));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const point=gl.getAttribLocation(program,'point'), rot=gl.getUniformLocation(program,'rotation');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,geo,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(point); gl.vertexAttribPointer(point,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const t of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,t,gl.CLAMP_TO_EDGE);
  for(const t of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,t,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  if(gl.getError()!==gl.NO_ERROR)return null;
  let oldX=Infinity, oldY=Infinity, size=0, lost=false;
  canvas.addEventListener('webglcontextlost',()=>{lost=true;parent.classList.remove('ready')});
  return function draw(yaw,pitch,width) {
    if(lost)return;
    const px=Math.min(2048,Math.ceil(width*Math.min(1.7,devicePixelRatio)));
    if(px!==size){
      size=px;
      canvas.height=canvas.width=size;
      gl.viewport(0,0,size,size);
    }else if(Math.abs(oldX-yaw)+Math.abs(oldY-pitch)<.00012)return;
    oldX=yaw;oldY=pitch;
    gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(rot,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
    gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
    parent.classList.add('ready');
  };
};
