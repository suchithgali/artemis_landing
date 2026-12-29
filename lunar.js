// Shared WebGL renderer for the hero relief plate and the interactive lunar globe.
window.periluneMesh = async function (canvas, image, options = {}) {
  const sphere = options.sphere === true;
  const colorSurface = sphere || options.color === true;
  const gl = canvas.getContext('webgl', {
    alpha: false, depth: colorSurface, antialias:colorSurface, preserveDrawingBuffer:false,
    powerPreference:'low-power',failIfMajorPerformanceCaveat:false
  });
  if (!gl) return null;
  const parent = canvas.parentNode;
  const maxBufferSize=Math.min(4096,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const cols = sphere ? 256 : 192, rows = sphere ? 128 : 192, N = cols+1;
  let heightPixels, heightWidth, heightHeight;
  if (sphere) {
    if (!options.heightImage) throw new Error('The global lunar elevation image is required.');
    await options.heightImage.decode();
    heightWidth = options.heightImage.naturalWidth;
    heightHeight = options.heightImage.naturalHeight;
    const heightCanvas = document.createElement('canvas');
    heightCanvas.width = heightWidth;
    heightCanvas.height = heightHeight;
    const heightContext = heightCanvas.getContext('2d', {willReadFrequently:true});
    if (!heightContext) throw new Error('Could not read the global lunar elevation image.');
    heightContext.drawImage(options.heightImage, 0, 0);
    heightPixels = heightContext.getImageData(0, 0, heightWidth, heightHeight).data;
  }
  const dem = !sphere && options.relief !== false
    ? await fetch('media/luna.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b)).catch(()=>null)
    : null;
  await image.decode();
  const geo = new Float32Array((rows+1)*N*(sphere?5:3));
  const idx = new Uint16Array(6*cols*rows);
  const uv = sphere ? new Float32Array((rows+1)*N*2) : null;
  let q=0;
  for (let j=0;j<=rows;j++) {
    for(let i=0;i<=cols;i++) {
      const k = j*N+i;
      if (sphere) {
        const u=i/cols, v=j/rows, latitude=Math.PI/2-v*Math.PI, longitude=(u-.5)*Math.PI*2;
        const cosLatitude=Math.cos(latitude);
        const heightIndex=(Math.round(v*(heightHeight-1))*heightWidth+Math.round(u*(heightWidth-1)))*4;
        const radius=.996+(heightPixels[heightIndex]/255-.5)*.012;
        geo.set([
          cosLatitude*Math.sin(longitude)*radius,
          Math.sin(latitude)*radius,
          cosLatitude*Math.cos(longitude)*radius
        ],5*k);
        uv.set([u,v],2*k);
      } else {
        const x = i*2/cols-1, y = 1-j*2/rows;
        const r = options.relief === false ? .996 : .996 + ((dem?.[k]??128)-128)*90/1737400;
        geo.set([x,y,Math.sqrt(Math.max(r*r-x*x-y*y,0))],3*k);
      }
      if(i!==cols && j!==rows){
        const a=k, b=k+N, c=k+1, d=k+N+1;
        idx.set([a,b,c,b,d,c],q);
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
  const vertexShader =
    'attribute vec3 point; uniform vec4 rotation;'+(sphere?'attribute vec2 textureCoord;':'')+' varying vec2 uv;'+
    (colorSurface?'varying float viewDepth; varying vec3 surfaceNormal;':'')+
    'void main(){'+(sphere?'uv=textureCoord;':'uv=vec2(point.x,-point.y)*.5+.5;')+
    'float x=point.x*rotation.x+point.z*rotation.y;'+
    'float z=point.z*rotation.x-point.x*rotation.y;'+
    'float y=point.y*rotation.z-z*rotation.w;'+
    (colorSurface?'viewDepth=point.y*rotation.w+z*rotation.z;surfaceNormal=vec3(x,y,viewDepth);gl_Position=vec4(x,y,-viewDepth*.5,1.);':'gl_Position=vec4(x,y,0.,1.);')+'}';
  const fragmentShader = colorSurface
    ? 'precision mediump float; uniform sampler2D terrain; varying vec2 uv; varying float viewDepth; varying vec3 surfaceNormal;'+
      'void main(){if(viewDepth<=0.)discard;float light=.2+.8*max(dot(normalize(surfaceNormal),normalize(vec3(-.45,.5,.75))),0.);vec4 color=texture2D(terrain,uv);gl_FragColor=vec4(color.rgb*light,color.a);}'
    : 'precision mediump float; uniform sampler2D terrain; varying vec2 uv;'+
      'void main(){float g=texture2D(terrain,uv).r;gl_FragColor=vec4(g*.99,g,g*1.015,1.);}';
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  if(colorSurface){gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);}
  const point=gl.getAttribLocation(program,'point'), rot=gl.getUniformLocation(program,'rotation');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,geo,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point,3,gl.FLOAT,false,sphere?20:0,0);
  if(sphere){
    const textureCoord=gl.getAttribLocation(program,'textureCoord');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(textureCoord);gl.vertexAttribPointer(textureCoord,2,gl.FLOAT,false,0,0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,sphere?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  for(const t of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,t,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  if(gl.getError()!==gl.NO_ERROR)return null;
  let oldX=Infinity, oldY=Infinity, oldWidth=0, oldHeight=0, lost=false;
  canvas.addEventListener('webglcontextlost',()=>{lost=true;parent.classList.remove('ready')});
  const draw=function(yaw,pitch,width,height=width) {
    if(lost)return;
    const ratio=Math.min(2,devicePixelRatio,innerWidth<=720?1.35:2);
    const pxWidth=Math.min(maxBufferSize,Math.ceil(width*ratio));
    const pxHeight=Math.min(maxBufferSize,Math.ceil(height*ratio));
    if(pxWidth!==oldWidth||pxHeight!==oldHeight){
      oldWidth=pxWidth;oldHeight=pxHeight;
      canvas.width=pxWidth;canvas.height=pxHeight;
      gl.viewport(0,0,pxWidth,pxHeight);
    }else if(parent.classList.contains('ready')&&Math.abs(oldX-yaw)+Math.abs(oldY-pitch)<.00012)return;
    oldX=yaw;oldY=pitch;
    gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|(colorSurface?gl.DEPTH_BUFFER_BIT:0));
    gl.uniform4f(rot,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
    gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
    parent.classList.add('ready');
  };
  return draw;
};
