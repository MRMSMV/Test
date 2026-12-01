function createScene(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x686e75);camera=new THREE.PerspectiveCamera(44,1,.03,35);
 renderer=new THREE.WebGLRenderer({canvas:el('view'),antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 scene.add(new THREE.HemisphereLight(0xffffff,0xc5b4b1,2));const key=new THREE.DirectionalLight(0xffffff,2.25);key.position.set(-2,4,3);scene.add(key);
 const fill=new THREE.DirectionalLight(0xbde8e0,.7);fill.position.set(2,2,-3);scene.add(fill);
 raycaster=new THREE.Raycaster();ndc=new THREE.Vector2();dragPlane=new THREE.Plane();dragOffset=new THREE.Vector3();
 world=new RAPIER.World({x:0,y:-GRAVITY,z:0});world.integrationParameters.dt=DT;addRoom();const standard=productSpec();balloonGeometry=standard.geometry;volume=standard.volume;tieY=standard.tie;topY=standard.top;buoyantForceN=AIR_DENSITY*volume*GRAVITY;
 weightGeometry=new THREE.CylinderGeometry(.112,.145,.115,40);weightMaterial=new THREE.MeshStandardMaterial({color:0xcbb7ae,roughness:.42,metalness:.15});
 ringGeometry=new THREE.TorusGeometry(.022,.007,8,24);ringMaterial=new THREE.MeshStandardMaterial({color:0x978581,metalness:.5,roughness:.32});
 setupSempertexStudio();updateCamera();updateSceneViewport();
}

